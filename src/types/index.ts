import { ImageSourcePropType } from 'react-native';

export type ScrapCategoryId =
  | 'paper'
  | 'plastic'
  | 'metal'
  | 'iron'
  | 'steel'
  | 'aluminium'
  | 'copper'
  | 'cardboard'
  | 'ewaste'
  | 'glass'
  | 'other';

export type ClassificationSource = 'AI_PREDICTED' | 'AI_CORRECTED' | 'MANUAL';

export interface AiClassificationMetadata {
  predictedCategory: string;
  confidence: number;
  selectedCategory: string;
}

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
  junkyardId?: string;
  junkyardName?: string;
  classificationSource?: ClassificationSource;
  aiClassification?: AiClassificationMetadata;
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

export type PaymentStatus = 'PENDING' | 'PROOF_UPLOADED' | 'CONFIRMED' | 'REJECTED' | 'DISPUTED';

export interface PaymentDetails {
  id?: string;
  method: PaymentMethod;
  upiId?: string;
  bankAccountNumber?: string;
  ifscCode?: string;
  transactionId?: string;
  paidAt?: string;
  amount: number;
  status: PaymentStatus;
  hasProof?: boolean;
  rejectionReason?: string;
  dispute?: {
    isDisputed: boolean;
    reason?: string;
    status?: 'NONE' | 'OPEN' | 'RESOLVED_CONFIRMED' | 'RESOLVED_REJECTED';
    resolutionNote?: string;
  };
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
  email: string;
  emailVerified?: boolean;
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
  ForgotPassword: { initialEmail?: string } | undefined;
  EmailVerification: { email: string };
  MainTabs: { screen?: keyof MainTabParamList } | undefined;
  SelectCategory: undefined;
  ScrapClassifier: undefined;
  NearbyJunkyards: {
    categoryId?: ScrapCategoryId;
    categoryName?: string;
    classificationSource?: ClassificationSource;
    aiClassification?: AiClassificationMetadata;
  } | undefined;
  JunkyardRates: undefined;
  AddItemDetails: {
    categoryId: ScrapCategoryId;
    categoryName?: string;
    junkyardId?: string;
    junkyardName?: string;
    junkyardRatePerKg?: number;
    classificationSource?: ClassificationSource;
    aiClassification?: AiClassificationMetadata;
  };
  TransparentPricing: { item: ScrapItemDetails };
  SchedulePickup: { item: ScrapItemDetails; pricing: PricingBreakdown };
  PickupConfirmation: { orderId: string };
  PickupInProgress: { orderId: string };
  WeighVerify: { orderId: string };
  PaymentSummary: { orderId: string };
  AdminDisputes: undefined;
  MyOrders: { initialTab?: 'ALL' | 'COMPLETED' | 'PENDING' } | undefined;
  MyProfile: undefined;
};

export type MainTabParamList = {
  HomeTab: undefined;
  CategoriesTab: undefined;
  OrdersTab: undefined;
  ProfileTab: undefined;
};
