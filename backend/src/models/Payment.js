// src/models/Payment.js
const mongoose = require('mongoose');

const proofImageSchema = new mongoose.Schema({
  filename: { type: String, required: true },
  mimeType: { type: String, required: true },
  sizeBytes: { type: Number, required: true },
  storagePath: { type: String, required: true },
  uploadedAt: { type: Date, default: Date.now },
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { _id: false });

const disputeHistoryEntrySchema = new mongoose.Schema({
  action: { type: String, required: true },
  decision: { type: String, enum: ['OPEN', 'CONFIRMED', 'REJECTED'], required: true },
  note: { type: String, trim: true, default: '' },
  decidedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  decidedAt: { type: Date, default: Date.now },
}, { _id: false });

const paymentSchema = new mongoose.Schema({
  bookingId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Booking',
    required: true,
    unique: true, // one payment per booking
    index: true,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  collectorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Collector',
    default: null,
  },
  amount: { type: Number, required: true, min: 0 },
  method: {
    type: String,
    enum: ['UPI', 'BANK_TRANSFER', 'CASH'],
    required: true,
  },
  upiId: { type: String, trim: true },
  bankAccountNumber: { type: String, trim: true },
  ifscCode: { type: String, trim: true },

  status: {
    type: String,
    enum: ['PENDING', 'PROOF_UPLOADED', 'CONFIRMED', 'REJECTED', 'DISPUTED'],
    default: 'PENDING',
  },

  // Manual payment proof screenshot (stored securely off-public-webroot)
  proofImage: { type: proofImageSchema, default: null },

  // Seller verification & rejection
  sellerConfirmedAt: { type: Date, default: null },
  sellerRejectedAt: { type: Date, default: null },
  rejectionReason: { type: String, trim: true, default: '' },

  // Dispute & Admin resolution
  dispute: {
    isDisputed: { type: Boolean, default: false },
    reason: { type: String, trim: true, default: '' },
    raisedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    raisedAt: { type: Date, default: null },
    status: {
      type: String,
      enum: ['NONE', 'OPEN', 'RESOLVED_CONFIRMED', 'RESOLVED_REJECTED'],
      default: 'NONE',
    },
    resolutionNote: { type: String, trim: true, default: '' },
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    resolvedAt: { type: Date, default: null },
  },
  disputeHistory: { type: [disputeHistoryEntrySchema], default: [] },

  // Internal manual transaction reference
  internalTxnRef: { type: String, trim: true },

  verifiedAt: { type: Date },
  paidAt: { type: Date },
}, { timestamps: true });

paymentSchema.index({ userId: 1, createdAt: -1 });
paymentSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Payment', paymentSchema);
