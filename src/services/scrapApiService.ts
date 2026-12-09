// src/services/scrapApiService.ts
// Fetches live scrap categories, AI classification, and pricing from the backend
import AsyncStorage from '@react-native-async-storage/async-storage';
import api, { getBaseUrl, TOKEN_STORAGE_KEY } from './api';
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

export interface AiClassificationResult {
  aiAvailable: boolean;
  fallbackToManual: boolean;
  unclearOrUnsupported?: boolean;
  predictedCategory?: string;
  categoryId?: ScrapCategoryId;
  confidence?: number;
  reason?: string;
  message?: string;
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
    condition: MaterialCondition,
    junkyardId?: string
  ): Promise<PricingBreakdown & { ratePerKg: number }> {
    const { data } = await api.post('/scrap/estimate', {
      categoryId,
      weightKg,
      condition,
      junkyardId,
    });
    return data.pricing;
  },

  async classifyScrapImage(file: {
    uri: string;
    name?: string;
    type?: string;
  }): Promise<AiClassificationResult> {
    const baseUrl = await getBaseUrl();
    const token = await AsyncStorage.getItem(TOKEN_STORAGE_KEY);

    const formData = new FormData();
    formData.append('image', {
      uri: file.uri,
      name: file.name || `scrap-${Date.now()}.jpg`,
      type: file.type || 'image/jpeg',
    } as any);

    const response = await fetch(`${baseUrl}/scrap/classify`, {
      method: 'POST',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: formData,
    });

    const data = await response.json();
    if (!response.ok || data.success === false) {
      throw new Error(data.message || 'Image classification failed');
    }
    return data;
  },
};
