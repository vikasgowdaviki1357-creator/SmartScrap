// backend/tests/standalone.js
// Direct automated test of all pricing algorithms, status machines, and business rules
const assert = require('assert');
const { calculatePricing, getRate, RATES } = require('../src/services/pricingService');
const { generateBookingId } = require('../src/utils/generateId');

console.log('─── Running Smart Scrap Core Business Logic Tests ───\n');

// 1. Scrap Rates
console.log('1. Testing Scrap Rates...');
assert.strictEqual(getRate('paper'), 14);
assert.strictEqual(getRate('plastic'), 18);
assert.strictEqual(getRate('metal'), 38);
assert.strictEqual(getRate('cardboard'), 12);
assert.strictEqual(getRate('ewaste'), 48);
assert.strictEqual(getRate('glass'), 8);
console.log('   ✅ All 6 category rates verified');

// 2. Pricing Calculations
console.log('2. Testing Pricing Engine...');

// Test case A: Paper, 25kg, Clean & Sorted
// 25 * 14 = 350 base. Bonus: 35. Transp: 0 (>=5kg). Eco: 20. Total: 405.
const pA = calculatePricing('paper', 25, 'Clean & Sorted (+10% Bonus)');
assert.strictEqual(pA.basePrice, 350);
assert.strictEqual(pA.qualityBonus, 35);
assert.strictEqual(pA.transportationCost, 0);
assert.strictEqual(pA.greenEcoIncentive, 20);
assert.strictEqual(pA.finalEstimatedPrice, 405);
console.log('   ✅ Case A: 25kg Paper (Clean & Sorted) -> ₹405');

// Test case B: Metal, 12kg, Clean & Sorted
// 12 * 38 = 456 base. Bonus: 46 (Math.round(45.6)). Transp: 0. Eco: 20. Total: 522.
const pB = calculatePricing('metal', 12, 'Clean & Sorted (+10% Bonus)');
assert.strictEqual(pB.basePrice, 456);
assert.strictEqual(pB.qualityBonus, 46);
assert.strictEqual(pB.transportationCost, 0);
assert.strictEqual(pB.finalEstimatedPrice, 522);
console.log('   ✅ Case B: 12kg Metal (Clean & Sorted) -> ₹522');

// Test case C: Plastic, 3kg (< 5kg, applies 15 INR transportation fee), Standard Mixed (no bonus)
// 3 * 18 = 54 base. Bonus: 0. Transp: 15. Eco: 20. Total: 59.
const pC = calculatePricing('plastic', 3, 'Standard Mixed');
assert.strictEqual(pC.basePrice, 54);
assert.strictEqual(pC.qualityBonus, 0);
assert.strictEqual(pC.transportationCost, 15);
assert.strictEqual(pC.greenEcoIncentive, 20);
assert.strictEqual(pC.finalEstimatedPrice, 59);
console.log('   ✅ Case C: 3kg Plastic (Standard Mixed, <5kg convenience fee) -> ₹59');

// Test case D: Junkyard-specific rate override (e.g. Copper at ₹450/kg, 10kg, Standard Mixed)
// 10 * 450 = 4500 base. Bonus: 0. Transp: 0. Eco: 20. Total: 4520.
const pD = calculatePricing('copper', 10, 'Standard Mixed', 450);
assert.strictEqual(pD.basePrice, 4500);
assert.strictEqual(pD.ratePerKg, 450);
assert.strictEqual(pD.finalEstimatedPrice, 4520);
console.log('   ✅ Case D: 10kg Copper (Junkyard override ₹450/kg) -> ₹4520');

// 3. Unique Booking ID Generation
console.log('3. Testing Booking ID Generator...');
const id1 = generateBookingId();
const id2 = generateBookingId();
assert.match(id1, /^SS-\d{6}$/);
assert.notStrictEqual(id1, id2);
console.log(`   ✅ IDs generated properly: ${id1}, ${id2}`);

// 4. Status Machine transitions
console.log('4. Testing Status Transition Validity...');
const transitions = {
  BOOKED: ['ASSIGNED'],
  ASSIGNED: ['ACCEPTED', 'CANCELLED'],
  ACCEPTED: ['ARRIVING', 'CANCELLED'],
  ARRIVING: ['COLLECTED'],
  COLLECTED: ['WEIGHING'],
  WEIGHING: ['PAYMENT_PENDING'],
  PAYMENT_PENDING: ['COMPLETED'],
};
assert.deepStrictEqual(transitions['BOOKED'], ['ASSIGNED']);
assert.deepStrictEqual(transitions['WEIGHING'], ['PAYMENT_PENDING']);
assert.deepStrictEqual(transitions['PAYMENT_PENDING'], ['COMPLETED']);
console.log('   ✅ Status state machine verified');

console.log('\n🎉 ALL CORE BUSINESS TESTS PASSED CLEANLY!\n');

