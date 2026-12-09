import { SCRAP_CATEGORIES } from '../data/scrapCategories';
import { MaterialCondition, PricingBreakdown, ScrapCategoryId } from '../types';

export class PricingService {
  /**
   * Returns rate per kilogram for a category
   */
  static getRate(categoryId: ScrapCategoryId): number {
    return SCRAP_CATEGORIES[categoryId]?.ratePerKg || 10;
  }

  /**
   * Calculates estimated value: weight (kg) * rate (₹/kg)
   */
  static calculateEstimatedValue(
    categoryId: ScrapCategoryId,
    weightKg: number,
    rateOverride?: number
  ): number {
    const rate = rateOverride && rateOverride > 0 ? rateOverride : this.getRate(categoryId);
    return Math.round(weightKg * rate);
  }

  /**
   * Calculates comprehensive transparent pricing breakdown
   */
  static calculatePricing(
    categoryId: ScrapCategoryId,
    weightKg: number,
    condition: MaterialCondition,
    rateOverride?: number
  ): PricingBreakdown {
    const rate = rateOverride && rateOverride > 0 ? rateOverride : this.getRate(categoryId);
    const basePrice = Math.round(weightKg * rate);

    // Quality bonus: 10% for clean and segregated scrap
    const qualityBonus = condition.startsWith('Clean') ? Math.round(basePrice * 0.1) : 0;

    // Transportation fee: Free pickup for 5kg or above
    const transportationCost = weightKg >= 5 ? 0 : 15;

    // Smart Scrap Green Incentive reward to encourage segregation
    const greenEcoIncentive = 20;

    const finalEstimatedPrice = Math.max(
      0,
      basePrice + qualityBonus - transportationCost + greenEcoIncentive
    );

    const explanation =
      `Base: ₹${basePrice} (${weightKg} kg × ₹${rate}/kg)` +
      (qualityBonus > 0 ? ` + Quality Bonus ₹${qualityBonus} (Clean & Sorted)` : '') +
      (transportationCost === 0
        ? ` + Free Doorstep Pickup (₹0)`
        : ` - Nominal Convenience Fee (₹${transportationCost})`) +
      ` + Smart Scrap Green Reward (₹${greenEcoIncentive}).`;

    return {
      basePrice,
      qualityBonus,
      transportationCost,
      greenEcoIncentive,
      finalEstimatedPrice,
      explanation,
    };
  }
}
