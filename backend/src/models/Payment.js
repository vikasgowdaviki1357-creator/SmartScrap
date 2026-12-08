// src/models/Payment.js
const mongoose = require('mongoose');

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
  amount: { type: Number, required: true, min: 0 },
  method: {
    type: String,
    enum: ['UPI', 'BANK_TRANSFER', 'CASH'],
    required: true,
  },
  // UPI
  upiId: { type: String, trim: true },
  // Bank
  bankAccountNumber: { type: String, trim: true },
  ifscCode: { type: String, trim: true },

  status: {
    type: String,
    enum: ['PENDING', 'INITIATED', 'COMPLETED', 'FAILED', 'REFUNDED'],
    default: 'PENDING',
  },

  // Razorpay
  razorpayOrderId: { type: String, trim: true },
  razorpayPaymentId: { type: String, trim: true },
  razorpaySignature: { type: String, trim: true },

  // Internal transaction reference (for non-Razorpay methods like CASH)
  internalTxnRef: { type: String, trim: true },

  verifiedAt: { type: Date },
  paidAt: { type: Date },
}, { timestamps: true });

paymentSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Payment', paymentSchema);

