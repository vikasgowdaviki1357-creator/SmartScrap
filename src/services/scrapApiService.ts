// src/services/scrapApiService.ts
// Fetches live scrap categories and pricing from the backend
import api from './api';
import { PricingBreakdown, ScrapCategoryId, MaterialCondition } from '../types';

export interface ApiScrapCategory {
  _id: string;
  categoryId: ScrapCategoryId;
  name: string;
  icon: string;
  ratePerKg: number;
  unit: string;
  description: string;
  benefits: string;
  commonItems: string[];
}

export const ScrapApiService = {
  async getCategories(): Promise<ApiScrapCategory[]> {
    const { data } = await api.get('/scrap/categories');
    return data.categories;
  },

  async getPrices(): Promise<Record<string, { name: string; ratePerKg: number; unit: string }>> {
    const { data } = await api.get('/scrap/prices');
    return data.prices;
  },

  async getEstimate(
    categoryId: ScrapCategoryId,
    weightKg: number,
    condition: MaterialCondition
  ): Promise<PricingBreakdown & { ratePerKg: number }> {
    const { data } = await api.post('/scrap/estimate', { categoryId, weightKg, condition });
    return data.pricing;
  },
};

