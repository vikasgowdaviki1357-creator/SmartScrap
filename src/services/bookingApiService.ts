// src/services/bookingApiService.ts
import api from './api';
import { PricingBreakdown } from '../types';

export interface ApiBooking {
  _id: string;
  bookingId: string;
  userId: string;
  collectorId?: {
    _id: string;
    name: string;
    phone: string;
    vehicleNumber: string;
    vehicleType: string;
    rating: number;
    completedPickups: number;
    currentLocation?: { latitude: number; longitude: number; updatedAt: string };
  };
  categoryId: string;
  categoryName: string;
  ratePerKg: number;
  estimatedWeightKg: number;
  condition: string;
  notes?: string;
  pricing: PricingBreakdown;
  pickupAddress: {
    title: string;
    street: string;
    area: string;
    city: string;
    pincode: string;
  };
  pickupDate: string;
  pickupTimeSlot: string;
  status: string;
  weighed?: {
    capturedWeightKg: number;
    tareWeightKg: number;
    netWeightKg: number;
    verifiedRatePerKg: number;
    materialVerified: boolean;
    notes: string;
    finalPayableAmount: number;
    verifiedAt: string;
  };
  paymentId?: {
    _id: string;
    status: 'PENDING' | 'PROOF_UPLOADED' | 'CONFIRMED' | 'REJECTED' | 'DISPUTED';
    amount: number;
    method: string;
    paidAt?: string;
    internalTxnRef?: string;
    proofImage?: {
      filename: string;
      mimeType: string;
      uploadedAt: string;
    } | null;
    rejectionReason?: string;
    dispute?: {
      isDisputed: boolean;
      reason?: string;
      status?: 'NONE' | 'OPEN' | 'RESOLVED_CONFIRMED' | 'RESOLVED_REJECTED';
      resolutionNote?: string;
    };
  };
  createdAt: string;
  updatedAt: string;
}

export const BookingApiService = {
  async createBooking(params: {
    categoryId: string;
    weightKg: number;
    condition: string;
    notes?: string;
    pickupAddress: { title: string; street: string; area: string; city: string; pincode: string };
    pickupDate: string;
    pickupTimeSlot: string;
    junkyardId?: string;
    classificationSource?: 'AI_PREDICTED' | 'AI_CORRECTED' | 'MANUAL';
    aiClassification?: { predictedCategory: string; confidence: number; selectedCategory: string };
  }): Promise<ApiBooking> {
    const { data } = await api.post('/bookings', params);
    return data.booking;
  },

  async getMyBookings(): Promise<ApiBooking[]> {
    const { data } = await api.get('/bookings/my');
    return data.bookings;
  },

  async getBookingById(bookingId: string): Promise<ApiBooking> {
    const { data } = await api.get(`/bookings/${bookingId}`);
    return data.booking;
  },

  async cancelBooking(bookingId: string, reason?: string): Promise<ApiBooking> {
    const { data } = await api.patch(`/bookings/${bookingId}/cancel`, { reason });
    return data.booking;
  },
};

