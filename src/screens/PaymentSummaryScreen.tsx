import { Ionicons } from '@expo/vector-icons';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Header } from '../components/Header';
import { PaymentApiService } from '../services/paymentApiService';
import { useOrders } from '../services/OrderContext';
import { Colors } from '../theme/colors';
import { Typography } from '../theme/typography';
import { PaymentDetails, PaymentMethod, RootStackParamList } from '../types';

type RouteProps = RouteProp<RootStackParamList, 'PaymentSummary'>;

export const PaymentSummaryScreen: React.FC = () => {
  const route = useRoute<RouteProps>();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { orders, completePayment, userProfile } = useOrders();

  const orderId = route.params?.orderId;
  const order = orders.find((o) => o.id === orderId) || orders[0];

  const totalAmount =
    order?.weighed?.finalPayableAmount || order?.pricing.finalEstimatedPrice || 410;
  const netWeight = order?.weighed?.netWeightKg || order?.item.weightKg || 15;
  const rate = order?.item.ratePerKg || 14;

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [upiId, setUpiId] = useState<string>(userProfile.defaultUpiId || 'likhith@okhdfcbank');
  const [bankAccount, setBankAccount] = useState<string>('918237461928');
  const [ifsc, setIfsc] = useState<string>('HDFC0001824');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [showSuccessModal, setShowSuccessModal] = useState<boolean>(false);
  const [completedTxnId, setCompletedTxnId] = useState<string>('');

  const handleConfirmPayment = async () => {
    if (isProcessing) return;
    if (!order) return;

    if (paymentMethod === 'UPI' && !upiId.includes('@')) {
      Alert.alert('Invalid UPI ID', 'Please enter a valid UPI Virtual Payment Address (VPA).');
      return;
    }

    if (paymentMethod === 'BANK_TRANSFER' && (bankAccount.length < 8 || ifsc.length < 5)) {
      Alert.alert('Bank Details Required', 'Please enter valid account number and IFSC code.');
      return;
    }

    setIsProcessing(true);
    try {
      // Call backend payment initiation endpoint
      const result = await PaymentApiService.createPayment({
        bookingId: order.id,
        method: paymentMethod,
        upiId: paymentMethod === 'UPI' ? upiId : undefined,
        bankAccountNumber: paymentMethod === 'BANK_TRANSFER' ? bankAccount : undefined,
        ifscCode: paymentMethod === 'BANK_TRANSFER' ? ifsc : undefined,
      });

      if (result.pendingIntegration) {
        // Gateway credentials are not yet configured on the backend
        setIsProcessing(false);
        Alert.alert(
          'Payment Gateway Pending',
          'Online payment gateway (Razorpay) credentials are not yet configured on the server. Please select "Cash on Pickup" to complete the transaction, or configure RAZORPAY_KEY_ID in .env.',
          [{ text: 'Switch to Cash', onPress: () => setPaymentMethod('CASH') }, { text: 'OK' }]
        );
        return;
      }

      const txnId = result.payment?.internalTxnRef || `TXN-${Math.floor(10000000 + Math.random() * 90000000)}`;
      setCompletedTxnId(txnId);

      const paymentDetails: PaymentDetails = {
        method: paymentMethod,
        upiId: paymentMethod === 'UPI' ? upiId : undefined,
        bankAccountNumber: paymentMethod === 'BANK_TRANSFER' ? bankAccount : undefined,
        ifscCode: paymentMethod === 'BANK_TRANSFER' ? ifsc : undefined,
        transactionId: txnId,
        paidAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        amount: totalAmount,
        status: 'COMPLETED',
      };

      await completePayment(order.id, paymentDetails);
      setIsProcessing(false);
      setShowSuccessModal(true);
    } catch (e: any) {
      setIsProcessing(false);
      Alert.alert('Payment Error', e.message || 'Could not record transaction. Please try again.');
    }
  };

  const handleDone = () => {
    setShowSuccessModal(false);
    navigation.navigate('MyOrders', { initialTab: 'COMPLETED' });
  };

  if (!order) {
    return (
      <View style={styles.container}>
        <Header title="Payment Summary" onBack={() => navigation.goBack()} />
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>Order data not found.</Text>
          <Button title="Go to Orders" onPress={() => navigation.navigate('MainTabs')} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Header
        title="Payment Summary"
        subtitle={`Order #${order.id} • Doorstep Payout`}
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Payout Hero Total Box */}
        <View style={styles.heroPayoutBox}>
          <Text style={styles.heroPayoutLabel}>TOTAL PAYOUT AMOUNT</Text>
          <View style={styles.heroPayoutRow}>
            <Text style={styles.heroCurrency}>₹</Text>
            <Text style={styles.heroAmount}>{totalAmount}</Text>
          </View>
          <View style={styles.instantBadge}>
            <Ionicons name="flash" size={14} color="#FDE68A" />
            <Text style={styles.instantBadgeText}>Zero Fees • Instant Settlement</Text>
          </View>
        </View>

        {/* Itemized Materials Table Card */}
        <Card style={styles.itemizedCard}>
          <View style={styles.itemizedHeader}>
            <Ionicons name="receipt-outline" size={18} color={Colors.primary} />
            <Text style={styles.itemizedTitle}>Verified Itemization</Text>
          </View>

          <View style={styles.tableHeaderRow}>
            <Text style={[styles.thCell, { flex: 2 }]}>Material</Text>
            <Text style={[styles.thCell, { flex: 1, textAlign: 'center' }]}>Weight</Text>
            <Text style={[styles.thCell, { flex: 1, textAlign: 'center' }]}>Rate</Text>
            <Text style={[styles.thCell, { flex: 1.2, textAlign: 'right' }]}>Total</Text>
          </View>

          <View style={styles.tableBodyRow}>
            <Text style={[styles.tdCellBold, { flex: 2 }]}>{order.item.categoryName}</Text>
            <Text style={[styles.tdCell, { flex: 1, textAlign: 'center' }]}>{netWeight} kg</Text>
            <Text style={[styles.tdCell, { flex: 1, textAlign: 'center' }]}>₹{rate}/kg</Text>
            <Text style={[styles.tdCellBold, { flex: 1.2, textAlign: 'right' }]}>
              ₹{Math.round(netWeight * rate)}
            </Text>
          </View>

          {/* Sub charges and incentives */}
          <View style={styles.subItemsWrap}>
            <View style={styles.subItemRow}>
              <Text style={styles.subItemLabel}>Quality Segregation Bonus</Text>
              <Text style={styles.subItemValue}>
                +₹{order.pricing.qualityBonus || Math.round(netWeight * rate * 0.1)}
              </Text>
            </View>

            <View style={styles.subItemRow}>
              <Text style={styles.subItemLabel}>Smart Scrap Eco Incentive</Text>
              <Text style={styles.subItemValue}>+₹{order.pricing.greenEcoIncentive || 20}</Text>
            </View>

            <View style={styles.subItemRow}>
              <Text style={styles.subItemLabel}>Doorstep Collection Fee</Text>
              <Text style={styles.subItemFree}>FREE (₹0)</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.finalTotalRow}>
            <Text style={styles.finalTotalLabel}>Grand Total Disbursal</Text>
            <Text style={styles.finalTotalAmount}>₹{totalAmount}</Text>
          </View>
        </Card>

        {/* Payment Methods Section */}
        <View style={styles.sectionTitleRow}>
          <Text style={styles.sectionTitle}>Choose Payment Method</Text>
        </View>

        {/* Option 1: UPI */}
        <TouchableOpacity
          style={[styles.methodCard, paymentMethod === 'UPI' && styles.methodCardActive]}
          onPress={() => setPaymentMethod('UPI')}
          activeOpacity={0.85}
        >
          <View style={styles.methodTop}>
            <View style={styles.methodLeft}>
              <Ionicons
                name={paymentMethod === 'UPI' ? 'radio-button-on' : 'radio-button-off'}
                size={20}
                color={paymentMethod === 'UPI' ? Colors.primary : Colors.textMuted}
              />
              <View>
                <Text style={styles.methodTitle}>UPI Direct Transfer (Recommended)</Text>
                <Text style={styles.methodSubtitle}>Instant credit to GPay, PhonePe, Paytm</Text>
              </View>
            </View>
            <View style={styles.upiIconTag}>
              <Text style={styles.upiIconText}>UPI</Text>
            </View>
          </View>

          {paymentMethod === 'UPI' ? (
            <View style={styles.upiInputWrapper}>
              <Text style={styles.inputLabel}>Enter UPI ID / VPA</Text>
              <TextInput
                style={styles.textInput}
                value={upiId}
                onChangeText={setUpiId}
                placeholder="mobile@upi or name@okaxis"
                autoCapitalize="none"
              />
              <View style={styles.quickUpiRow}>
                {['@okhdfcbank', '@okaxis', '@ybl', '@paytm'].map((sfx) => (
                  <TouchableOpacity
                    key={sfx}
                    style={styles.quickUpiChip}
                    onPress={() => setUpiId(`likhith${sfx}`)}
                  >
                    <Text style={styles.quickUpiText}>{sfx}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ) : null}
        </TouchableOpacity>

        {/* Option 2: Bank Transfer */}
        <TouchableOpacity
          style={[styles.methodCard, paymentMethod === 'BANK_TRANSFER' && styles.methodCardActive]}
          onPress={() => setPaymentMethod('BANK_TRANSFER')}
          activeOpacity={0.85}
        >
          <View style={styles.methodTop}>
            <View style={styles.methodLeft}>
              <Ionicons
                name={paymentMethod === 'BANK_TRANSFER' ? 'radio-button-on' : 'radio-button-off'}
                size={20}
                color={paymentMethod === 'BANK_TRANSFER' ? Colors.primary : Colors.textMuted}
              />
              <View>
                <Text style={styles.methodTitle}>Direct Bank Transfer (IMPS/NEFT)</Text>
                <Text style={styles.methodSubtitle}>Credited directly to savings account</Text>
              </View>
            </View>
            <Ionicons name="business-outline" size={20} color={Colors.textSecondary} />
          </View>

          {paymentMethod === 'BANK_TRANSFER' ? (
            <View style={styles.bankInputWrapper}>
              <Text style={styles.inputLabel}>Account Number</Text>
              <TextInput
                style={styles.textInput}
                value={bankAccount}
                onChangeText={setBankAccount}
                keyboardType="numeric"
                placeholder="Account Number"
              />
              <Text style={[styles.inputLabel, { marginTop: 8 }]}>IFSC Code</Text>
              <TextInput
                style={styles.textInput}
                value={ifsc}
                onChangeText={setIfsc}
                autoCapitalize="characters"
                placeholder="IFSC (e.g. HDFC0001824)"
              />
            </View>
          ) : null}
        </TouchableOpacity>

        {/* Option 3: Cash on Pickup */}
        <TouchableOpacity
          style={[styles.methodCard, paymentMethod === 'CASH' && styles.methodCardActive]}
          onPress={() => setPaymentMethod('CASH')}
          activeOpacity={0.85}
        >
          <View style={styles.methodTop}>
            <View style={styles.methodLeft}>
              <Ionicons
                name={paymentMethod === 'CASH' ? 'radio-button-on' : 'radio-button-off'}
                size={20}
                color={paymentMethod === 'CASH' ? Colors.primary : Colors.textMuted}
              />
              <View>
                <Text style={styles.methodTitle}>Cash on Pickup</Text>
                <Text style={styles.methodSubtitle}>
                  Receive physical cash from technician Rajesh Kumar
                </Text>
              </View>
            </View>
            <Ionicons name="cash-outline" size={22} color={Colors.primary} />
          </View>
        </TouchableOpacity>

        {/* Trust Guarantee Note */}
        <View style={styles.trustBox}>
          <Ionicons name="shield-checkmark" size={18} color={Colors.primary} />
          <Text style={styles.trustText}>
            Smart Scrap Payout Guarantee: Bank & UPI transfers are executed in real time via RBI
            regulated payment gateways.
          </Text>
        </View>
      </ScrollView>

      {/* Sticky Bottom Action Bar */}
      <View style={styles.bottomBar}>
        <View style={styles.bottomInfo}>
          <Text style={styles.bottomLabel}>Method: {paymentMethod}</Text>
          <Text style={styles.bottomValue}>₹{totalAmount}</Text>
        </View>
        <Button
          title="Confirm & Receive"
          icon="checkmark-circle"
          iconPosition="left"
          loading={isProcessing}
          disabled={isProcessing}
          onPress={handleConfirmPayment}
          style={styles.confirmButton}
        />
      </View>

      {/* Payment Success Confirmation Modal */}
      <Modal visible={showSuccessModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.successModalCard}>
            <View style={styles.modalSuccessIcon}>
              <Ionicons name="checkmark-done" size={42} color="#FFFFFF" />
            </View>

            <Text style={styles.modalSuccessTitle}>Payment Received!</Text>
            <Text style={styles.modalSuccessAmount}>₹{totalAmount}</Text>
            <Text style={styles.modalSuccessSub}>
              {paymentMethod === 'CASH'
                ? 'Cash handed over successfully by technician.'
                : `Transferred successfully via ${paymentMethod} to ${
                    paymentMethod === 'UPI' ? upiId : bankAccount
                  }.`}
            </Text>

            <View style={styles.receiptBox}>
              <View style={styles.receiptRow}>
                <Text style={styles.receiptLabel}>Transaction Ref</Text>
                <Text style={styles.receiptVal}>{completedTxnId}</Text>
              </View>
              <View style={styles.receiptRow}>
                <Text style={styles.receiptLabel}>Scrap Recycled</Text>
                <Text style={styles.receiptVal}>{netWeight} kg</Text>
              </View>
              <View style={styles.receiptRow}>
                <Text style={styles.receiptLabel}>Status</Text>
                <Text style={[styles.receiptVal, { color: '#059669', fontWeight: '800' }]}>
                  PAID & COMPLETED
                </Text>
              </View>
            </View>

            <Button title="View In My Orders" onPress={handleDone} style={{ width: '100%' }} />
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 24,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 16,
  },
  emptyText: {
    ...Typography.bodyMedium,
    color: Colors.textSecondary,
  },
  heroPayoutBox: {
    backgroundColor: '#0D3823',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
  },
  heroPayoutLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#A7F3D0',
    letterSpacing: 1,
    marginBottom: 4,
  },
  heroPayoutRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  heroCurrency: {
    fontSize: 26,
    fontWeight: '700',
    color: '#FFFFFF',
    marginRight: 4,
  },
  heroAmount: {
    fontSize: 44,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  instantBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    gap: 6,
    marginTop: 8,
  },
  instantBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FDE68A',
  },
  itemizedCard: {
    marginBottom: 16,
  },
  itemizedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  itemizedTitle: {
    ...Typography.h4,
    color: Colors.text,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    marginBottom: 8,
  },
  thCell: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
  },
  tableBodyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
  },
  tdCellBold: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  tdCell: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  subItemsWrap: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F8FAF8',
    gap: 6,
  },
  subItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  subItemLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  subItemValue: {
    fontSize: 12,
    fontWeight: '700',
    color: '#15803D',
  },
  subItemFree: {
    fontSize: 12,
    fontWeight: '700',
    color: '#059669',
  },
  divider: {
    height: 1.5,
    backgroundColor: '#E2E8F0',
    marginVertical: 12,
  },
  finalTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  finalTotalLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  finalTotalAmount: {
    fontSize: 22,
    fontWeight: '900',
    color: Colors.primaryDark,
  },
  sectionTitleRow: {
    marginBottom: 10,
  },
  sectionTitle: {
    ...Typography.h4,
    color: Colors.text,
  },
  methodCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  methodCardActive: {
    borderColor: Colors.primary,
    backgroundColor: '#F8FCF9',
  },
  methodTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  methodLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  methodTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  methodSubtitle: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  upiIconTag: {
    backgroundColor: Colors.primaryDark,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  upiIconText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  upiInputWrapper: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  bankInputWrapper: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  textInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 42,
    fontSize: 13,
    color: Colors.text,
  },
  quickUpiRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  quickUpiChip: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  quickUpiText: {
    fontSize: 11,
    color: Colors.primaryDark,
    fontWeight: '600',
  },
  trustBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F1F5F9',
    padding: 12,
    borderRadius: 12,
    gap: 8,
    marginTop: 6,
    marginBottom: 10,
  },
  trustText: {
    fontSize: 11,
    color: Colors.textSecondary,
    flex: 1,
    lineHeight: 16,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.card,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    elevation: 8,
  },
  bottomInfo: {
    flex: 1,
  },
  bottomLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  bottomValue: {
    fontSize: 22,
    fontWeight: '900',
    color: Colors.primaryDark,
  },
  confirmButton: {
    flex: 1.5,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  successModalCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
  },
  modalSuccessIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  modalSuccessTitle: {
    ...Typography.h2,
    color: Colors.primaryDark,
  },
  modalSuccessAmount: {
    fontSize: 36,
    fontWeight: '900',
    color: Colors.primaryDark,
    marginVertical: 4,
  },
  modalSuccessSub: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: 16,
  },
  receiptBox: {
    width: '100%',
    backgroundColor: '#F8FAF8',
    borderRadius: 14,
    padding: 14,
    marginBottom: 20,
    gap: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  receiptRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  receiptLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  receiptVal: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },
});
