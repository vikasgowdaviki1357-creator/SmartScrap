// src/services/profileApiService.ts
import api from './api';

export const ProfileApiService = {
  async getProfile(): Promise<any> {
    const { data } = await api.get('/profile');
    return data.profile;
  },

  async updateProfile(params: { name?: string; email?: string; defaultUpiId?: string }): Promise<any> {
    const { data } = await api.patch('/profile', params);
    return data.profile;
  },

  async addAddress(address: {
    title: string;
    street: string;
    area: string;
    city: string;
    pincode: string;
    isDefault?: boolean;
  }): Promise<any[]> {
    const { data } = await api.post('/profile/address', address);
    return data.savedAddresses;
  },
};

