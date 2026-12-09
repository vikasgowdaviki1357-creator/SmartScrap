// src/models/Collector.js
const mongoose = require('mongoose');

const collectorSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  name: { type: String, required: true, trim: true },
  junkyardName: { type: String, trim: true, default: '' },
  address: { type: String, trim: true, default: '' },
  location: {
    latitude: { type: Number },
    longitude: { type: Number },
  },
  phone: { type: String, required: true, trim: true },
  vehicleNumber: { type: String, required: true, trim: true },
  vehicleType: { type: String, required: true, trim: true },
  rating: { type: Number, default: 5.0, min: 1, max: 5 },
  completedPickups: { type: Number, default: 0 },
  isAvailable: { type: Boolean, default: true },
  currentLocation: {
    latitude: { type: Number },
    longitude: { type: Number },
    updatedAt: { type: Date },
  },
}, { timestamps: true });

module.exports = mongoose.model('Collector', collectorSchema);
