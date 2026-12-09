// src/services/paymentApiService.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import api, { getBaseUrl, TOKEN_STORAGE_KEY } from './api';

export interface MarkReadyParams {
  bookingId: string;
  method: 'UPI' | 'BANK_TRANSFER' | 'CASH';
  upiId?: string;
  bankAccountNumber?: string;
  ifscCode?: string;
}

export interface ApiPayment {
  _id: string;
  bookingId: any;
  userId: any;
  collectorId?: any;
  status: 'PENDING' | 'PROOF_UPLOADED' | 'CONFIRMED' | 'REJECTED' | 'DISPUTED';
  amount: number;
  method: 'UPI' | 'BANK_TRANSFER' | 'CASH';
  upiId?: string;
  bankAccountNumber?: string;
  ifscCode?: string;
  internalTxnRef?: string;
  paidAt?: string;
  verifiedAt?: string;
  rejectionReason?: string;
  proofImage?: {
    filename: string;
    mimeType: string;
    sizeBytes: number;
    uploadedAt: string;
  } | null;
  dispute?: {
    isDisputed: boolean;
    reason?: string;
    status?: 'NONE' | 'OPEN' | 'RESOLVED_CONFIRMED' | 'RESOLVED_REJECTED';
    resolutionNote?: string;
    raisedAt?: string;
    resolvedAt?: string;
  };
  disputeHistory?: {
    action: string;
    decision: string;
    note: string;
    decidedAt: string;
  }[];
}

export const PaymentApiService = {
  async markReadyForPayment(params: MarkReadyParams): Promise<{ payment: ApiPayment; booking: any }> {
    const { data } = await api.post('/payments/ready', params);
    return data;
  },

  async uploadPaymentProof(
    paymentId: string,
    file: { uri: string; name?: string; type?: string }
  ): Promise<{ payment: ApiPayment; message: string }> {
    const baseUrl = await getBaseUrl();
    const token = await AsyncStorage.getItem(TOKEN_STORAGE_KEY);

    const formData = new FormData();
    formData.append('proof', {
      uri: file.uri,
      name: file.name || `payment-proof-${Date.now()}.jpg`,
      type: file.type || 'image/jpeg',
    } as any);

    const response = await fetch(`${baseUrl}/payments/${paymentId}/proof`, {
      method: 'POST',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: formData,
    });

    const data = await response.json();
    if (!response.ok || data.success === false) {
      throw new Error(data.message || `Upload failed with status ${response.status}`);
    }
    return data;
  },

  async getProofImageSource(paymentId: string): Promise<{ uri: string; headers: Record<string, string> }> {
    const baseUrl = await getBaseUrl();
    const token = await AsyncStorage.getItem(TOKEN_STORAGE_KEY);
    return {
      uri: `${baseUrl}/payments/${paymentId}/proof?t=${Date.now()}`,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    };
  },

  async confirmPayment(paymentId: string): Promise<{ payment: ApiPayment; booking: any }> {
    const { data } = await api.post(`/payments/${paymentId}/confirm`, {});
    return data;
  },

  async rejectPayment(paymentId: string, reason: string): Promise<{ payment: ApiPayment }> {
    const { data } = await api.post(`/payments/${paymentId}/reject`, { reason });
    return data;
  },

  async raiseDispute(paymentId: string, reason: string): Promise<{ payment: ApiPayment }> {
    const { data } = await api.post(`/payments/${paymentId}/dispute`, { reason });
    return data;
  },

  async getDisputedPayments(): Promise<ApiPayment[]> {
    const { data } = await api.get('/payments/disputes');
    return data.disputes;
  },

  async resolveDispute(
    paymentId: string,
    decision: 'CONFIRMED' | 'REJECTED',
    note: string
  ): Promise<{ payment: ApiPayment }> {
    const { data } = await api.post(`/payments/${paymentId}/resolve`, { decision, note });
    return data;
  },

  async getPayment(paymentId: string): Promise<ApiPayment> {
    const { data } = await api.get(`/payments/${paymentId}`);
    return data.payment;
  },
};
