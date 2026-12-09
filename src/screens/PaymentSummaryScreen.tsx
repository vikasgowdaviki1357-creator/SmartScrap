// src/screens/PaymentSummaryScreen.tsx
import { Ionicons } from '@expo/vector-icons';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as ImagePicker from 'expo-image-picker';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Header } from '../components/Header';
import { useAuth } from '../context/AuthContext';
import { useOrders } from '../services/OrderContext';
import { PaymentApiService } from '../services/paymentApiService';
import { Colors } from '../theme/colors';
import { Typography } from '../theme/typography';
import { PaymentMethod, PaymentStatus, RootStackParamList } from '../types';

type RouteProps = RouteProp<RootStackParamList, 'PaymentSummary'>;

const STATUS_BADGE_MAP: Record<PaymentStatus, { label: string; color: string; bg: string }> = {
  PENDING: { label: 'Ready for Payment', color: '#D97706', bg: '#FEF3C7' },
  PROOF_UPLOADED: { label: 'Proof Uploaded • Awaiting Seller', color: '#2563EB', bg: '#EFF6FF' },
  CONFIRMED: { label: 'Payment Confirmed', color: '#059669', bg: '#ECFDF5' },
  REJECTED: { label: 'Proof Rejected', color: '#DC2626', bg: '#FEF2F2' },
  DISPUTED: { label: 'Disputed • Admin Review', color: '#DC2626', bg: '#FEF2F2' },
};

export const PaymentSummaryScreen: React.FC = () => {
  const route = useRoute<RouteProps>();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { user } = useAuth();
  const { orders, userProfile, refreshData } = useOrders();

  const orderId = route.params?.orderId;
  const order = orders.find((o) => o.id === orderId) || orders[0];

  const isCollectorOrAdmin = user?.role === 'collector' || user?.role === 'admin';
  const isSeller = user?.role === 'customer';

  const totalAmount =
    order?.payment?.amount || order?.weighed?.finalPayableAmount || order?.pricing.finalEstimatedPrice || 0;
  const netWeight = order?.weighed?.netWeightKg || order?.item.weightKg || 0;
  const rate = order?.item.ratePerKg || 0;

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(order?.payment?.method || 'UPI');
  const [upiId, setUpiId] = useState<string>(userProfile.defaultUpiId || '');
  const [bankAccount, setBankAccount] = useState<string>('');
  const [ifsc, setIfsc] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  // Proof image preview (local picked file for collector OR authorized remote image for seller/admin)
  const [pickedProof, setPickedProof] = useState<{ uri: string; name?: string; type?: string } | null>(null);
  const [remoteProofSource, setRemoteProofSource] = useState<{ uri: string; headers: Record<string, string> } | null>(null);

  // Reason modal for Reject / Dispute
  const [actionModal, setActionModal] = useState<'NONE' | 'REJECT' | 'DISPUTE'>('NONE');
  const [reasonText, setReasonText] = useState('');

  const payment = order?.payment;
  const paymentId = payment?.id;
  const paymentStatus: PaymentStatus = payment?.status || 'PENDING';

  useEffect(() => {
    let active = true;
    if (paymentId && payment?.hasProof) {
      PaymentApiService.getProofImageSource(paymentId)
        .then((src) => {
          if (active) setRemoteProofSource(src);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [paymentId, payment?.hasProof, paymentStatus]);

  const displayRemoteProof = paymentId && payment?.hasProof ? remoteProofSource : null;

  const handleMarkReady = async () => {
    if (!order || isProcessing) return;
    if (paymentMethod === 'UPI' && upiId && !upiId.includes('@')) {
      Alert.alert('Invalid UPI ID', 'Please enter a valid UPI ID (e.g. name@bank).');
      return;
    }
    if (paymentMethod === 'BANK_TRANSFER' && (bankAccount.length < 8 || ifsc.length < 5)) {
      Alert.alert('Bank Details Required', 'Please enter a valid account number and IFSC code.');
      return;
    }

    setIsProcessing(true);
    try {
      await PaymentApiService.markReadyForPayment({
        bookingId: order.id,
        method: paymentMethod,
        upiId: paymentMethod === 'UPI' ? upiId.trim() : undefined,
        bankAccountNumber: paymentMethod === 'BANK_TRANSFER' ? bankAccount.trim() : undefined,
        ifscCode: paymentMethod === 'BANK_TRANSFER' ? ifsc.trim().toUpperCase() : undefined,
      });
      await refreshData();
      Alert.alert('Ready for Payment', 'Booking is marked ready for manual payment. You can now upload payment proof.');
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Could not mark booking ready for payment.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePickScreenshot = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission Required', 'Please allow photo library access to upload a payment screenshot.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: false,
      quality: 0.8,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      const asset = result.assets[0];
      setPickedProof({
        uri: asset.uri,
        name: asset.fileName || `payment-proof-${Date.now()}.jpg`,
        type: asset.mimeType || 'image/jpeg',
      });
    }
  };

  const handleUploadProof = async () => {
    if (!paymentId || !pickedProof || isProcessing) return;
    setIsProcessing(true);
    try {
      await PaymentApiService.uploadPaymentProof(paymentId, pickedProof);
      setPickedProof(null);
      await refreshData();
      Alert.alert(
        'Proof Uploaded',
        'Payment screenshot uploaded. The seller must explicitly confirm receipt before this order is completed.'
      );
    } catch (e: any) {
      Alert.alert('Upload Failed', e.message || 'Could not upload payment screenshot.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSellerConfirm = () => {
    if (!paymentId || isProcessing) return;
    Alert.alert(
      'Confirm Payment Received',
      `Have you received ₹${totalAmount} via ${payment?.method || 'manual payment'}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Yes, Received',
          onPress: async () => {
            setIsProcessing(true);
            try {
              await PaymentApiService.confirmPayment(paymentId);
              await refreshData();
              Alert.alert('Payment Confirmed', 'Thank you! Your order is now marked as completed.', [
                { text: 'View Orders', onPress: () => navigation.navigate('MyOrders', { initialTab: 'COMPLETED' }) },
              ]);
            } catch (e: any) {
              Alert.alert('Confirmation Failed', e.message || 'Could not confirm payment.');
            } finally {
              setIsProcessing(false);
            }
          },
        },
      ]
    );
  };

  const handleSubmitReasonAction = async () => {
    if (!paymentId || !reasonText.trim() || isProcessing) {
      Alert.alert('Reason Required', 'Please enter a brief explanation.');
      return;
    }
    setIsProcessing(true);
    try {
      if (actionModal === 'REJECT') {
        await PaymentApiService.rejectPayment(paymentId, reasonText.trim());
        Alert.alert('Proof Rejected', 'The junkyard owner has been notified to upload valid proof.');
      } else if (actionModal === 'DISPUTE') {
        await PaymentApiService.raiseDispute(paymentId, reasonText.trim());
        Alert.alert('Dispute Raised', 'An administrator will review the payment proof and resolve this dispute.');
      }
      setActionModal('NONE');
      setReasonText('');
      await refreshData();
    } catch (e: any) {
      Alert.alert('Action Failed', e.message || 'Could not submit your request.');
    } finally {
      setIsProcessing(false);
    }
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

  const badgeInfo = STATUS_BADGE_MAP[paymentStatus] || STATUS_BADGE_MAP.PENDING;

  return (
    <View style={styles.container}>
      <Header
        title="Manual Payment"
        subtitle={`Order #${order.id} • Verified Settlement`}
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
          <View style={styles.statusWrap}>
            <Badge label={badgeInfo.label} color={badgeInfo.color} backgroundColor={badgeInfo.bg} />
          </View>
        </View>

        {/* Itemized Summary */}
        <Card style={styles.itemizedCard}>
          <View style={styles.itemizedHeader}>
            <Ionicons name="receipt-outline" size={18} color={Colors.primary} />
            <Text style={styles.itemizedTitle}>Verified Itemization</Text>
          </View>
          <View style={styles.rowBetween}>
            <Text style={styles.itemLabel}>
              {order.item.categoryName} ({netWeight} kg × ₹{rate}/kg)
            </Text>
            <Text style={styles.itemValue}>₹{totalAmount}</Text>
          </View>
          {payment?.method ? (
            <View style={[styles.rowBetween, { marginTop: 8 }]}>
              <Text style={styles.itemLabel}>Payment Method</Text>
              <Text style={styles.itemValue}>{payment.method}</Text>
            </View>
          ) : null}
          {payment?.transactionId ? (
            <View style={[styles.rowBetween, { marginTop: 8 }]}>
              <Text style={styles.itemLabel}>Reference ID</Text>
              <Text style={styles.itemValue}>{payment.transactionId}</Text>
            </View>
          ) : null}
        </Card>

        {/* Rejection / Dispute Notice */}
        {paymentStatus === 'REJECTED' && payment?.rejectionReason ? (
          <View style={styles.alertBanner}>
            <Ionicons name="close-circle" size={20} color={Colors.error} />
            <View style={{ flex: 1 }}>
              <Text style={styles.alertTitle}>Payment Proof Rejected</Text>
              <Text style={styles.alertBody}>{payment.rejectionReason}</Text>
            </View>
          </View>
        ) : null}

        {paymentStatus === 'DISPUTED' ? (
          <View style={styles.alertBanner}>
            <Ionicons name="warning" size={20} color={Colors.warning} />
            <View style={{ flex: 1 }}>
              <Text style={styles.alertTitle}>Dispute Under Admin Review</Text>
              <Text style={styles.alertBody}>
                Reason: {payment?.dispute?.reason || 'Payment not received'}
              </Text>
            </View>
          </View>
        ) : null}

        {/* Uploaded Proof Preview (for Seller, Collector, Admin) */}
        {displayRemoteProof ? (
          <Card style={styles.proofCard}>
            <Text style={styles.sectionTitle}>Uploaded Payment Screenshot</Text>
            <Image source={displayRemoteProof} style={styles.proofImage} resizeMode="contain" />
          </Card>
        ) : null}

        {/* JUNKYARD OWNER (COLLECTOR / ADMIN) CONTROLS */}
        {isCollectorOrAdmin && paymentStatus !== 'CONFIRMED' && paymentStatus !== 'DISPUTED' ? (
          <Card style={styles.actionCard}>
            <Text style={styles.sectionTitle}>Junkyard Owner Payment Controls</Text>

            {!paymentId ? (
              <>
                <Text style={styles.helperText}>
                  Select the manual payout method and mark this booking ready for payment.
                </Text>
                <View style={styles.methodRow}>
                  {(['UPI', 'BANK_TRANSFER', 'CASH'] as PaymentMethod[]).map((m) => (
                    <TouchableOpacity
                      key={m}
                      style={[styles.methodChip, paymentMethod === m && styles.methodChipActive]}
                      onPress={() => setPaymentMethod(m)}
                    >
                      <Text
                        style={[
                          styles.methodChipText,
                          paymentMethod === m && styles.methodChipTextActive,
                        ]}
                      >
                        {m.replace('_', ' ')}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {paymentMethod === 'UPI' ? (
                  <TextInput
                    style={styles.textInput}
                    value={upiId}
                    onChangeText={setUpiId}
                    placeholder="Seller UPI ID (optional)"
                    placeholderTextColor={Colors.textMuted}
                    autoCapitalize="none"
                  />
                ) : null}

                {paymentMethod === 'BANK_TRANSFER' ? (
                  <>
                    <TextInput
                      style={styles.textInput}
                      value={bankAccount}
                      onChangeText={setBankAccount}
                      placeholder="Bank Account Number"
                      placeholderTextColor={Colors.textMuted}
                      keyboardType="number-pad"
                    />
                    <TextInput
                      style={[styles.textInput, { marginTop: 10 }]}
                      value={ifsc}
                      onChangeText={setIfsc}
                      placeholder="IFSC Code"
                      placeholderTextColor={Colors.textMuted}
                      autoCapitalize="characters"
                    />
                  </>
                ) : null}

                <Button
                  title="Mark Ready for Payment"
                  loading={isProcessing}
                  onPress={handleMarkReady}
                  style={{ marginTop: 14 }}
                />
              </>
            ) : (
              <>
                <Text style={styles.helperText}>
                  Upload a screenshot of the completed manual transfer. The seller must confirm
                  receipt before the order is marked completed.
                </Text>

                {pickedProof ? (
                  <Image source={{ uri: pickedProof.uri }} style={styles.proofImage} resizeMode="contain" />
                ) : null}

                <Button
                  title={pickedProof ? 'Change Screenshot' : 'Select Payment Screenshot'}
                  variant="outline"
                  icon="image-outline"
                  iconPosition="left"
                  onPress={handlePickScreenshot}
                  style={{ marginTop: 10 }}
                />

                {pickedProof ? (
                  <Button
                    title="Upload Payment Proof"
                    loading={isProcessing}
                    icon="cloud-upload-outline"
                    iconPosition="left"
                    onPress={handleUploadProof}
                    style={{ marginTop: 10 }}
                  />
                ) : null}
              </>
            )}
          </Card>
        ) : null}

        {/* SELLER (CUSTOMER) CONTROLS */}
        {isSeller ? (
          <Card style={styles.actionCard}>
            <Text style={styles.sectionTitle}>Seller Payment Verification</Text>

            {!paymentId ? (
              <Text style={styles.helperText}>
                Waiting for the junkyard owner to mark this booking ready for payment and upload
                payment proof.
              </Text>
            ) : paymentStatus === 'PENDING' ? (
              <>
                <Text style={styles.helperText}>
                  {payment?.method === 'CASH'
                    ? 'Cash payout is ready. Confirm once you have received the cash.'
                    : 'Waiting for the junkyard owner to upload a payment screenshot.'}
                </Text>
                {payment?.method === 'CASH' ? (
                  <Button
                    title="Confirm Cash Received"
                    loading={isProcessing}
                    onPress={handleSellerConfirm}
                    style={{ marginTop: 12 }}
                  />
                ) : null}
                <Button
                  title="Raise Dispute"
                  variant="outline"
                  onPress={() => setActionModal('DISPUTE')}
                  style={{ marginTop: 10 }}
                />
              </>
            ) : paymentStatus === 'PROOF_UPLOADED' ? (
              <>
                <Text style={styles.helperText}>
                  Review the uploaded screenshot above and confirm only after verifying the funds in
                  your account.
                </Text>
                <Button
                  title="Confirm Payment Received"
                  loading={isProcessing}
                  icon="checkmark-circle-outline"
                  iconPosition="left"
                  onPress={handleSellerConfirm}
                  style={{ marginTop: 12 }}
                />
                <Button
                  title="Reject Invalid Proof"
                  variant="outline"
                  onPress={() => setActionModal('REJECT')}
                  style={{ marginTop: 10 }}
                />
                <Button
                  title="Raise Dispute (Payment Not Received)"
                  variant="outline"
                  onPress={() => setActionModal('DISPUTE')}
                  style={{ marginTop: 10 }}
                />
              </>
            ) : paymentStatus === 'REJECTED' ? (
              <>
                <Text style={styles.helperText}>
                  You rejected the previous proof. Waiting for re-upload, or raise a dispute for
                  admin assistance.
                </Text>
                <Button
                  title="Raise Dispute"
                  variant="outline"
                  onPress={() => setActionModal('DISPUTE')}
                  style={{ marginTop: 10 }}
                />
              </>
            ) : paymentStatus === 'CONFIRMED' ? (
              <>
                <Text style={styles.helperText}>
                  Payment of ₹{totalAmount} has been confirmed and this order is complete.
                </Text>
                <Button
                  title="Back to My Orders"
                  onPress={() => navigation.navigate('MyOrders', { initialTab: 'COMPLETED' })}
                  style={{ marginTop: 12 }}
                />
              </>
            ) : null}
          </Card>
        ) : null}

        {user?.role === 'admin' ? (
          <Button
            title="Open Admin Dispute Center"
            variant="outline"
            icon="shield-outline"
            iconPosition="left"
            onPress={() => navigation.navigate('AdminDisputes')}
            style={{ marginTop: 12 }}
          />
        ) : null}
      </ScrollView>

      {/* Reject / Dispute Reason Modal */}
      <Modal visible={actionModal !== 'NONE'} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>
              {actionModal === 'REJECT' ? 'Reject Payment Proof' : 'Raise Payment Dispute'}
            </Text>
            <Text style={styles.modalSub}>
              {actionModal === 'REJECT'
                ? 'Explain why the screenshot is invalid or incorrect:'
                : 'Describe the issue so an admin can review and resolve it:'}
            </Text>
            <TextInput
              style={styles.modalInput}
              value={reasonText}
              onChangeText={setReasonText}
              placeholder="Enter reason..."
              placeholderTextColor={Colors.textMuted}
              multiline
              numberOfLines={3}
            />
            <View style={styles.modalActions}>
              <Button
                title="Cancel"
                variant="outline"
                onPress={() => {
                  setActionModal('NONE');
                  setReasonText('');
                }}
                style={{ flex: 1 }}
              />
              <Button
                title="Submit"
                loading={isProcessing}
                onPress={handleSubmitReasonAction}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scrollContent: { padding: 16, paddingBottom: 40 },
  emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 },
  emptyText: { ...Typography.bodyMedium, color: Colors.textSecondary },
  heroPayoutBox: {
    backgroundColor: Colors.primaryDark,
    borderRadius: 18,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
  },
  heroPayoutLabel: { ...Typography.caption, color: '#A7F3D0', letterSpacing: 1 },
  heroPayoutRow: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 6 },
  heroCurrency: { fontSize: 22, fontWeight: '700', color: '#FFFFFF', marginTop: 6, marginRight: 2 },
  heroAmount: { fontSize: 40, fontWeight: '800', color: '#FFFFFF' },
  statusWrap: { marginTop: 10 },
  itemizedCard: { padding: 16, marginBottom: 14 },
  itemizedHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  itemizedTitle: { ...Typography.h4, color: Colors.text },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  itemLabel: { ...Typography.bodyMedium, color: Colors.textSecondary },
  itemValue: { ...Typography.bodyMedium, fontWeight: '700', color: Colors.text },
  alertBanner: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: Colors.errorSurface,
    borderColor: Colors.error,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  alertTitle: { ...Typography.bodyMedium, fontWeight: '700', color: Colors.text },
  alertBody: { ...Typography.bodySmall, color: Colors.textSecondary, marginTop: 2 },
  proofCard: { padding: 16, marginBottom: 14 },
  proofImage: { width: '100%', height: 220, borderRadius: 12, marginTop: 10, backgroundColor: Colors.borderLight },
  actionCard: { padding: 16, marginBottom: 14 },
  sectionTitle: { ...Typography.h4, color: Colors.text, marginBottom: 6 },
  helperText: { ...Typography.bodySmall, color: Colors.textSecondary, lineHeight: 18 },
  methodRow: { flexDirection: 'row', gap: 8, marginTop: 12, marginBottom: 12 },
  methodChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    backgroundColor: Colors.cardSecondary,
  },
  methodChipActive: { borderColor: Colors.primary, backgroundColor: Colors.primarySurface },
  methodChipText: { ...Typography.caption, fontWeight: '600', color: Colors.textSecondary },
  methodChipTextActive: { color: Colors.primary },
  textInput: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: Colors.text,
    backgroundColor: Colors.cardSecondary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: Colors.overlay,
    justifyContent: 'center',
    padding: 20,
  },
  modalBox: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 18,
  },
  modalTitle: { ...Typography.h3, color: Colors.text, marginBottom: 6 },
  modalSub: { ...Typography.bodySmall, color: Colors.textSecondary, marginBottom: 12 },
  modalInput: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    padding: 12,
    minHeight: 80,
    textAlignVertical: 'top',
    color: Colors.text,
    backgroundColor: Colors.cardSecondary,
  },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 14 },
});
