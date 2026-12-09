// src/services/junkyardApiService.ts
import api from './api';
import { ScrapCategoryId } from '../types';

export interface JunkyardCategoryRate {
  categoryId: ScrapCategoryId | string;
  categoryName: string;
  pricePerKg: number;
  lastUpdated: string;
}

export interface NearbyJunkyard {
  id: string;
  name: string;
  address: string;
  distanceKm: number | null;
  rating: number;
  completedPickups: number;
  categories: JunkyardCategoryRate[];
  selectedCategoryRate: number | null;
  isBestRate: boolean;
}

export const JunkyardApiService = {
  async getNearbyJunkyards(params: {
    lat?: number;
    lng?: number;
    categoryId?: string;
    radiusKm?: number;
  }): Promise<{ bestRate: number | null; junkyards: NearbyJunkyard[] }> {
    const { data } = await api.get('/junkyards/nearby', { params });
    return { bestRate: data.bestRate, junkyards: data.junkyards };
  },

  async getMyRates(): Promise<{
    junkyard: { id: string; name: string; address: string; location: { latitude?: number; longitude?: number } | null };
    rates: JunkyardCategoryRate[];
  }> {
    const { data } = await api.get('/junkyards/my-rates');
    return { junkyard: data.junkyard, rates: data.rates };
  },

  async upsertMyRate(categoryId: string, pricePerKg: number): Promise<JunkyardCategoryRate> {
    const { data } = await api.put('/junkyards/my-rates', { categoryId, pricePerKg });
    return data.rate;
  },

  async updateMyProfile(params: {
    junkyardName?: string;
    address?: string;
    latitude?: number;
    longitude?: number;
  }): Promise<any> {
    const { data } = await api.patch('/junkyards/my-profile', params);
    return data.junkyard;
  },
};
