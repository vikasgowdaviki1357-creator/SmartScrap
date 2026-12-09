// src/models/JunkyardRate.js
const mongoose = require('mongoose');

const junkyardRateSchema = new mongoose.Schema({
  junkyardId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Collector',
    required: true,
    index: true,
  },
  ownerUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  categoryId: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
  },
  categoryName: {
    type: String,
    required: true,
    trim: true,
  },
  pricePerKg: {
    type: Number,
    required: true,
    min: 0.5,
  },
  lastUpdated: {
    type: Date,
    default: Date.now,
  },
}, { timestamps: true });

junkyardRateSchema.index({ junkyardId: 1, categoryId: 1 }, { unique: true });

module.exports = mongoose.model('JunkyardRate', junkyardRateSchema);
