// src/hooks/useCategories.ts
// Hook to load categories and live rates from the backend API,
// pairing live server rates with the high-res local image assets.
import { useEffect, useState } from 'react';
import { CATEGORIES_LIST, SCRAP_CATEGORIES } from '../data/scrapCategories';
import { ScrapApiService } from '../services/scrapApiService';
import { ScrapCategory } from '../types';

export const useCategories = () => {
  const [categories, setCategories] = useState<ScrapCategory[]>(CATEGORIES_LIST);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const apiCategories = await ScrapApiService.getCategories();
      if (Array.isArray(apiCategories) && apiCategories.length > 0) {
        const merged: ScrapCategory[] = apiCategories.map((apiCat) => {
          const localMatch = SCRAP_CATEGORIES[apiCat.categoryId];
          return {
            id: apiCat.categoryId,
            name: apiCat.name || localMatch?.name || '',
            icon: apiCat.icon || localMatch?.icon || 'cube-outline',
            ratePerKg: apiCat.ratePerKg ?? localMatch?.ratePerKg ?? 10,
            unit: apiCat.unit || 'kg',
            image: localMatch?.image || require('../../assets/images/paper.jpg'),
            description: apiCat.description || localMatch?.description || '',
            benefits: apiCat.benefits || localMatch?.benefits || '',
            commonItems: apiCat.commonItems || localMatch?.commonItems || [],
          };
        });
        setCategories(merged);
      }
    } catch (err: any) {
      // Graceful fallback to local definitions if backend is unreachable
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    ScrapApiService.getCategories()
      .then((apiCategories) => {
        if (!active || !Array.isArray(apiCategories) || apiCategories.length === 0) return;
        const merged: ScrapCategory[] = apiCategories.map((apiCat) => {
          const localMatch = SCRAP_CATEGORIES[apiCat.categoryId];
          return {
            id: apiCat.categoryId,
            name: apiCat.name || localMatch?.name || '',
            icon: apiCat.icon || localMatch?.icon || 'cube-outline',
            ratePerKg: apiCat.ratePerKg ?? localMatch?.ratePerKg ?? 10,
            unit: apiCat.unit || 'kg',
            image: localMatch?.image || require('../../assets/images/paper.jpg'),
            description: apiCat.description || localMatch?.description || '',
            benefits: apiCat.benefits || localMatch?.benefits || '',
            commonItems: apiCat.commonItems || localMatch?.commonItems || [],
          };
        });
        setCategories(merged);
      })
      .catch((err: any) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return { categories, loading, error, refresh: fetchCategories };
};

