// src/models/PickupStatusHistory.js
const mongoose = require('mongoose');

const pickupStatusHistorySchema = new mongoose.Schema({
  bookingId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Booking',
    required: true,
    index: true,
  },
  fromStatus: { type: String },
  toStatus: { type: String, required: true },
  changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  role: { type: String, enum: ['customer', 'collector', 'system', 'admin'] },
  note: { type: String, trim: true },
  timestamp: { type: Date, default: Date.now },
}, { timestamps: false });

module.exports = mongoose.model('PickupStatusHistory', pickupStatusHistorySchema);

