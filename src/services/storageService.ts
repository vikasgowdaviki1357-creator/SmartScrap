import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEMO_USER, INITIAL_DEMO_ORDERS } from '../data/demoData';
import { Order, OrderStatus, PaymentDetails, UserAddress, UserProfile, WeighedVerification } from '../types';

const STORAGE_KEYS = {
  ORDERS: '@smartscrap_orders_v1',
  USER_PROFILE: '@smartscrap_user_v1',
  ACTIVE_ORDER_ID: '@smartscrap_active_order_v1',
  ONBOARDING_COMPLETED: '@smartscrap_onboarding_v1',
};

export class StorageService {
  /**
   * Load all orders from local storage, initializing with demo orders if empty
   */
  static async getOrders(): Promise<Order[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.ORDERS);
      if (data) {
        return JSON.parse(data);
      }
      // Seed with initial realistic demo orders
      await AsyncStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(INITIAL_DEMO_ORDERS));
      return INITIAL_DEMO_ORDERS;
    } catch (e) {
      console.error('Error loading orders from AsyncStorage', e);
      return INITIAL_DEMO_ORDERS;
    }
  }

  /**
   * Save full orders array
   */
  static async saveOrders(orders: Order[]): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
    } catch (e) {
      console.error('Error saving orders to AsyncStorage', e);
    }
  }

  /**
   * Add a new order
   */
  static async addOrder(newOrder: Order): Promise<Order[]> {
    const orders = await this.getOrders();
    const updated = [newOrder, ...orders.filter((o) => o.id !== newOrder.id)];
    await this.saveOrders(updated);
    return updated;
  }

  /**
   * Get an order by ID
   */
  static async getOrderById(id: string): Promise<Order | undefined> {
    const orders = await this.getOrders();
    return orders.find((o) => o.id === id);
  }

  /**
   * Update order status
   */
  static async updateOrderStatus(id: string, status: OrderStatus): Promise<Order | undefined> {
    const orders = await this.getOrders();
    const index = orders.findIndex((o) => o.id === id);
    if (index === -1) return undefined;

    orders[index].status = status;
    await this.saveOrders(orders);
    return orders[index];
  }

  /**
   * Update order weighed verification data
   */
  static async updateWeighedVerification(
    id: string,
    weighed: WeighedVerification
  ): Promise<Order | undefined> {
    const orders = await this.getOrders();
    const index = orders.findIndex((o) => o.id === id);
    if (index === -1) return undefined;

    orders[index].weighed = weighed;
    orders[index].status = 'PAYMENT_PENDING';
    await this.saveOrders(orders);
    return orders[index];
  }

  /**
   * Update order payment
   */
  static async completeOrderPayment(
    id: string,
    payment: PaymentDetails
  ): Promise<Order | undefined> {
    const orders = await this.getOrders();
    const index = orders.findIndex((o) => o.id === id);
    if (index === -1) return undefined;

    orders[index].payment = payment;
    orders[index].status = 'COMPLETED';

    // Update user stats
    const profile = await this.getUserProfile();
    const recycledKg = orders[index].weighed?.netWeightKg || orders[index].item.weightKg;
    profile.totalRecycledKg = Number((profile.totalRecycledKg + recycledKg).toFixed(1));
    profile.totalEarningsRupees += payment.amount;
    profile.impactTreesSaved = Number((profile.totalRecycledKg * 0.03).toFixed(1));
    await this.saveUserProfile(profile);

    await this.saveOrders(orders);
    return orders[index];
  }

  /**
   * User Profile persistence
   */
  static async getUserProfile(): Promise<UserProfile> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.USER_PROFILE);
      if (data) {
        return JSON.parse(data);
      }
      await AsyncStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(DEMO_USER));
      return DEMO_USER;
    } catch (e) {
      console.error('Error reading user profile', e);
      return DEMO_USER;
    }
  }

  static async saveUserProfile(profile: UserProfile): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(profile));
    } catch (e) {
      console.error('Error saving user profile', e);
    }
  }

  /**
   * Add a new saved address
   */
  static async addAddress(address: UserAddress): Promise<UserProfile> {
    const profile = await this.getUserProfile();
    profile.savedAddresses = [...profile.savedAddresses, address];
    await this.saveUserProfile(profile);
    return profile;
  }
}
