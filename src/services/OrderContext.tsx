import React, { createContext, useContext, useEffect, useState } from 'react';
import { DEMO_COLLECTOR, DEMO_USER } from '../data/demoData';
import {
  Order,
  OrderStatus,
  PaymentDetails,
  PickupSchedule,
  PricingBreakdown,
  ScrapItemDetails,
  UserAddress,
  UserProfile,
  WeighedVerification,
} from '../types';
import { StorageService } from './storageService';

interface OrderContextType {
  orders: Order[];
  userProfile: UserProfile;
  activeOrder: Order | null;
  draftItem: ScrapItemDetails | null;
  loading: boolean;
  setDraftItem: (item: ScrapItemDetails | null) => void;
  setActiveOrder: (order: Order | null) => void;
  createPickupOrder: (
    item: ScrapItemDetails,
    pricing: PricingBreakdown,
    schedule: PickupSchedule
  ) => Promise<Order>;
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  submitWeighedVerification: (orderId: string, weighed: WeighedVerification) => Promise<void>;
  completePayment: (orderId: string, payment: PaymentDetails) => Promise<void>;
  addSavedAddress: (address: UserAddress) => Promise<void>;
  refreshData: () => Promise<void>;
}

const OrderContext = createContext<OrderContextType | undefined>(undefined);

export const OrderProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [userProfile, setUserProfile] = useState<UserProfile>(DEMO_USER);
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [draftItem, setDraftItem] = useState<ScrapItemDetails | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const refreshData = async () => {
    try {
      const [storedOrders, profile] = await Promise.all([
        StorageService.getOrders(),
        StorageService.getUserProfile(),
      ]);
      setOrders(storedOrders);
      setUserProfile(profile);

      // Default active order if none selected
      if (!activeOrder && storedOrders.length > 0) {
        const inProgress = storedOrders.find((o) => o.status !== 'COMPLETED');
        setActiveOrder(inProgress || storedOrders[0]);
      }
    } catch (e) {
      console.error('Failed to load storage data in OrderProvider', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshData();
  }, []);

  const createPickupOrder = async (
    item: ScrapItemDetails,
    pricing: PricingBreakdown,
    schedule: PickupSchedule
  ): Promise<Order> => {
    const newOrderId = `SS-${Math.floor(1000 + Math.random() * 9000)}`;
    const now = new Date();
    const formattedDate = `${now.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })} ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;

    const newOrder: Order = {
      id: newOrderId,
      createdAt: formattedDate,
      status: 'SCHEDULED',
      item,
      pricing,
      schedule,
      collector: {
        ...DEMO_COLLECTOR,
        etaMinutes: Math.floor(12 + Math.random() * 15),
      },
    };

    const updated = await StorageService.addOrder(newOrder);
    setOrders(updated);
    setActiveOrder(newOrder);
    return newOrder;
  };

  const updateOrderStatus = async (orderId: string, status: OrderStatus) => {
    const updated = await StorageService.updateOrderStatus(orderId, status);
    if (updated) {
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      if (activeOrder?.id === orderId) {
        setActiveOrder(updated);
      }
    }
  };

  const submitWeighedVerification = async (orderId: string, weighed: WeighedVerification) => {
    const updated = await StorageService.updateWeighedVerification(orderId, weighed);
    if (updated) {
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      if (activeOrder?.id === orderId) {
        setActiveOrder(updated);
      }
    }
  };

  const completePayment = async (orderId: string, payment: PaymentDetails) => {
    const updated = await StorageService.completeOrderPayment(orderId, payment);
    if (updated) {
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      if (activeOrder?.id === orderId) {
        setActiveOrder(updated);
      }
      const updatedProfile = await StorageService.getUserProfile();
      setUserProfile(updatedProfile);
    }
  };

  const addSavedAddress = async (address: UserAddress) => {
    const updated = await StorageService.addAddress(address);
    setUserProfile(updated);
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
