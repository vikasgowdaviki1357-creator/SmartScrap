// src/models/User.js
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const addressSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  street: { type: String, required: true, trim: true },
  area: { type: String, required: true, trim: true },
  city: { type: String, required: true, trim: true },
  pincode: { type: String, required: true, trim: true },
  isDefault: { type: Boolean, default: false },
}, { _id: true });

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  phone: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    match: [/^\+?[0-9]{10,13}$/, 'Invalid phone number'],
  },
  email: {
    type: String,
    trim: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Invalid email'],
  },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['customer', 'collector', 'admin'], default: 'customer' },
  savedAddresses: [addressSchema],
  defaultUpiId: { type: String, trim: true, default: '' },
  // Aggregated stats (updated on order completion)
  totalRecycledKg: { type: Number, default: 0 },
  totalEarningsRupees: { type: Number, default: 0 },
  impactTreesSaved: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('passwordHash')) return next();
  this.passwordHash = await bcrypt.hash(this.passwordHash, 12);
  next();
});

// Compare plain password
userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.passwordHash);
};

// Never return passwordHash in JSON
userSchema.set('toJSON', {
  transform: (_, obj) => {
    delete obj.passwordHash;
    return obj;
  },
});

module.exports = mongoose.model('User', userSchema);

