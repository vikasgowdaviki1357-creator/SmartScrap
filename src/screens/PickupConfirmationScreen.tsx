import { Ionicons } from '@expo/vector-icons';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { useOrders } from '../services/OrderContext';
import { Colors } from '../theme/colors';
import { Typography } from '../theme/typography';
import { RootStackParamList } from '../types';

type RouteProps = RouteProp<RootStackParamList, 'PickupConfirmation'>;

export const PickupConfirmationScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const route = useRoute<RouteProps>();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { orders } = useOrders();

  const orderId = route.params?.orderId;
  const order = orders.find((o) => o.id === orderId) || orders[0];

  const handleTrackPickup = () => {
    if (order) {
      navigation.navigate('PickupInProgress', { orderId: order.id });
    }
  };

  const handleViewOrders = () => {
    navigation.navigate('MyOrders', { initialTab: 'PENDING' });
  };

  const handleGoHome = () => {
    navigation.navigate('MainTabs');
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom + 16 }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Success Icon */}
        <View style={styles.successIconWrapper}>
          <View style={styles.outerRing}>
            <View style={styles.innerCircle}>
              <Ionicons name="checkmark" size={48} color="#FFFFFF" />
            </View>
          </View>
        </View>

        {/* Confirmation Message */}
        <Text style={styles.title}>Pickup Confirmed!</Text>
        <Text style={styles.subtitle}>
          Your doorstep scrap collection request has been placed. Our certified technician will
          arrive with digital scales.
        </Text>

        {/* Booking ID Pill */}
        <View style={styles.bookingIdPill}>
          <Text style={styles.bookingIdLabel}>Booking ID:</Text>
          <Text style={styles.bookingIdValue}>{order ? order.id : 'SS-8890'}</Text>
        </View>

        {order ? (
          <>
            {/* Booking Details Card */}
            <Card style={styles.detailsCard}>
              <View style={styles.cardHeader}>
                <Ionicons name="calendar-outline" size={18} color={Colors.primary} />
                <Text style={styles.cardSectionTitle}>Pickup Slot</Text>
              </View>
              <Text style={styles.slotText}>
                {order.schedule.date} • {order.schedule.timeSlot}
              </Text>

              <View style={styles.divider} />

              <View style={styles.cardHeader}>
                <Ionicons name="location-outline" size={18} color={Colors.primary} />
                <Text style={styles.cardSectionTitle}>Address</Text>
              </View>
              <Text style={styles.addressTitle}>{order.schedule.address.title}</Text>
              <Text style={styles.addressDetails}>
                {order.schedule.address.street}, {order.schedule.address.area},{' '}
                {order.schedule.address.city} - {order.schedule.address.pincode}
              </Text>

              <View style={styles.divider} />

              <View style={styles.cardHeader}>
                <Ionicons name="cube-outline" size={18} color={Colors.primary} />
                <Text style={styles.cardSectionTitle}>Scrap Material</Text>
              </View>
              <View style={styles.materialRow}>
                <Text style={styles.materialName}>{order.item.categoryName} Scrap</Text>
                <Text style={styles.materialEst}>
                  ~{order.item.weightKg} kg @ ₹{order.item.ratePerKg}/kg
                </Text>
              </View>

              <View style={styles.estimatedPayoutRow}>
                <Text style={styles.payoutLabel}>Estimated Payout:</Text>
                <Text style={styles.payoutValue}>₹{order.pricing.finalEstimatedPrice}</Text>
              </View>
            </Card>

            {/* Assigned Collector Preview */}
            <Card style={styles.collectorCard}>
              <View style={styles.collectorRow}>
                <View style={styles.collectorAvatarWrap}>
                  <Ionicons name="person" size={20} color={Colors.primary} />
                </View>
                <View style={styles.collectorInfo}>
                  <Text style={styles.collectorName}>{order.collector.name}</Text>
                  <Text style={styles.collectorSub}>
                    {order.collector.vehicleType} • {order.collector.vehicleNumber}
                  </Text>
                </View>
                <View style={styles.ratingBadge}>
                  <Ionicons name="star" size={12} color="#F59E0B" />
                  <Text style={styles.ratingText}>{order.collector.rating}</Text>
                </View>
              </View>
            </Card>
          </>
        ) : null}

        {/* Action Buttons */}
        <View style={styles.buttonsGroup}>
          <Button
            title="Track Pickup in Real-Time"
            icon="navigate"
            iconPosition="left"
            onPress={handleTrackPickup}
            style={styles.trackBtn}
          />

          <Button
            title="View All Orders"
            variant="outline"
            icon="receipt-outline"
            iconPosition="left"
            onPress={handleViewOrders}
            style={styles.viewOrdersBtn}
          />

          <TouchableOpacity onPress={handleGoHome} style={styles.homeLink}>
            <Text style={styles.homeLinkText}>Return to Home Screen</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    padding: 20,
    alignItems: 'center',
  },
  successIconWrapper: {
    marginTop: 20,
    marginBottom: 16,
  },
  outerRing: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  innerCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...Typography.h1,
    color: Colors.primaryDark,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    ...Typography.bodyMedium,
    color: Colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: 16,
    lineHeight: 20,
    marginBottom: 16,
  },
  bookingIdPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primarySurface,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#C6E8CD',
  },
  bookingIdLabel: {
    fontSize: 12,
    color: Colors.primaryDark,
    fontWeight: '600',
  },
  bookingIdValue: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.primaryDark,
    letterSpacing: 0.5,
  },
  detailsCard: {
    width: '100%',
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  cardSectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primaryDark,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  slotText: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
    marginLeft: 26,
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 12,
  },
  addressTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
    marginLeft: 26,
  },
  addressDetails: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginLeft: 26,
    marginTop: 2,
  },
  materialRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginLeft: 26,
    marginTop: 4,
  },
  materialName: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  materialEst: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  estimatedPayoutRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    padding: 10,
    borderRadius: 10,
    marginTop: 12,
  },
  payoutLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#166534',
  },
  payoutValue: {
    fontSize: 16,
    fontWeight: '800',
    color: '#166534',
  },
  collectorCard: {
    width: '100%',
    marginBottom: 20,
    backgroundColor: '#FAFCFA',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  collectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  collectorAvatarWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primarySurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  collectorInfo: {
    flex: 1,
    marginLeft: 12,
  },
  collectorName: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  collectorSub: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    gap: 4,
  },
  ratingText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#B45309',
  },
  buttonsGroup: {
    width: '100%',
    gap: 12,
  },
  trackBtn: {
    width: '100%',
  },
  viewOrdersBtn: {
    width: '100%',
  },
  homeLink: {
    paddingVertical: 8,
    alignItems: 'center',
  },
  homeLinkText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
});
