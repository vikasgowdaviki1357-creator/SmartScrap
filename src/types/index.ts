import { ImageSourcePropType } from 'react-native';

export type ScrapCategoryId = 'paper' | 'plastic' | 'metal' | 'cardboard' | 'ewaste' | 'glass';

export interface ScrapCategory {
  id: ScrapCategoryId;
  name: string;
  icon: string;
  ratePerKg: number;
  unit: string;
  image: ImageSourcePropType;
  description: string;
  benefits: string;
  commonItems: string[];
}

export type MaterialCondition = 'Clean & Sorted (+10% Bonus)' | 'Standard Mixed' | 'Needs Pre-sorting';

export interface ScrapItemDetails {
  categoryId: ScrapCategoryId;
  categoryName: string;
  ratePerKg: number;
  weightKg: number;
  condition: MaterialCondition;
  notes?: string;
  estimatedValue: number;
}

export interface PricingBreakdown {
  basePrice: number;
  qualityBonus: number;
  transportationCost: number;
  greenEcoIncentive: number;
  finalEstimatedPrice: number;
  explanation: string;
}

export interface UserAddress {
  id: string;
  title: string;
  street: string;
  area: string;
  city: string;
  pincode: string;
  isDefault: boolean;
}

export interface PickupSchedule {
  address: UserAddress;
  date: string;
  timeSlot: string;
  notes?: string;
}

export interface CollectorDetails {
  id: string;
  name: string;
  phone: string;
  vehicleNumber: string;
  vehicleType: string;
  rating: number;
  completedPickups: number;
  avatar: ImageSourcePropType;
  etaMinutes: number;
  currentLocation?: {
    latitude: number;
    longitude: number;
    updatedAt?: string;
  };
}

export type OrderStatus =
  | 'SCHEDULED'
  | 'COLLECTOR_ASSIGNED'
  | 'IN_PROGRESS'
  | 'WEIGHING'
  | 'PAYMENT_PENDING'
  | 'COMPLETED'
  | 'CANCELLED';

export interface WeighedVerification {
  capturedWeightKg: number;
  tareWeightKg: number;
  netWeightKg: number;
  verifiedRatePerKg: number;
  materialVerified: boolean;
  notes: string;
  finalPayableAmount: number;
  verifiedAt: string;
}

export type PaymentMethod = 'UPI' | 'BANK_TRANSFER' | 'CASH';

export interface PaymentDetails {
  method: PaymentMethod;
  upiId?: string;
  bankAccountNumber?: string;
  ifscCode?: string;
  transactionId?: string;
  paidAt?: string;
  amount: number;
  status: 'PENDING' | 'COMPLETED';
}

export interface Order {
  id: string;
  createdAt: string;
  status: OrderStatus;
  item: ScrapItemDetails;
  pricing: PricingBreakdown;
  schedule: PickupSchedule;
  collector: CollectorDetails;
  weighed?: WeighedVerification;
  payment?: PaymentDetails;
}

export interface UserProfile {
  name: string;
  phone: string;
  email: string;
  avatarUri?: string;
  totalRecycledKg: number;
  totalEarningsRupees: number;
  impactTreesSaved: number;
  savedAddresses: UserAddress[];
  defaultUpiId: string;
}

// Navigation types
export type RootStackParamList = {
  Onboarding: undefined;
  MainTabs: { screen?: keyof MainTabParamList } | undefined;
  SelectCategory: undefined;
  AddItemDetails: { categoryId: ScrapCategoryId };
  TransparentPricing: { item: ScrapItemDetails };
  SchedulePickup: { item: ScrapItemDetails; pricing: PricingBreakdown };
  PickupConfirmation: { orderId: string };
  PickupInProgress: { orderId: string };
  WeighVerify: { orderId: string };
  PaymentSummary: { orderId: string };
  MyOrders: { initialTab?: 'ALL' | 'COMPLETED' | 'PENDING' } | undefined;
  MyProfile: undefined;
};

export type MainTabParamList = {
  HomeTab: undefined;
  CategoriesTab: undefined;
  OrdersTab: undefined;
  ProfileTab: undefined;
};
