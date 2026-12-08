import { Ionicons } from '@expo/vector-icons';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import {
  Image,
  Modal,
  RefreshControl,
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
import { Order, RootStackParamList } from '../types';

type RouteProps = RouteProp<RootStackParamList, 'MyOrders'>;

export const MyOrdersScreen: React.FC = () => {
  const route = useRoute<RouteProps>();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { orders, refreshData, loading } = useOrders();

  const initialTab = route.params?.initialTab || 'ALL';
  const [activeTab, setActiveTab] = useState<'ALL' | 'COMPLETED' | 'PENDING'>(initialTab);
  const [selectedReceiptOrder, setSelectedReceiptOrder] = useState<Order | null>(null);

  // Filter orders based on active tab
  const filteredOrders = orders.filter((order) => {
    if (activeTab === 'COMPLETED') {
      return order.status === 'COMPLETED';
    }
    if (activeTab === 'PENDING') {
      return order.status !== 'COMPLETED';
    }
    return true; // ALL
  });

  const completedCount = orders.filter((o) => o.status === 'COMPLETED').length;
  const pendingCount = orders.filter((o) => o.status !== 'COMPLETED').length;

  const handleOrderAction = (order: Order) => {
    if (order.status === 'COMPLETED') {
      setSelectedReceiptOrder(order);
    } else if (order.status === 'WEIGHING') {
      navigation.navigate('WeighVerify', { orderId: order.id });
    } else if (order.status === 'PAYMENT_PENDING') {
      navigation.navigate('PaymentSummary', { orderId: order.id });
    } else {
      navigation.navigate('PickupInProgress', { orderId: order.id });
    }
  };

  return (
    <View style={styles.container}>
      <Header
        title="My Orders"
        subtitle="Track pickups & view earnings receipts"
        rightAction={{
          icon: 'calendar-outline',
          onPress: () => navigation.navigate('SelectCategory'),
        }}
      />

      {/* Filter Tabs Header */}
      <View style={styles.tabsHeader}>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'ALL' && styles.tabButtonActive]}
          onPress={() => setActiveTab('ALL')}
          activeOpacity={0.8}
        >
          <Text style={[styles.tabText, activeTab === 'ALL' && styles.tabTextActive]}>
            All ({orders.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'PENDING' && styles.tabButtonActive]}
          onPress={() => setActiveTab('PENDING')}
          activeOpacity={0.8}
        >
          <Text style={[styles.tabText, activeTab === 'PENDING' && styles.tabTextActive]}>
            Pending ({pendingCount})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'COMPLETED' && styles.tabButtonActive]}
          onPress={() => setActiveTab('COMPLETED')}
          activeOpacity={0.8}
        >
          <Text style={[styles.tabText, activeTab === 'COMPLETED' && styles.tabTextActive]}>
            Completed ({completedCount})
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={refreshData}
            colors={[Colors.primary]}
            tintColor={Colors.primary}
          />
        }
      >
        {filteredOrders.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="cube-outline" size={36} color={Colors.textMuted} />
            </View>
            <Text style={styles.emptyTitle}>No Orders Found</Text>
            <Text style={styles.emptyDesc}>
              {activeTab === 'COMPLETED'
                ? 'You have not completed any scrap pickups yet.'
                : 'There are no active or pending scrap pickups right now.'}
            </Text>
            <Button
              title="Schedule a Pickup"
              icon="add"
              onPress={() => navigation.navigate('SelectCategory')}
              style={{ marginTop: 12 }}
            />
          </View>
        ) : (
          filteredOrders.map((order) => {
            const category =
              SCRAP_CATEGORIES[order.item.categoryId] || SCRAP_CATEGORIES.paper;
            const isCompleted = order.status === 'COMPLETED';
            const weight = order.weighed?.netWeightKg || order.item.weightKg;
            const payout =
              order.payment?.amount ||
              order.weighed?.finalPayableAmount ||
              order.pricing.finalEstimatedPrice;

            return (
              <Card key={order.id} style={styles.orderCard}>
                {/* Order Top Bar */}
                <View style={styles.orderTopBar}>
                  <View>
                    <Text style={styles.orderIdText}>{order.id}</Text>
                    <Text style={styles.orderDateText}>{order.createdAt}</Text>
                  </View>
                  <Badge status={order.status} size="medium" />
                </View>

                {/* Order Item Details */}
                <View style={styles.itemRow}>
                  <Image source={category.image} style={styles.categoryThumbnail} resizeMode="cover" />
                  <View style={styles.itemDetails}>
                    <Text style={styles.categoryName}>{order.item.categoryName} Scrap</Text>
                    <Text style={styles.itemWeightText}>
                      {weight} kg • ₹{order.item.ratePerKg}/kg
                    </Text>
                    <Text style={styles.itemAddressText} numberOfLines={1}>
                      {order.schedule.address.title}: {order.schedule.address.area}
                    </Text>
                  </View>

                  <View style={styles.payoutCol}>
                    <Text style={styles.payoutLabel}>
                      {isCompleted ? 'Earned' : 'Estimated'}
                    </Text>
                    <Text style={styles.payoutValue}>₹{payout}</Text>
                  </View>
                </View>

                {/* Collector & Scheduled Window Bar */}
                <View style={styles.metaInfoBar}>
                  <View style={styles.collectorMiniWrap}>
                    <Ionicons name="person-circle-outline" size={16} color={Colors.textSecondary} />
                    <Text style={styles.collectorMiniText}>{order.collector.name}</Text>
                  </View>
                  <View style={styles.slotMiniWrap}>
                    <Ionicons name="time-outline" size={16} color={Colors.textSecondary} />
                    <Text style={styles.slotMiniText}>{order.schedule.date}</Text>
                  </View>
                </View>

                {/* Action Button */}
                <TouchableOpacity
                  style={[styles.actionBtn, isCompleted ? styles.actionBtnOutline : styles.actionBtnPrimary]}
                  onPress={() => handleOrderAction(order)}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.actionBtnText,
                      isCompleted ? styles.actionBtnTextOutline : styles.actionBtnTextPrimary,
                    ]}
                  >
                    {isCompleted ? 'View Receipt & Details' : 'Track & Manage Pickup'}
                  </Text>
                  <Ionicons
                    name="arrow-forward"
                    size={16}
                    color={isCompleted ? Colors.primary : '#FFFFFF'}
                  />
                </TouchableOpacity>
              </Card>
            );
          })
        )}
      </ScrollView>

      {/* Completed Order Receipt Modal */}
      <Modal
        visible={!!selectedReceiptOrder}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedReceiptOrder(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Official Scrap Receipt</Text>
              <TouchableOpacity onPress={() => setSelectedReceiptOrder(null)}>
                <Ionicons name="close-circle" size={24} color={Colors.textMuted} />
              </TouchableOpacity>
            </View>

            {selectedReceiptOrder ? (
              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.receiptTop}>
                  <View style={styles.receiptCheckCircle}>
                    <Ionicons name="checkmark" size={24} color="#FFFFFF" />
                  </View>
                  <Text style={styles.receiptAmount}>
                    ₹{selectedReceiptOrder.payment?.amount || selectedReceiptOrder.pricing.finalEstimatedPrice}
                  </Text>
                  <Text style={styles.receiptPaidTag}>PAID IN FULL</Text>
                </View>

                <View style={styles.receiptDetailsBox}>
                  <View style={styles.receiptLine}>
                    <Text style={styles.rLabel}>Order ID</Text>
                    <Text style={styles.rVal}>{selectedReceiptOrder.id}</Text>
                  </View>
                  <View style={styles.receiptLine}>
                    <Text style={styles.rLabel}>Material Category</Text>
                    <Text style={styles.rVal}>{selectedReceiptOrder.item.categoryName} Scrap</Text>
                  </View>
                  <View style={styles.receiptLine}>
                    <Text style={styles.rLabel}>Certified Weight</Text>
                    <Text style={styles.rVal}>
                      {selectedReceiptOrder.weighed?.netWeightKg || selectedReceiptOrder.item.weightKg} kg
                    </Text>
                  </View>
                  <View style={styles.receiptLine}>
                    <Text style={styles.rLabel}>Rate Applied</Text>
                    <Text style={styles.rVal}>₹{selectedReceiptOrder.item.ratePerKg}/kg</Text>
                  </View>
                  <View style={styles.receiptLine}>
                    <Text style={styles.rLabel}>Payment Method</Text>
                    <Text style={styles.rVal}>{selectedReceiptOrder.payment?.method || 'UPI'}</Text>
                  </View>
                  <View style={styles.receiptLine}>
                    <Text style={styles.rLabel}>Transaction ID</Text>
                    <Text style={styles.rVal}>
                      {selectedReceiptOrder.payment?.transactionId || 'TXN-90218491'}
                    </Text>
                  </View>
                  <View style={styles.receiptLine}>
                    <Text style={styles.rLabel}>Pickup Address</Text>
                    <Text style={styles.rVal} numberOfLines={2}>
                      {selectedReceiptOrder.schedule.address.street},{' '}
                      {selectedReceiptOrder.schedule.address.area}
                    </Text>
                  </View>
                  <View style={styles.receiptLine}>
                    <Text style={styles.rLabel}>Collector</Text>
                    <Text style={styles.rVal}>{selectedReceiptOrder.collector.name}</Text>
                  </View>
                </View>

                <Button
                  title="Close Receipt"
                  onPress={() => setSelectedReceiptOrder(null)}
                  style={{ marginTop: 16 }}
                />
              </ScrollView>
            ) : null}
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
  tabsHeader: {
    flexDirection: 'row',
    backgroundColor: Colors.card,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: 8,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 20,
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
  },
  tabButtonActive: {
    backgroundColor: Colors.primaryDark,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  tabTextActive: {
    color: '#FFFFFF',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
    gap: 14,
  },
  orderCard: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  orderTopBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  orderIdText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.primaryDark,
  },
  orderDateText: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  categoryThumbnail: {
    width: 54,
    height: 54,
    borderRadius: 10,
  },
  itemDetails: {
    flex: 1,
    marginLeft: 12,
  },
  categoryName: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  itemWeightText: {
    fontSize: 12,
    color: Colors.primaryDark,
    fontWeight: '600',
    marginTop: 2,
  },
  itemAddressText: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  payoutCol: {
    alignItems: 'flex-end',
  },
  payoutLabel: {
    fontSize: 10,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  payoutValue: {
    fontSize: 18,
    fontWeight: '900',
    color: Colors.primaryDark,
  },
  metaInfoBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAF8',
    padding: 8,
    borderRadius: 8,
    marginBottom: 12,
  },
  collectorMiniWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  collectorMiniText: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  slotMiniWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  slotMiniText: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
  },
  actionBtnPrimary: {
    backgroundColor: Colors.primary,
  },
  actionBtnOutline: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },
  actionBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  actionBtnTextPrimary: {
    color: '#FFFFFF',
  },
  actionBtnTextOutline: {
    color: Colors.primary,
  },
  emptyContainer: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    ...Typography.h3,
    color: Colors.text,
  },
  emptyDesc: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 18,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    ...Typography.h3,
    color: Colors.text,
  },
  receiptTop: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  receiptCheckCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  receiptAmount: {
    fontSize: 32,
    fontWeight: '900',
    color: Colors.primaryDark,
  },
  receiptPaidTag: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.success,
    backgroundColor: Colors.successSurface,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    marginTop: 4,
  },
  receiptDetailsBox: {
    backgroundColor: '#F8FAF8',
    borderRadius: 14,
    padding: 14,
    gap: 10,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  receiptLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  rLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  rVal: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
    maxWidth: 200,
    textAlign: 'right',
  },
});
