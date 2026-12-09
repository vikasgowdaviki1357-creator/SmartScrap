// src/models/Booking.js
const mongoose = require('mongoose');

const addressSchema = new mongoose.Schema({
  title: String,
  street: String,
  area: String,
  city: String,
  pincode: String,
}, { _id: false });

const pricingSnapshotSchema = new mongoose.Schema({
  basePrice: Number,
  qualityBonus: Number,
  transportationCost: Number,
  greenEcoIncentive: Number,
  finalEstimatedPrice: Number,
  explanation: String,
}, { _id: false });

const weighedVerificationSchema = new mongoose.Schema({
  capturedWeightKg: Number,
  tareWeightKg: Number,
  netWeightKg: Number,
  verifiedRatePerKg: Number,
  materialVerified: { type: Boolean, default: false },
  notes: String,
  finalPayableAmount: Number,
  verifiedAt: { type: Date },
  verifiedByCollectorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Collector' },
}, { _id: false });

const bookingSchema = new mongoose.Schema({
  bookingId: {
    type: String,
    required: true,
    unique: true,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  collectorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Collector',
    default: null,
  },
  selectedJunkyardId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Collector',
    default: null,
  },
  classificationSource: {
    type: String,
    enum: ['AI_PREDICTED', 'AI_CORRECTED', 'MANUAL'],
    default: 'MANUAL',
  },
  aiClassification: {
    predictedCategory: { type: String, trim: true },
    confidence: { type: Number },
    selectedCategory: { type: String, trim: true },
  },

  // Scrap item details
  categoryId: { type: String, required: true },
  categoryName: { type: String, required: true },
  ratePerKg: { type: Number, required: true },   // snapshot at booking time
  estimatedWeightKg: { type: Number, required: true },
  condition: {
    type: String,
    enum: ['Clean & Sorted (+10% Bonus)', 'Standard Mixed', 'Needs Pre-sorting'],
    required: true,
  },
  notes: { type: String, trim: true },

  // Pricing snapshot — stored at booking creation, immutable
  pricing: { type: pricingSnapshotSchema, required: true },

  // Schedule
  pickupAddress: { type: addressSchema, required: true },
  pickupDate: { type: String, required: true },
  pickupTimeSlot: { type: String, required: true },

  // Status machine
  status: {
    type: String,
    enum: ['BOOKED', 'ASSIGNED', 'ACCEPTED', 'ARRIVING', 'COLLECTED', 'WEIGHING', 'PAYMENT_PENDING', 'COMPLETED', 'CANCELLED'],
    default: 'BOOKED',
  },

  // Collector verification
  weighed: { type: weighedVerificationSchema, default: null },

  // Payment reference
  paymentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment', default: null },

  // Cancellation
  cancelledAt: { type: Date, default: null },
  cancelReason: { type: String, trim: true },
}, { timestamps: true });

bookingSchema.index({ userId: 1, createdAt: -1 });
bookingSchema.index({ status: 1 });

module.exports = mongoose.model('Booking', bookingSchema);

