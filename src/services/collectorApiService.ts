// src/services/collectorApiService.ts
import api from './api';

export const CollectorApiService = {
  async getMyPickups(): Promise<any[]> {
    const { data } = await api.get('/collector/pickups');
    return data.pickups;
  },

  async acceptPickup(bookingId: string): Promise<any> {
    const { data } = await api.post(`/collector/pickups/${bookingId}/accept`);
    return data.booking;
  },

  async updateStatus(bookingId: string, status: string, note?: string): Promise<any> {
    const { data } = await api.patch(`/collector/pickups/${bookingId}/status`, { status, note });
    return data.booking;
  },

  async verifyWeight(
    bookingId: string,
    params: {
      capturedWeightKg: number;
      tareWeightKg: number;
      netWeightKg: number;
      materialVerified: boolean;
      notes?: string;
    }
  ): Promise<any> {
    const { data } = await api.post(`/collector/pickups/${bookingId}/verify-weight`, params);
    return data;
  },

  async updateLocation(latitude: number, longitude: number): Promise<any> {
    const { data } = await api.post('/collector/location', { latitude, longitude });
    return data.location;
  },
};

