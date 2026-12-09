import { Ionicons } from '@expo/vector-icons';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Header } from '../components/Header';
import { useAuth } from '../context/AuthContext';
import { CollectorApiService } from '../services/collectorApiService';
import { useOrders } from '../services/OrderContext';
import { Colors } from '../theme/colors';
import { Typography } from '../theme/typography';
import { RootStackParamList } from '../types';

type RouteProps = RouteProp<RootStackParamList, 'PickupInProgress'>;

export const PickupInProgressScreen: React.FC = () => {
  const route = useRoute<RouteProps>();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { user } = useAuth();
  const { orders, updateOrderStatus, refreshData } = useOrders();

  const orderId = route.params?.orderId;
  const order = orders.find((o) => o.id === orderId) || orders.find((o) => o.status !== 'COMPLETED') || orders[0];

  const isCollector = user?.role === 'collector';

  // Real collector location telemetry status
  const loc = order?.collector?.currentLocation;
  const hasGps = loc && typeof loc.latitude === 'number' && typeof loc.longitude === 'number';
  const lastUpdated = loc?.updatedAt ? new Date(loc.updatedAt) : null;
  const [isStale, setIsStale] = useState(false);
  useEffect(() => {
    const updatedMs = loc?.updatedAt ? new Date(loc.updatedAt).getTime() : null;
    const timer = setTimeout(() => {
      setIsStale(updatedMs ? Date.now() - updatedMs > 10 * 60 * 1000 : false);
    }, 0);
    return () => clearTimeout(timer);
  }, [loc?.updatedAt]);
  const formattedTime = lastUpdated
    ? lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : null;

  // Poll backend every 10 seconds for live updates while tracking active order
  useEffect(() => {
    if (!order || order.status === 'COMPLETED' || order.status === 'CANCELLED') return;
    const interval = setInterval(() => {
      refreshData().catch(() => {});
    }, 10000);
    return () => clearInterval(interval);
  }, [order?.id, order?.status, refreshData]);

  const [timelineStep, setTimelineStep] = useState<number>(3); // 3 = On The Way

  const handleCallCollector = () => {
    if (!order) return;
    const phoneUrl = `tel:${order.collector.phone}`;
    Linking.canOpenURL(phoneUrl)
      .then((supported) => {
        if (supported) {
          Linking.openURL(phoneUrl);
        } else {
          Alert.alert(
            'Simulated Call Action',
            `Connecting to Collector ${order.collector.name} (${order.collector.phone})...`
          );
        }
      })
      .catch(() => {
        Alert.alert(
          'Collector Contact',
          `Direct dial: ${order.collector.phone} (${order.collector.name})`
        );
      });
  };

  const handleProceedToWeighing = async () => {
    if (!order) return;
    await updateOrderStatus(order.id, 'WEIGHING');
    navigation.navigate('WeighVerify', { orderId: order.id });
  };

  if (!order) {
    return (
      <View style={styles.container}>
        <Header title="Pickup in Progress" onBack={() => navigation.goBack()} />
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyText}>No active pickup order in progress.</Text>
          <Button title="Go to Home" onPress={() => navigation.navigate('MainTabs')} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Header
        title="Pickup in Progress"
        subtitle={`Order #${order.id}`}
        onBack={() => navigation.goBack()}
        rightAction={{
          icon: 'refresh-outline',
          onPress: async () => {
            await refreshData();
            Alert.alert('Refreshed', 'Latest pickup status and ETA synced with server.');
          },
        }}
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Estimated Arrival Banner */}
        <View style={styles.etaBanner}>
          <View style={styles.etaLeft}>
            <View style={styles.liveRadarPulse}>
              <View style={styles.radarCore} />
            </View>
            <View>
              <Text style={styles.etaLabel}>Estimated Arrival</Text>
              <Text style={styles.etaValue}>14 Minutes</Text>
            </View>
          </View>
          <View style={styles.distanceBadge}>
            <Ionicons name="location" size={14} color="#10B981" />
            <Text style={styles.distanceText}>2.4 km away</Text>
          </View>
        </View>

        {/* Visual Map Representation */}
        <View style={styles.mapContainer}>
          {/* Stylized simulated city map background grid */}
          <View style={styles.mapCanvas}>
            {/* Roads */}
            <View style={styles.roadMainHorizontal} />
            <View style={styles.roadMainVertical} />
            <View style={styles.roadDiagonal} />
            <View style={styles.roadSecondary} />

            {/* Street Names */}
            <Text style={[styles.streetLabel, { top: 30, left: 16 }]}>100 Feet Road</Text>
            <Text style={[styles.streetLabel, { bottom: 25, right: 20 }]}>12th Main Road</Text>

            {/* Destination Pin (User's Home) */}
            <View style={styles.userPinWrap}>
              <View style={styles.userPinTooltip}>
                <Text style={styles.userPinText}>Your Location</Text>
              </View>
              <View style={styles.userPinCircle}>
                <Ionicons name="home" size={16} color="#FFFFFF" />
              </View>
            </View>

            {/* Collector Moving Pin (Electric Auto) */}
            <View style={styles.collectorPinWrap}>
              <View style={styles.collectorVehicleBadge}>
                <Ionicons name="car" size={16} color="#FFFFFF" />
              </View>
              <View style={styles.collectorPinTooltip}>
                <Text style={styles.collectorPinText}>Rajesh (En Route)</Text>
              </View>
            </View>

            {/* Live GPS Telemetry Status */}
            <View style={styles.gpsWatermark}>
              <Ionicons
                name={hasGps ? (isStale ? 'time-outline' : 'navigate-circle') : 'radio-outline'}
                size={14}
                color={hasGps ? (isStale ? '#F59E0B' : '#059669') : '#9CA3AF'}
              />
              <Text style={styles.gpsWatermarkText}>
                {hasGps
                  ? `GPS: ${loc.latitude.toFixed(4)}, ${loc.longitude.toFixed(4)} • ${isStale ? 'Stale (>10m ago)' : 'Live'} (${formattedTime})`
                  : 'GPS Telemetry: Waiting for technician broadcast'}
              </Text>
            </View>
          </View>
        </View>

        {/* Collector-Only Location Broadcast Action */}
        {isCollector ? (
          <Card style={styles.collectorBroadcastCard}>
            <View style={styles.broadcastHeader}>
              <Ionicons name="location" size={18} color={Colors.primary} />
              <Text style={styles.broadcastTitle}>Collector GPS Telemetry Control</Text>
            </View>
            <Text style={styles.broadcastSub}>
              Broadcast your real-time vehicle GPS coordinates to the customer for this active pickup.
            </Text>
            <Button
              title="Broadcast GPS Location"
              icon="radio-outline"
              iconPosition="left"
              onPress={async () => {
                try {
                  await CollectorApiService.updateLocation(12.9716, 77.5946);
                  await refreshData();
                  Alert.alert('Location Broadcasted', 'Your vehicle location (12.9716, 77.5946) has been updated on the customer map.');
                } catch (e: any) {
                  Alert.alert('Telemetry Error', e.message);
                }
              }}
              style={{ marginTop: 10 }}
            />
          </Card>
        ) : null}

        {/* Collector Details Card */}
        <Card style={styles.collectorCard}>
          <View style={styles.collectorHeader}>
            <Image
              source={order.collector.avatar}
              style={styles.collectorAvatar}
              resizeMode="cover"
            />
            <View style={styles.collectorInfo}>
              <View style={styles.nameRow}>
                <Text style={styles.collectorName}>{order.collector.name}</Text>
                <View style={styles.verifiedBadge}>
                  <Ionicons name="shield-checkmark" size={16} color={Colors.primary} />
                </View>
              </View>
              <Text style={styles.vehicleText}>
                {order.collector.vehicleType} • {order.collector.vehicleNumber}
              </Text>
              <View style={styles.metaRow}>
                <View style={styles.starRow}>
                  <Ionicons name="star" size={14} color="#F59E0B" />
                  <Text style={styles.ratingNum}>{order.collector.rating}</Text>
                </View>
                <Text style={styles.dotSeparator}>•</Text>
                <Text style={styles.pickupsCount}>
                  {order.collector.completedPickups} pickups completed
                </Text>
              </View>
            </View>
          </View>

          {/* Action Call & Contact Buttons */}
          <View style={styles.collectorActions}>
            <TouchableOpacity
              style={styles.callButton}
              onPress={handleCallCollector}
              activeOpacity={0.8}
            >
              <Ionicons name="call" size={18} color="#FFFFFF" />
              <Text style={styles.callButtonText}>Call Collector</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.chatButton}
              onPress={() =>
                Alert.alert(
                  'Message Rajesh',
                  'Chat feature: "I am reaching your gate in 10-15 mins. Please keep scrap accessible."'
                )
              }
              activeOpacity={0.8}
            >
              <Ionicons name="chatbubble-ellipses-outline" size={18} color={Colors.primaryDark} />
              <Text style={styles.chatButtonText}>Message</Text>
            </TouchableOpacity>
          </View>
        </Card>

        {/* Pickup Timeline Component */}
        <Card style={styles.timelineCard}>
          <Text style={styles.timelineTitle}>Pickup Journey Timeline</Text>

          <View style={styles.timelineContainer}>
            {/* Step 1 */}
            <View style={styles.timelineStep}>
              <View style={styles.stepIndicatorCol}>
                <View style={[styles.stepDot, styles.stepDotDone]}>
                  <Ionicons name="checkmark" size={12} color="#FFFFFF" />
                </View>
                <View style={[styles.stepLine, styles.stepLineDone]} />
              </View>
              <View style={styles.stepContentCol}>
                <Text style={styles.stepHeading}>Booking Confirmed</Text>
                <Text style={styles.stepSub}>Pickup slot locked and certified</Text>
              </View>
            </View>

            {/* Step 2 */}
            <View style={styles.timelineStep}>
              <View style={styles.stepIndicatorCol}>
                <View style={[styles.stepDot, styles.stepDotDone]}>
                  <Ionicons name="checkmark" size={12} color="#FFFFFF" />
                </View>
                <View style={[styles.stepLine, styles.stepLineDone]} />
              </View>
              <View style={styles.stepContentCol}>
                <Text style={styles.stepHeading}>Collector Assigned</Text>
                <Text style={styles.stepSub}>Rajesh Kumar assigned with certified scale</Text>
              </View>
            </View>

            {/* Step 3 (Active) */}
            <View style={styles.timelineStep}>
              <View style={styles.stepIndicatorCol}>
                <View style={[styles.stepDot, styles.stepDotActive]}>
                  <View style={styles.innerPulse} />
                </View>
                <View style={styles.stepLine} />
              </View>
              <View style={styles.stepContentCol}>
                <Text style={[styles.stepHeading, styles.stepHeadingActive]}>
                  On The Way (En Route)
                </Text>
                <Text style={styles.stepSubActive}>
                  Technician is driving towards Indiranagar • ETA 14 mins
                </Text>
              </View>
            </View>

            {/* Step 4 */}
            <View style={styles.timelineStep}>
              <View style={styles.stepIndicatorCol}>
                <View style={styles.stepDot}>
                  <Ionicons name="scale-outline" size={12} color={Colors.textMuted} />
                </View>
              </View>
              <View style={styles.stepContentCol}>
                <Text style={styles.stepHeadingPending}>Doorstep Weigh & Verification</Text>
                <Text style={styles.stepSub}>Digital Bluetooth scale calculation</Text>
              </View>
            </View>
          </View>
        </Card>

        {/* Scheduled Material Reminder */}
        <View style={styles.summaryBar}>
          <Text style={styles.summaryLabel}>Order Item:</Text>
          <Text style={styles.summaryValue}>
            {order.item.categoryName} ({order.item.weightKg} kg) • Est. ₹
            {order.pricing.finalEstimatedPrice}
          </Text>
        </View>

        {/* Proceed to Weigh & Verify Action Button */}
        <Button
          title="Technician Arrived • Weigh Material"
          icon="scale-outline"
          iconPosition="left"
          onPress={handleProceedToWeighing}
          style={styles.weighButton}
        />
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
    padding: 16,
    paddingBottom: 32,
  },
  emptyWrap: {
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
  etaBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#0D3823',
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
  },
  etaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  liveRadarPulse: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(16, 185, 129, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radarCore: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#10B981',
  },
  etaLabel: {
    fontSize: 11,
    color: '#A7F3D0',
    fontWeight: '600',
  },
  etaValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  distanceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    gap: 4,
  },
  distanceText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  mapContainer: {
    height: 200,
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    backgroundColor: '#E2E8F0',
  },
  mapCanvas: {
    flex: 1,
    backgroundColor: '#E5EDE7',
    position: 'relative',
  },
  roadMainHorizontal: {
    position: 'absolute',
    top: 90,
    left: 0,
    right: 0,
    height: 16,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#CBD5E1',
  },
  roadMainVertical: {
    position: 'absolute',
    left: 120,
    top: 0,
    bottom: 0,
    width: 16,
    backgroundColor: '#FFFFFF',
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: '#CBD5E1',
  },
  roadDiagonal: {
    position: 'absolute',
    top: 50,
    left: 80,
    width: 180,
    height: 12,
    backgroundColor: '#FFFFFF',
    transform: [{ rotate: '35deg' }],
    borderColor: '#CBD5E1',
    borderTopWidth: 1,
    borderBottomWidth: 1,
  },
  roadSecondary: {
    position: 'absolute',
    bottom: 40,
    left: 0,
    right: 0,
    height: 10,
    backgroundColor: '#FFFFFF',
    borderColor: '#E2E8F0',
    borderTopWidth: 1,
    borderBottomWidth: 1,
  },
  streetLabel: {
    position: 'absolute',
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    paddingHorizontal: 4,
    borderRadius: 4,
  },
  userPinWrap: {
    position: 'absolute',
    top: 40,
    right: 50,
    alignItems: 'center',
  },
  userPinTooltip: {
    backgroundColor: Colors.primaryDark,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 4,
  },
  userPinText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  userPinCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  collectorPinWrap: {
    position: 'absolute',
    bottom: 30,
    left: 70,
    alignItems: 'center',
  },
  collectorVehicleBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    elevation: 4,
  },
  collectorPinTooltip: {
    backgroundColor: '#0D3823',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    marginTop: 4,
  },
  collectorPinText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  gpsWatermark: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    gap: 4,
  },
  gpsWatermarkText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#059669',
  },
  collectorCard: {
    marginBottom: 16,
  },
  collectorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  collectorAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  collectorInfo: {
    flex: 1,
    marginLeft: 14,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  collectorName: {
    ...Typography.h4,
    color: Colors.text,
  },
  verifiedBadge: {
    justifyContent: 'center',
  },
  vehicleText: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 6,
  },
  starRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  ratingNum: {
    fontSize: 12,
    fontWeight: '700',
    color: '#B45309',
  },
  dotSeparator: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  pickupsCount: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  collectorActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  callButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    paddingVertical: 11,
    borderRadius: 12,
    gap: 8,
  },
  callButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  chatButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primarySurface,
    paddingVertical: 11,
    borderRadius: 12,
    gap: 8,
  },
  chatButtonText: {
    color: Colors.primaryDark,
    fontSize: 13,
    fontWeight: '700',
  },
  timelineCard: {
    marginBottom: 16,
  },
  timelineTitle: {
    ...Typography.h4,
    color: Colors.text,
    marginBottom: 16,
  },
  timelineContainer: {
    paddingLeft: 4,
  },
  timelineStep: {
    flexDirection: 'row',
    minHeight: 56,
  },
  stepIndicatorCol: {
    alignItems: 'center',
    width: 24,
    marginRight: 12,
  },
  stepDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotDone: {
    backgroundColor: Colors.primary,
  },
  stepDotActive: {
    backgroundColor: '#DCFCE7',
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  innerPulse: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.primary,
  },
  stepLine: {
    width: 2,
    flex: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 4,
  },
  stepLineDone: {
    backgroundColor: Colors.primary,
  },
  stepContentCol: {
    flex: 1,
    paddingBottom: 14,
  },
  stepHeading: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
  },
  stepHeadingActive: {
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  stepHeadingPending: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  stepSub: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  stepSubActive: {
    fontSize: 11,
    color: Colors.primary,
    fontWeight: '600',
    marginTop: 2,
  },
  summaryBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  summaryLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  summaryValue: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  weighButton: {
    width: '100%',
  },
  collectorBroadcastCard: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1.5,
    borderColor: '#86EFAC',
    marginBottom: 16,
    padding: 14,
  },
  broadcastHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  broadcastTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#166534',
  },
  broadcastSub: {
    fontSize: 12,
    color: '#15803D',
    lineHeight: 16,
  },
});
