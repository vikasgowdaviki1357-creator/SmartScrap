// src/controllers/bookingController.js
const Booking = require('../models/Booking');
const PickupStatusHistory = require('../models/PickupStatusHistory');
const ScrapCategory = require('../models/ScrapCategory');
const JunkyardRate = require('../models/JunkyardRate');
const { calculatePricing, getRate } = require('../services/pricingService');
const { SUPPORTED_CATEGORIES } = require('../services/aiClassificationService');
const { generateBookingId } = require('../utils/generateId');

// POST /api/bookings  — create new booking
const createBooking = async (req, res, next) => {
  try {
    const {
      categoryId,
      weightKg,
      condition,
      notes,
      pickupAddress,
      pickupDate,
      pickupTimeSlot,
      junkyardId,
      classificationSource,
      aiClassification,
    } = req.body;

    // Validate required fields
    if (!categoryId || !weightKg || !condition || !pickupAddress || !pickupDate || !pickupTimeSlot) {
      return res.status(400).json({ success: false, message: 'Missing required booking fields' });
    }

    const weight = parseFloat(weightKg);
    if (isNaN(weight) || weight < 1) {
      return res.status(400).json({ success: false, message: 'Weight must be at least 1 kg' });
    }

    const normalizedCat = String(categoryId).trim().toLowerCase();
    // Verify category from DB or supported AI categories
    const category = await ScrapCategory.findOne({ categoryId: normalizedCat, isActive: true });
    const supportedAiCat = SUPPORTED_CATEGORIES.find((c) => c.id === normalizedCat);
    if (!category && !supportedAiCat) {
      return res.status(404).json({ success: false, message: 'Invalid scrap category' });
    }

    // Use selected junkyard's rate from MongoDB when available; never trust frontend prices
    let effectiveRate = category?.ratePerKg || getRate(normalizedCat);
    let selectedJunkyardObjectId = null;
    if (junkyardId) {
      const junkyardRate = await JunkyardRate.findOne({
        junkyardId,
        categoryId: normalizedCat,
      });
      if (junkyardRate) {
        effectiveRate = junkyardRate.pricePerKg;
        selectedJunkyardObjectId = junkyardRate.junkyardId;
      }
    }

    // Calculate pricing snapshot at booking time
    const pricing = calculatePricing(normalizedCat, weight, condition, effectiveRate);

    // Generate unique booking ID
    let bookingId;
    let attempts = 0;
    do {
      bookingId = generateBookingId();
      attempts++;
      if (attempts > 10) throw new Error('Could not generate unique booking ID');
    } while (await Booking.exists({ bookingId }));

    const allowedSources = ['AI_PREDICTED', 'AI_CORRECTED', 'MANUAL'];
    const safeSource = allowedSources.includes(classificationSource) ? classificationSource : 'MANUAL';

    const booking = new Booking({
      bookingId,
      userId: req.user._id,
      selectedJunkyardId: selectedJunkyardObjectId,
      categoryId: normalizedCat,
      categoryName: category?.name || supportedAiCat.label,
      ratePerKg: effectiveRate,
      estimatedWeightKg: weight,
      condition,
      classificationSource: safeSource,
      aiClassification:
        safeSource !== 'MANUAL' && aiClassification
          ? {
              predictedCategory: String(aiClassification.predictedCategory || ''),
              confidence: Number(aiClassification.confidence) || 0,
              selectedCategory: category?.name || supportedAiCat.label,
            }
          : undefined,
      notes: notes ? notes.trim() : undefined,
      pricing,
      pickupAddress: {
        title: pickupAddress.title || 'Home',
        street: pickupAddress.street,
        area: pickupAddress.area,
        city: pickupAddress.city,
        pincode: pickupAddress.pincode,
      },
      pickupDate,
      pickupTimeSlot,
      status: 'BOOKED',
    });

    await booking.save();

    // Record initial status history
    await PickupStatusHistory.create({
      bookingId: booking._id,
      fromStatus: null,
      toStatus: 'BOOKED',
      changedBy: req.user._id,
      role: 'customer',
      note: 'Booking created by customer',
    });

    res.status(201).json({ success: true, booking });
  } catch (err) {
    next(err);
  }
};

// GET /api/bookings/my  — customer's own bookings
const getMyBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .populate('collectorId', 'name phone vehicleNumber vehicleType rating completedPickups')
      .populate('paymentId', 'status amount method paidAt internalTxnRef proofImage rejectionReason dispute');

    res.json({ success: true, bookings });
  } catch (err) {
    next(err);
  }
};

// GET /api/bookings/:id  — single booking
const getBookingById = async (req, res, next) => {
  try {
    const booking = await Booking.findOne({
      bookingId: req.params.id,
      userId: req.user._id, // ensure ownership
    })
      .populate('collectorId', 'name phone vehicleNumber vehicleType rating completedPickups currentLocation')
      .populate('paymentId');

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    res.json({ success: true, booking });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/bookings/:id/cancel
const cancelBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findOne({
      bookingId: req.params.id,
      userId: req.user._id,
    });

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    const nonCancellableStatuses = ['COLLECTED', 'WEIGHING', 'PAYMENT_PENDING', 'COMPLETED', 'CANCELLED'];
    if (nonCancellableStatuses.includes(booking.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel a booking with status ${booking.status}`,
      });
    }

    const prevStatus = booking.status;
    booking.status = 'CANCELLED';
    booking.cancelledAt = new Date();
    booking.cancelReason = req.body.reason || 'Cancelled by customer';
    await booking.save();

    await PickupStatusHistory.create({
      bookingId: booking._id,
      fromStatus: prevStatus,
      toStatus: 'CANCELLED',
      changedBy: req.user._id,
      role: 'customer',
      note: booking.cancelReason,
    });

    res.json({ success: true, message: 'Booking cancelled', booking });
  } catch (err) {
    next(err);
  }
};

module.exports = { createBooking, getMyBookings, getBookingById, cancelBooking };

