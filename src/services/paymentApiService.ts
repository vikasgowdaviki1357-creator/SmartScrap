// src/services/paymentApiService.ts
import api from './api';

export interface CreatePaymentParams {
  bookingId: string;
  method: 'UPI' | 'BANK_TRANSFER' | 'CASH';
  upiId?: string;
  bankAccountNumber?: string;
  ifscCode?: string;
}

export interface PaymentResult {
  success: boolean;
  payment?: {
    _id: string;
    status: string;
    amount: number;
    method: string;
    internalTxnRef?: string;
    paidAt?: string;
  };
  // Razorpay fields returned when gateway is configured
  razorpayOrderId?: string;
  razorpayKeyId?: string;
  amount?: number;
  currency?: string;
  // Pending integration flag
  pendingIntegration?: boolean;
  message?: string;
}

export const PaymentApiService = {
  async createPayment(params: CreatePaymentParams): Promise<PaymentResult> {
    const { data } = await api.post('/payments/create', params);
    return data;
  },

  async verifyPayment(params: {
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
    bookingId: string;
  }): Promise<{ payment: any }> {
    const { data } = await api.post('/payments/verify', params);
    return data;
  },

  async getPayment(paymentId: string): Promise<any> {
    const { data } = await api.get(`/payments/${paymentId}`);
    return data.payment;
  },
};

