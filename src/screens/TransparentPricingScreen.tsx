import { Ionicons } from '@expo/vector-icons';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useMemo } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Header } from '../components/Header';
import { PricingService } from '../services/pricingService';
import { Colors } from '../theme/colors';
import { Typography } from '../theme/typography';
import { RootStackParamList } from '../types';

type RouteProps = RouteProp<RootStackParamList, 'TransparentPricing'>;

export const TransparentPricingScreen: React.FC = () => {
  const route = useRoute<RouteProps>();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const item = route.params?.item;

  const pricing = useMemo(() => {
    if (!item) {
      return PricingService.calculatePricing('paper', 15, 'Clean & Sorted (+10% Bonus)');
    }
    return PricingService.calculatePricing(
      item.categoryId,
      item.weightKg,
      item.condition,
      item.ratePerKg
    );
  }, [item]);

  if (!item) {
    return (
      <View style={styles.container}>
        <Header title="Transparent Pricing" onBack={() => navigation.goBack()} />
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>No item details found. Please select a category.</Text>
          <Button title="Select Category" onPress={() => navigation.navigate('SelectCategory')} />
        </View>
      </View>
    );
  }

  const handleProceedToSchedule = () => {
    navigation.navigate('SchedulePickup', { item, pricing });
  };

  return (
    <View style={styles.container}>
      <Header
        title="Transparent Pricing"
        subtitle="Zero Hidden Charges • Certified Fair Value"
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Selected Scrap Summary Strip */}
        <View style={styles.itemSummaryStrip}>
          <View>
            <Text style={styles.summaryTitle}>{item.categoryName} Scrap</Text>
            <Text style={styles.summaryMeta}>
              {item.weightKg} kg estimated • {item.condition.split(' ')[0]} condition
            </Text>
          </View>
          <View style={styles.ratePill}>
            <Text style={styles.ratePillText}>₹{item.ratePerKg}/kg</Text>
          </View>
        </View>

        {/* Itemized Calculation Card */}
        <Card style={styles.breakdownCard}>
          <View style={styles.cardHeader}>
            <Ionicons name="receipt-outline" size={20} color={Colors.primary} />
            <Text style={styles.cardTitle}>Itemized Price Breakdown</Text>
          </View>

          {/* Line 1: Base Price */}
          <View style={styles.pricingRow}>
            <View style={styles.labelCol}>
              <Text style={styles.rowLabel}>Base Material Value</Text>
              <Text style={styles.rowSubLabel}>
                {item.weightKg} kg × ₹{item.ratePerKg}/kg
              </Text>
            </View>
            <Text style={styles.rowValue}>₹{pricing.basePrice}</Text>
          </View>

          {/* Line 2: Quality Bonus */}
          <View style={styles.pricingRow}>
            <View style={styles.labelCol}>
              <View style={styles.bonusLabelRow}>
                <Text style={styles.rowLabel}>Quality Segregation Bonus</Text>
                <View style={styles.bonusChip}>
                  <Text style={styles.bonusChipText}>+10%</Text>
                </View>
              </View>
              <Text style={styles.rowSubLabel}>Clean, dry, and segregated scrap</Text>
            </View>
            <Text style={[styles.rowValue, styles.bonusValue]}>
              +₹{pricing.qualityBonus}
            </Text>
          </View>

          {/* Line 3: Transportation Cost */}
          <View style={styles.pricingRow}>
            <View style={styles.labelCol}>
              <Text style={styles.rowLabel}>Doorstep Transportation</Text>
              <Text style={styles.rowSubLabel}>
                {pricing.transportationCost === 0
                  ? 'Free doorstep pickup for ≥ 5kg'
                  : 'Convenience charge for micro-quantity'}
              </Text>
            </View>
            <Text
              style={[
                styles.rowValue,
                pricing.transportationCost === 0 ? styles.freeValue : styles.chargeValue,
              ]}
            >
              {pricing.transportationCost === 0 ? 'FREE (₹0)' : `₹${pricing.transportationCost}`}
            </Text>
          </View>

          {/* Line 4: Green Eco Incentive */}
          <View style={styles.pricingRow}>
            <View style={styles.labelCol}>
              <Text style={styles.rowLabel}>Green Eco Incentive</Text>
              <Text style={styles.rowSubLabel}>Smart Scrap eco-warrior reward</Text>
            </View>
            <Text style={[styles.rowValue, styles.bonusValue]}>
              +₹{pricing.greenEcoIncentive}
            </Text>
          </View>

          {/* Divider */}
          <View style={styles.divider} />

          {/* Final Estimated Total */}
          <View style={styles.totalRow}>
            <View>
              <Text style={styles.totalLabel}>Final Estimated Payout</Text>
              <Text style={styles.totalSubLabel}>Guaranteed minimum doorstep value</Text>
            </View>
            <Text style={styles.totalAmount}>₹{pricing.finalEstimatedPrice}</Text>
          </View>
        </Card>

        {/* Pricing Explanation & Transparency Guarantee */}
        <Card style={styles.explanationCard}>
          <View style={styles.explanationHeader}>
            <Ionicons name="shield-checkmark" size={22} color={Colors.primary} />
            <Text style={styles.explanationTitle}>Transparent Pricing Policy</Text>
          </View>

          <Text style={styles.explanationText}>{pricing.explanation}</Text>

          <View style={styles.policyPoints}>
            <View style={styles.policyItem}>
              <Ionicons name="checkmark-circle" size={16} color={Colors.success} />
              <Text style={styles.policyText}>
                Certified digital hanging & platform scales calibrated to ±0.05kg.
              </Text>
            </View>
            <View style={styles.policyItem}>
              <Ionicons name="checkmark-circle" size={16} color={Colors.success} />
              <Text style={styles.policyText}>
                No deductions or hidden sorting charges during weighing.
              </Text>
            </View>
            <View style={styles.policyItem}>
              <Ionicons name="checkmark-circle" size={16} color={Colors.success} />
              <Text style={styles.policyText}>
                Rates are locked for 48 hours from the moment you schedule.
              </Text>
            </View>
          </View>
        </Card>

        {/* Illustrative Disclaimer Note */}
        <View style={styles.disclaimerBox}>
          <Ionicons name="help-circle-outline" size={16} color={Colors.textSecondary} />
          <Text style={styles.disclaimerText}>
            Note: Rates are illustrative demo benchmark values based on Bengaluru regional recycling
            mills. Final payment is based on actual certified weight captured at doorstep.
          </Text>
        </View>
      </ScrollView>

      {/* Sticky Bottom Proceed Bar */}
      <View style={styles.bottomBar}>
        <View style={styles.bottomSummary}>
          <Text style={styles.bottomLabel}>Payable to You</Text>
          <Text style={styles.bottomValue}>₹{pricing.finalEstimatedPrice}</Text>
        </View>
        <Button
          title="Schedule Pickup"
          icon="calendar-outline"
          iconPosition="left"
          onPress={handleProceedToSchedule}
          style={styles.scheduleButton}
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
  itemSummaryStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#0D3823',
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
  },
  summaryTitle: {
    ...Typography.h3,
    color: '#FFFFFF',
  },
  summaryMeta: {
    fontSize: 12,
    color: '#A7F3D0',
    marginTop: 2,
  },
  ratePill: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  ratePillText: {
    color: '#FDE68A',
    fontWeight: '800',
    fontSize: 14,
  },
  breakdownCard: {
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  cardTitle: {
    ...Typography.h4,
    color: Colors.text,
  },
  pricingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  labelCol: {
    flex: 1,
    paddingRight: 10,
  },
  bonusLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  bonusChip: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  bonusChipText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#15803D',
  },
  rowLabel: {
    ...Typography.bodyMedium,
    fontWeight: '600',
    color: Colors.text,
  },
  rowSubLabel: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  rowValue: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  bonusValue: {
    color: '#15803D',
  },
  freeValue: {
    color: '#059669',
    fontWeight: '800',
  },
  chargeValue: {
    color: Colors.textSecondary,
  },
  divider: {
    height: 1.5,
    backgroundColor: '#E2E8F0',
    marginVertical: 12,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 4,
  },
  totalLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  totalSubLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  totalAmount: {
    fontSize: 26,
    fontWeight: '900',
    color: Colors.primaryDark,
  },
  explanationCard: {
    marginBottom: 16,
    backgroundColor: '#F8FAF8',
    borderWidth: 1,
    borderColor: '#C6E8CD',
  },
  explanationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  explanationTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  explanationText: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    lineHeight: 18,
    marginBottom: 12,
  },
  policyPoints: {
    gap: 8,
  },
  policyItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  policyText: {
    fontSize: 12,
    color: Colors.text,
    flex: 1,
    lineHeight: 16,
  },
  disclaimerBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    gap: 8,
    marginBottom: 10,
  },
  disclaimerText: {
    fontSize: 11,
    color: Colors.textSecondary,
    flex: 1,
    lineHeight: 15,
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
  },
  bottomSummary: {
    flex: 1,
  },
  bottomLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  bottomValue: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.primaryDark,
  },
  scheduleButton: {
    flex: 1.5,
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 16,
  },
  errorText: {
    ...Typography.bodyMedium,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
});
