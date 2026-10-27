import { CollectorDetails, Order, UserAddress, UserProfile } from '../types';

export const DEMO_ADDRESSES: UserAddress[] = [
  {
    id: 'addr-1',
    title: 'Home',
    street: 'Flat 402, Green Valley Apartments, 14th Main',
    area: 'Indiranagar 2nd Stage',
    city: 'Bengaluru',
    pincode: '560038',
    isDefault: true,
  },
  {
    id: 'addr-2',
    title: 'Work / Studio',
    street: 'Tech Hub Building, 3rd Floor, Sector 4',
    area: 'HSR Layout',
    city: 'Bengaluru',
    pincode: '560102',
    isDefault: false,
  },
];

export const DEMO_COLLECTOR: CollectorDetails = {
  id: 'col-101',
  name: 'Rajesh Kumar',
  phone: '+91 98765 43210',
  vehicleNumber: 'KA-04-EA-8842',
  vehicleType: 'Green Electric Cargo Auto',
  rating: 4.9,
  completedPickups: 1248,
  avatar: require('../../assets/images/collector.jpg'),
  etaMinutes: 14,
};

export const DEMO_USER: UserProfile = {
  name: 'Likhith R',
  phone: '+91 98450 12345',
  email: 'likhith@smartscrap.in',
  totalRecycledKg: 142.5,
  totalEarningsRupees: 2840,
  impactTreesSaved: 4.2,
  savedAddresses: DEMO_ADDRESSES,
  defaultUpiId: 'likhith@okhdfcbank',
};

export const INITIAL_DEMO_ORDERS: Order[] = [
  {
    id: 'SS-9042',
    createdAt: '2026-10-25 10:30 AM',
    status: 'COMPLETED',
    item: {
      categoryId: 'paper',
      categoryName: 'Paper',
      ratePerKg: 14,
      weightKg: 25,
      condition: 'Clean & Sorted (+10% Bonus)',
      estimatedValue: 385,
    },
    pricing: {
      basePrice: 350,
      qualityBonus: 35,
      transportationCost: 0,
      greenEcoIncentive: 20,
      finalEstimatedPrice: 405,
      explanation: 'Base ₹350 (25kg × ₹14) + Quality Bonus ₹35 + Eco Incentive ₹20. Free pickup.',
    },
    schedule: {
      address: DEMO_ADDRESSES[0],
      date: '25 Oct 2026',
      timeSlot: '10:00 AM - 12:00 PM',
      notes: 'Bundled with jute string',
    },
    collector: DEMO_COLLECTOR,
    weighed: {
      capturedWeightKg: 25.8,
      tareWeightKg: 0.8,
      netWeightKg: 25.0,
      verifiedRatePerKg: 14,
      materialVerified: true,
      notes: 'Clean sorted newsprint verified by certified scale',
      finalPayableAmount: 405,
      verifiedAt: '2026-10-25 11:15 AM',
    },
    payment: {
      method: 'UPI',
      upiId: 'likhith@okhdfcbank',
      transactionId: 'UPI-TXN-88219412',
      paidAt: '2026-10-25 11:18 AM',
      amount: 405,
      status: 'COMPLETED',
    },
  },
  {
    id: 'SS-9088',
    createdAt: '2026-10-27 02:15 PM',
    status: 'IN_PROGRESS',
    item: {
      categoryId: 'metal',
      categoryName: 'Metal',
      ratePerKg: 38,
      weightKg: 12,
      condition: 'Clean & Sorted (+10% Bonus)',
      estimatedValue: 501,
    },
    pricing: {
      basePrice: 456,
      qualityBonus: 45,
      transportationCost: 0,
      greenEcoIncentive: 20,
      finalEstimatedPrice: 521,
      explanation: 'Base ₹456 (12kg × ₹38) + Clean Sorted Bonus ₹45 + Green Eco Incentive ₹20.',
    },
    schedule: {
      address: DEMO_ADDRESSES[0],
      date: 'Today',
      timeSlot: '03:00 PM - 05:00 PM',
      notes: 'Aluminum beverage cans and brass utensils',
    },
    collector: DEMO_COLLECTOR,
  },
];
