// src/models/ScrapCategory.js
const mongoose = require('mongoose');

const scrapCategorySchema = new mongoose.Schema({
  categoryId: {
    type: String,
    required: true,
    unique: true,
    enum: ['paper', 'plastic', 'metal', 'cardboard', 'ewaste', 'glass'],
  },
  name: { type: String, required: true, trim: true },
  icon: { type: String, default: 'cube-outline' },
  ratePerKg: { type: Number, required: true, min: 0 },
  unit: { type: String, default: 'kg' },
  description: { type: String, trim: true },
  benefits: { type: String, trim: true },
  commonItems: [{ type: String }],
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model('ScrapCategory', scrapCategorySchema);

