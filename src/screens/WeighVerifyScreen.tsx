import { Ionicons } from '@expo/vector-icons';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Header } from '../components/Header';
import { SCRAP_CATEGORIES } from '../data/scrapCategories';
import { useOrders } from '../services/OrderContext';
import { Colors } from '../theme/colors';
import { Typography } from '../theme/typography';
import { RootStackParamList, WeighedVerification } from '../types';

type RouteProps = RouteProp<RootStackParamList, 'WeighVerify'>;

export const WeighVerifyScreen: React.FC = () => {
  const route = useRoute<RouteProps>();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { orders, submitWeighedVerification } = useOrders();

  const orderId = route.params?.orderId;
  const order = orders.find((o) => o.id === orderId) || orders[0];

  const category = order
    ? SCRAP_CATEGORIES[order.item.categoryId] || SCRAP_CATEGORIES.paper
    : SCRAP_CATEGORIES.paper;

  // Initial weights based on estimated item weight
  const estimatedWeight = order?.item.weightKg || 15;
  const [tareWeightKg] = useState<number>(0.6);
  const [capturedWeightKg, setCapturedWeightKg] = useState<number>(estimatedWeight + 0.6);
  const [netWeightKg, setNetWeightKg] = useState<number>(estimatedWeight);
  const [isVerified, setIsVerified] = useState<boolean>(true);
  const [hasPhotoEvidence, setHasPhotoEvidence] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Calculate live verified payout
  const rate = order?.item.ratePerKg || 14;
  const subtotal = Math.round(netWeightKg * rate);
  const qualityBonus = order?.item.condition.startsWith('Clean') ? Math.round(subtotal * 0.1) : 0;
  const greenBonus = 20;
  const finalPayable = subtotal + qualityBonus + greenBonus;

  const handleAdjustWeight = (delta: number) => {
    const nextNet = Math.max(1, Number((netWeightKg + delta).toFixed(1)));
    setNetWeightKg(nextNet);
    setCapturedWeightKg(Number((nextNet + tareWeightKg).toFixed(1)));
  };

  const handleProceedToPayment = async () => {
    if (!order) return;
    setIsSubmitting(true);

    const weighedResult: WeighedVerification = {
      capturedWeightKg,
      tareWeightKg,
      netWeightKg,
      verifiedRatePerKg: rate,
      materialVerified: true,
      notes: `Verified by Bluetooth Scale BT-8802. Customer confirmed weight.`,
      finalPayableAmount: finalPayable,
      verifiedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    await submitWeighedVerification(order.id, weighedResult);
    setIsSubmitting(false);

    navigation.navigate('PaymentSummary', { orderId: order.id });
  };

  if (!order) {
    return (
      <View style={styles.container}>
        <Header title="Weigh & Verify" onBack={() => navigation.goBack()} />
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>Order not found.</Text>
          <Button title="Back to Orders" onPress={() => navigation.navigate('MainTabs')} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Header
        title="Weigh & Verify"
        subtitle={`Order #${order.id} • Doorstep Scale`}
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Material Card with Image */}
        <Card style={styles.materialCard}>
          <Image source={category.image} style={styles.materialImage} resizeMode="cover" />
          <View style={styles.materialContent}>
            <View style={styles.materialTitleRow}>
              <Text style={styles.materialTitle}>{order.item.categoryName} Scrap</Text>
              <Badge status="WEIGHING" label="Live Scale" />
            </View>
            <Text style={styles.materialRate}>Locked Rate: ₹{order.item.ratePerKg} / kg</Text>
            <Text style={styles.materialCondition}>{order.item.condition}</Text>
          </View>
        </Card>

        {/* Digital Scale Display Unit */}
        <View style={styles.scaleContainer}>
          {/* Scale Head Bar */}
          <View style={styles.scaleHeaderBar}>
            <View style={styles.scaleStatusLeft}>
              <View style={styles.liveIndicator} />
              <Text style={styles.scaleDeviceText}>SmartScale BT-8802 • CALIBRATED</Text>
            </View>
            <View style={styles.scaleAccuracyBadge}>
              <Text style={styles.scaleAccuracyText}>±0.05 kg Precision</Text>
            </View>
          </View>

          {/* Scale LCD Main Digital Readout */}
          <View style={styles.lcdScreen}>
            <Text style={styles.lcdLabel}>NET CERTIFIED WEIGHT</Text>
            <View style={styles.lcdNumberRow}>
              <Text style={styles.lcdNumber}>{netWeightKg.toFixed(1)}</Text>
              <Text style={styles.lcdUnit}>KG</Text>
            </View>

            {/* Scale Gross vs Tare Sub-readings */}
            <View style={styles.lcdSubRow}>
              <View style={styles.lcdSubItem}>
                <Text style={styles.lcdSubLabel}>GROSS WEIGHT</Text>
                <Text style={styles.lcdSubValue}>{capturedWeightKg.toFixed(1)} kg</Text>
              </View>
              <View style={styles.lcdDivider} />
              <View style={styles.lcdSubItem}>
                <Text style={styles.lcdSubLabel}>TARE (BAG/CONTAINER)</Text>
                <Text style={styles.lcdSubValue}>-{tareWeightKg.toFixed(1)} kg</Text>
              </View>
            </View>
          </View>

          {/* Quick Weight Fine-tune Simulation Buttons */}
          <View style={styles.scaleControls}>
            <Text style={styles.scaleControlLabel}>Doorstep Scale Recalibrate:</Text>
            <View style={styles.adjustRow}>
              <TouchableOpacity
                style={styles.adjustBtn}
                onPress={() => handleAdjustWeight(-0.5)}
                activeOpacity={0.7}
              >
                <Text style={styles.adjustBtnText}>-0.5 kg</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.adjustBtn}
                onPress={() => handleAdjustWeight(-0.1)}
                activeOpacity={0.7}
              >
                <Text style={styles.adjustBtnText}>-0.1 kg</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.adjustBtn}
                onPress={() => handleAdjustWeight(+0.1)}
                activeOpacity={0.7}
              >
                <Text style={styles.adjustBtnText}>+0.1 kg</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.adjustBtn}
                onPress={() => handleAdjustWeight(+0.5)}
                activeOpacity={0.7}
              >
                <Text style={styles.adjustBtnText}>+0.5 kg</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Verification Status Card */}
        <Card style={styles.verificationCard}>
          <View style={styles.verifyHeader}>
            <View style={styles.verifyIconBadge}>
              <Ionicons name="checkmark-done" size={20} color="#FFFFFF" />
            </View>
            <View style={styles.verifyTitleCol}>
              <Text style={styles.verifyTitle}>Weight Verification Status</Text>
              <Text style={styles.verifySub}>
                Digitally captured and verified with customer present
              </Text>
            </View>
          </View>

          <View style={styles.verifyCheckList}>
            <TouchableOpacity
              style={styles.checkItem}
              onPress={() => setIsVerified(!isVerified)}
              activeOpacity={0.8}
            >
              <Ionicons
                name={isVerified ? 'checkbox' : 'square-outline'}
                size={22}
                color={isVerified ? Colors.primary : Colors.textMuted}
              />
              <Text style={styles.checkItemText}>
                I confirm the digital scale reading of {netWeightKg.toFixed(1)} kg is accurate
              </Text>
            </TouchableOpacity>

            <View style={styles.certificationBadge}>
              <Ionicons name="shield-checkmark" size={16} color={Colors.primary} />
              <Text style={styles.certText}>
                Certified by Inspector Weights & Measures Govt. Stamp #KA-2026-904
              </Text>
            </View>
          </View>
        </Card>

        {/* Verified Payable Calculation Breakdown */}
        <Card style={styles.calcCard}>
          <Text style={styles.calcTitle}>Live Amount Calculation</Text>

          <View style={styles.calcRow}>
            <Text style={styles.calcLabel}>
              Net Material Value ({netWeightKg.toFixed(1)} kg × ₹{rate}/kg)
            </Text>
            <Text style={styles.calcValue}>₹{subtotal}</Text>
          </View>

          {qualityBonus > 0 ? (
            <View style={styles.calcRow}>
              <Text style={styles.calcLabel}>Clean Quality Bonus (+10%)</Text>
              <Text style={[styles.calcValue, styles.bonusText]}>+₹{qualityBonus}</Text>
            </View>
          ) : null}

          <View style={styles.calcRow}>
            <Text style={styles.calcLabel}>Smart Scrap Green Eco Incentive</Text>
            <Text style={[styles.calcValue, styles.bonusText]}>+₹{greenBonus}</Text>
          </View>

          <View style={styles.calcDivider} />

          <View style={styles.calcTotalRow}>
            <Text style={styles.calcTotalLabel}>Total Verified Payable Amount</Text>
            <Text style={styles.calcTotalValue}>₹{finalPayable}</Text>
          </View>
        </Card>

        {/* Payment Readiness Banner */}
        <View style={styles.paymentReadyBanner}>
          <Ionicons name="flash" size={20} color="#F59E0B" />
          <View style={{ flex: 1 }}>
            <Text style={styles.readyTitle}>Payment Readiness: 100% Ready</Text>
            <Text style={styles.readySub}>
              Instant bank credit or cash in hand will be transferred immediately.
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Sticky Bottom Bar */}
      <View style={styles.bottomBar}>
        <View style={styles.bottomInfo}>
          <Text style={styles.bottomTotalLabel}>Total Payout</Text>
          <Text style={styles.bottomTotalAmount}>₹{finalPayable}</Text>
        </View>
        <Button
          title="Proceed to Payment"
          icon="cash-outline"
          iconPosition="left"
          loading={isSubmitting}
          disabled={!isVerified}
          onPress={handleProceedToPayment}
          style={styles.paymentButton}
        />
      </View>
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
  materialCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    marginBottom: 16,
  },
  materialImage: {
    width: 72,
    height: 72,
    borderRadius: 12,
  },
  materialContent: {
    flex: 1,
    marginLeft: 12,
  },
  materialTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  materialTitle: {
    ...Typography.h4,
    color: Colors.text,
  },
  materialRate: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primaryDark,
    marginTop: 2,
  },
  materialCondition: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  scaleContainer: {
    backgroundColor: '#0A1E14',
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#10B981',
  },
  scaleHeaderBar: {
    backgroundColor: '#06150D',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(16, 185, 129, 0.2)',
  },
  scaleStatusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  liveIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10B981',
  },
  scaleDeviceText: {
    fontSize: 11,
    color: '#A7F3D0',
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  scaleAccuracyBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  scaleAccuracyText: {
    fontSize: 10,
    color: '#6EE7B7',
    fontWeight: '600',
  },
  lcdScreen: {
    padding: 20,
    alignItems: 'center',
    backgroundColor: '#0D2B1B',
  },
  lcdLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6EE7B7',
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  lcdNumberRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  lcdNumber: {
    fontSize: 52,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 2,
  },
  lcdUnit: {
    fontSize: 22,
    fontWeight: '800',
    color: '#10B981',
  },
  lcdSubRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  lcdSubItem: {
    alignItems: 'center',
  },
  lcdSubLabel: {
    fontSize: 9,
    color: '#A7F3D0',
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  lcdSubValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
    marginTop: 2,
  },
  lcdDivider: {
    width: 1,
    height: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  scaleControls: {
    padding: 12,
    backgroundColor: '#081C12',
    borderTopWidth: 1,
    borderTopColor: 'rgba(16, 185, 129, 0.15)',
  },
  scaleControlLabel: {
    fontSize: 11,
    color: '#A7F3D0',
    fontWeight: '500',
    marginBottom: 8,
  },
  adjustRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  adjustBtn: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    paddingVertical: 6,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  adjustBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  verificationCard: {
    marginBottom: 16,
  },
  verifyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  verifyIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifyTitleCol: {
    flex: 1,
  },
  verifyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  verifySub: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  verifyCheckList: {
    gap: 10,
  },
  checkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#F8FAF8',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  checkItemText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.text,
    flex: 1,
  },
  certificationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
  },
  certText: {
    fontSize: 11,
    color: Colors.textSecondary,
    flex: 1,
  },
  calcCard: {
    marginBottom: 16,
  },
  calcTitle: {
    ...Typography.h4,
    color: Colors.text,
    marginBottom: 12,
  },
  calcRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  calcLabel: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  calcValue: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  bonusText: {
    color: '#15803D',
  },
  calcDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 10,
  },
  calcTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  calcTotalLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  calcTotalValue: {
    fontSize: 22,
    fontWeight: '900',
    color: Colors.primaryDark,
  },
  paymentReadyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#6EE7B7',
    gap: 12,
    marginBottom: 10,
  },
  readyTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#065F46',
  },
  readySub: {
    fontSize: 11,
    color: '#047857',
    marginTop: 2,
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
  bottomTotalLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  bottomTotalAmount: {
    fontSize: 24,
    fontWeight: '900',
    color: Colors.primaryDark,
  },
  paymentButton: {
    flex: 1.5,
  },
});
