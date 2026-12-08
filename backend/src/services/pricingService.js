// src/services/pricingService.js
/**
 * Server-side pricing engine — mirrors the frontend PricingService.ts
 * Single source of truth for all pricing calculations.
 */

const RATES = {
  paper: 14,
  plastic: 18,
  metal: 38,
  cardboard: 12,
  ewaste: 48,
  glass: 8,
};

const calculatePricing = (categoryId, weightKg, condition) => {
  const rate = RATES[categoryId] || 10;
  const basePrice = Math.round(weightKg * rate);

  // 10% quality bonus for clean & sorted
  const qualityBonus = condition && condition.startsWith('Clean')
    ? Math.round(basePrice * 0.1)
    : 0;

  // Free pickup for 5kg+
  const transportationCost = weightKg >= 5 ? 0 : 15;

  // Green eco incentive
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
    ratePerKg: rate,
  };
};

const getRate = (categoryId) => RATES[categoryId] || 10;

module.exports = { calculatePricing, getRate, RATES };

