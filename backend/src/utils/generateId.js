// src/utils/generateId.js
/**
 * Generates a unique Smart Scrap booking ID like SS-9042
 * Uses date + random to minimize collisions
 */
const generateBookingId = () => {
  const datePart = new Date().getFullYear().toString().slice(-2);
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `SS-${datePart}${rand}`;
};

module.exports = { generateBookingId };

