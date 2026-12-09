// src/services/OrderContext.tsx
// REWRITTEN: Now fetches all data from the backend REST API instead of AsyncStorage.
// Preserves the exact same interface so all 12 screens require minimal changes.
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { BookingApiService, ApiBooking } from './bookingApiService';
import { CollectorApiService } from './collectorApiService';
import { ProfileApiService } from './profileApiService';
import {
  Order,
  OrderStatus,
  PaymentDetails,
  PickupSchedule,
  PricingBreakdown,
  ScrapItemDetails,
  UserAddress,
  UserProfile,
} from '../types';

// ─── Adapter: convert ApiBooking → frontend Order ─────────────────────────────
const toOrder = (b: ApiBooking): Order => ({
  id: b.bookingId,
  createdAt: new Date(b.createdAt).toLocaleString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  }),
  status: mapStatus(b.status),
  item: {
    categoryId: b.categoryId as any,
    categoryName: b.categoryName,
    ratePerKg: b.ratePerKg,
    weightKg: b.estimatedWeightKg,
    condition: b.condition as any,
    notes: b.notes,
    estimatedValue: b.pricing.basePrice,
  },
  pricing: b.pricing,
  schedule: {
    address: {
      id: 'pickup-addr',
      title: b.pickupAddress.title || 'Pickup',
      street: b.pickupAddress.street,
      area: b.pickupAddress.area,
      city: b.pickupAddress.city,
      pincode: b.pickupAddress.pincode,
      isDefault: false,
    },
    date: b.pickupDate,
    timeSlot: b.pickupTimeSlot,
    notes: b.notes,
  },
  collector: b.collectorId
    ? {
        id: b.collectorId._id,
        name: b.collectorId.name,
        phone: b.collectorId.phone,
        vehicleNumber: b.collectorId.vehicleNumber,
        vehicleType: b.collectorId.vehicleType,
        rating: b.collectorId.rating,
        completedPickups: b.collectorId.completedPickups,
        avatar: require('../data/collectorPlaceholder'),
        etaMinutes: 14,
        currentLocation: b.collectorId.currentLocation,
      }
    : PLACEHOLDER_COLLECTOR,
  weighed: b.weighed
    ? {
        capturedWeightKg: b.weighed.capturedWeightKg,
        tareWeightKg: b.weighed.tareWeightKg,
        netWeightKg: b.weighed.netWeightKg,
        verifiedRatePerKg: b.weighed.verifiedRatePerKg,
        materialVerified: b.weighed.materialVerified,
        notes: b.weighed.notes,
        finalPayableAmount: b.weighed.finalPayableAmount,
        verifiedAt: b.weighed.verifiedAt,
      }
    : undefined,
  payment: b.paymentId
    ? {
        id: b.paymentId._id,
        method: b.paymentId.method as any,
        transactionId: b.paymentId.internalTxnRef || undefined,
        paidAt: b.paymentId.paidAt || undefined,
        amount: b.paymentId.amount,
        status: b.paymentId.status,
        hasProof: Boolean(b.paymentId.proofImage?.filename),
        rejectionReason: b.paymentId.rejectionReason || undefined,
        dispute: b.paymentId.dispute,
      }
    : undefined,
});

// Map backend status strings to frontend OrderStatus
const mapStatus = (s: string): OrderStatus => {
  const map: Record<string, OrderStatus> = {
    BOOKED: 'SCHEDULED',
    ASSIGNED: 'COLLECTOR_ASSIGNED',
    ACCEPTED: 'COLLECTOR_ASSIGNED',
    ARRIVING: 'IN_PROGRESS',
    COLLECTED: 'IN_PROGRESS',
    WEIGHING: 'WEIGHING',
    PAYMENT_PENDING: 'PAYMENT_PENDING',
    COMPLETED: 'COMPLETED',
    CANCELLED: 'CANCELLED',
  };
  return map[s] || 'SCHEDULED';
};

const PLACEHOLDER_COLLECTOR = {
  id: 'pending',
  name: 'Collector Pending Assignment',
  phone: '',
  vehicleNumber: '',
  vehicleType: 'Electric Cargo Auto',
  rating: 5.0,
  completedPickups: 0,
  avatar: require('../data/collectorPlaceholder'),
  etaMinutes: 30,
};

// ─── Context interface (same as before) ──────────────────────────────────────
interface OrderContextType {
  orders: Order[];
  userProfile: UserProfile;
  activeOrder: Order | null;
  draftItem: ScrapItemDetails | null;
  loading: boolean;
  setDraftItem: (item: ScrapItemDetails | null) => void;
  setActiveOrder: (order: Order | null) => void;
  createPickupOrder: (item: ScrapItemDetails, pricing: PricingBreakdown, schedule: PickupSchedule) => Promise<Order>;
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  submitWeighedVerification: (orderId: string, weighed: any) => Promise<void>;
  completePayment: (orderId: string, payment: PaymentDetails) => Promise<void>;
  addSavedAddress: (address: UserAddress) => Promise<void>;
  refreshData: () => Promise<void>;
}

const OrderContext = createContext<OrderContextType | undefined>(undefined);

export const OrderProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAuthenticated, updateUserLocally } = useAuth();

  const [orders, setOrders] = useState<Order[]>([]);
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [draftItem, setDraftItem] = useState<ScrapItemDetails | null>(null);
  const [loading, setLoading] = useState(true);

  // Build a UserProfile from the authenticated user
  const userProfile: UserProfile = {
    name: user?.name || '',
    email: user?.email || '',
    emailVerified: user?.emailVerified ?? false,
    totalRecycledKg: user?.totalRecycledKg || 0,
    totalEarningsRupees: user?.totalEarningsRupees || 0,
    impactTreesSaved: user?.impactTreesSaved || 0,
    savedAddresses: (user?.savedAddresses || []).map((a: any, idx: number) => ({
      id: a._id || `addr-${idx}`,
      title: a.title,
      street: a.street,
      area: a.area,
      city: a.city,
      pincode: a.pincode,
      isDefault: a.isDefault,
    })),
    defaultUpiId: user?.defaultUpiId || '',
  };

  const fetchOrdersList = useCallback(async (): Promise<Order[]> => {
    const myBookings = await BookingApiService.getMyBookings();
    let combined: ApiBooking[] = myBookings;
    if (user?.role === 'collector') {
      try {
        const collectorPickups = await CollectorApiService.getMyPickups();
        const seen = new Set(myBookings.map((b) => b.bookingId));
        combined = [
          ...collectorPickups.filter((p: ApiBooking) => !seen.has(p.bookingId)),
          ...myBookings,
        ];
      } catch (_) {}
    }
    return combined.map(toOrder);
  }, [user?.role]);

  const refreshData = useCallback(async () => {
    if (!isAuthenticated) {
      setOrders([]);
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const mapped = await fetchOrdersList();
      setOrders(mapped);

      // Set active order to most recent non-completed
      const inProgress = mapped.find((o) => o.status !== 'COMPLETED' && o.status !== 'CANCELLED');
      setActiveOrder(inProgress || null);
    } catch (err) {
      console.error('[OrderContext] refreshData error:', err);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, fetchOrdersList]);

  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    fetchOrdersList()
      .then((mapped) => {
        if (!active) return;
        setOrders(mapped);
        const inProgress = mapped.find((o) => o.status !== 'COMPLETED' && o.status !== 'CANCELLED');
        setActiveOrder(inProgress || null);
      })
      .catch((err) => {
        console.error('[OrderContext] refreshData error:', err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated, fetchOrdersList]);

  const createPickupOrder = async (
    item: ScrapItemDetails,
    pricing: PricingBreakdown,
    schedule: PickupSchedule
  ): Promise<Order> => {
    const booking = await BookingApiService.createBooking({
      categoryId: item.categoryId,
      weightKg: item.weightKg,
      condition: item.condition,
      notes: item.notes,
      pickupAddress: {
        title: schedule.address.title,
        street: schedule.address.street,
        area: schedule.address.area,
        city: schedule.address.city,
        pincode: schedule.address.pincode,
      },
      pickupDate: schedule.date,
      pickupTimeSlot: schedule.timeSlot,
      junkyardId: item.junkyardId,
      classificationSource: item.classificationSource,
      aiClassification: item.aiClassification,
    });

    const order = toOrder(booking);
    setOrders((prev) => [order, ...prev]);
    setActiveOrder(order);
    return order;
  };

  // Status update
  const updateOrderStatus = async (orderId: string, status: OrderStatus) => {
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
    if (activeOrder?.id === orderId) {
      setActiveOrder((prev) => (prev ? { ...prev, status } : null));
    }
  };

  const submitWeighedVerification = async (orderId: string, weighed: any) => {
    try {
      await CollectorApiService.verifyWeight(orderId, {
        capturedWeightKg: weighed.capturedWeightKg,
        tareWeightKg: weighed.tareWeightKg,
        netWeightKg: weighed.netWeightKg,
        materialVerified: weighed.materialVerified,
        notes: weighed.notes,
      });
    } catch (_) {
      // Offline fallback: update local state so customer/collector can proceed
    }
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: 'PAYMENT_PENDING', weighed } : o))
    );
    if (activeOrder?.id === orderId) {
      setActiveOrder((prev) => (prev ? { ...prev, status: 'PAYMENT_PENDING', weighed } : null));
    }
  };

  const completePayment = async (orderId: string, payment: PaymentDetails) => {
    // Payment completion is handled by PaymentSummaryScreen calling paymentApiService directly.
    // After payment, we refresh the user profile stats and orders.
    try {
      const updatedProfile = await ProfileApiService.getProfile();
      updateUserLocally({
        totalRecycledKg: updatedProfile.totalRecycledKg,
        totalEarningsRupees: updatedProfile.totalEarningsRupees,
        impactTreesSaved: updatedProfile.impactTreesSaved,
      });
    } catch (_) {}
    await refreshData();
  };

  const addSavedAddress = async (address: UserAddress) => {
    const updated = await ProfileApiService.addAddress({
      title: address.title,
      street: address.street,
      area: address.area,
      city: address.city,
      pincode: address.pincode,
      isDefault: address.isDefault,
    });
    updateUserLocally({
      savedAddresses: updated,
    });
  };

  return (
    <OrderContext.Provider
      value={{
        orders,
        userProfile,
        activeOrder,
        draftItem,
        loading,
        setDraftItem,
        setActiveOrder,
        createPickupOrder,
        updateOrderStatus,
        submitWeighedVerification,
        completePayment,
        addSavedAddress,
        refreshData,
      }}
    >
      {children}
    </OrderContext.Provider>
  );
};

export const useOrders = (): OrderContextType => {
  const context = useContext(OrderContext);
  if (!context) {
    throw new Error('useOrders must be used within an OrderProvider');
  }
  return context;
};
