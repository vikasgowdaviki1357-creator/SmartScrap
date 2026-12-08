// src/controllers/profileController.js
const User = require('../models/User');

// GET /api/profile
const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('-passwordHash');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, profile: user });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/profile
const updateProfile = async (req, res, next) => {
  try {
    const { name, email, defaultUpiId } = req.body;

    const updates = {};
    if (name) updates.name = name.trim();
    if (email) updates.email = email.trim().toLowerCase();
    if (defaultUpiId !== undefined) updates.defaultUpiId = defaultUpiId.trim();

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    ).select('-passwordHash');

    res.json({ success: true, profile: user });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/profile/address  — add a new address
const addAddress = async (req, res, next) => {
  try {
    const { title, street, area, city, pincode, isDefault } = req.body;

    if (!title || !street || !area || !city || !pincode) {
      return res.status(400).json({ success: false, message: 'All address fields are required' });
    }

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    if (isDefault) {
      // Clear existing defaults
      user.savedAddresses.forEach((addr) => { addr.isDefault = false; });
    }

    user.savedAddresses.push({ title, street, area, city, pincode, isDefault: !!isDefault });
    await user.save();

    res.json({ success: true, savedAddresses: user.savedAddresses });
  } catch (err) {
    next(err);
  }
};

module.exports = { getProfile, updateProfile, addAddress };

