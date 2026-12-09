// src/models/User.js
const mongoose = require('mongoose');

const addressSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  street: { type: String, required: true, trim: true },
  area: { type: String, required: true, trim: true },
  city: { type: String, required: true, trim: true },
  pincode: { type: String, required: true, trim: true },
  isDefault: { type: Boolean, default: false },
}, { _id: true });

const userSchema = new mongoose.Schema({
  firebaseUid: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    index: true,
  },
  name: { type: String, required: true, trim: true },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Invalid email address'],
  },
  emailVerified: { type: Boolean, default: false },
  role: { type: String, enum: ['customer', 'collector', 'admin'], default: 'customer' },
  savedAddresses: [addressSchema],
  defaultUpiId: { type: String, trim: true, default: '' },
  // Aggregated stats (updated on order completion)
  totalRecycledKg: { type: Number, default: 0 },
  totalEarningsRupees: { type: Number, default: 0 },
  impactTreesSaved: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
