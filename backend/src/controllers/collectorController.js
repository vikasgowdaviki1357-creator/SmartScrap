// src/controllers/collectorController.js
const Booking = require('../models/Booking');
const Collector = require('../models/Collector');
const PickupStatusHistory = require('../models/PickupStatusHistory');
const User = require('../models/User');

// Valid status transitions for collectors
const VALID_TRANSITIONS = {
  BOOKED: ['ASSIGNED'],
  ASSIGNED: ['ACCEPTED', 'CANCELLED'],
  ACCEPTED: ['ARRIVING', 'CANCELLED'],
  ARRIVING: ['COLLECTED'],
  COLLECTED: ['WEIGHING'],
  WEIGHING: ['PAYMENT_PENDING'],
  PAYMENT_PENDING: ['COMPLETED'],
};

// GET /api/collector/pickups  — bookings assigned to this collector
const getMyPickups = async (req, res, next) => {
  try {
    const collector = await Collector.findOne({ userId: req.user._id });
    if (!collector) {
      return res.status(403).json({ success: false, message: 'Collector profile not found' });
    }

    const pickups = await Booking.find({
      $or: [{ collectorId: collector._id }, { selectedJunkyardId: collector._id }],
    })
      .sort({ createdAt: -1 })
      .populate('userId', 'name email')
      .populate('collectorId', 'name phone vehicleNumber vehicleType rating completedPickups')
      .populate('paymentId', 'status amount method paidAt internalTxnRef proofImage rejectionReason dispute');

    res.json({ success: true, pickups });
  } catch (err) {
    next(err);
  }
};

// POST /api/collector/pickups/:id/accept
const acceptPickup = async (req, res, next) => {
  try {
    const collector = await Collector.findOne({ userId: req.user._id });
    if (!collector) {
      return res.status(403).json({ success: false, message: 'Collector profile not found' });
    }

    const booking = await Booking.findOne({
      bookingId: req.params.id,
      $or: [{ collectorId: collector._id }, { selectedJunkyardId: collector._id }],
    });

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Pickup not found or not assigned to you' });
    }

    if (!['BOOKED', 'ASSIGNED'].includes(booking.status)) {
      return res.status(400).json({ success: false, message: 'Pickup is not in BOOKED or ASSIGNED status' });
    }

    const fromStatus = booking.status;
    booking.collectorId = collector._id;
    booking.status = 'ACCEPTED';
    await booking.save();

    await PickupStatusHistory.create({
      bookingId: booking._id,
      fromStatus,
      toStatus: 'ACCEPTED',
      changedBy: req.user._id,
      role: 'collector',
      note: 'Collector accepted the pickup',
    });

    res.json({ success: true, booking });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/collector/pickups/:id/status
const updatePickupStatus = async (req, res, next) => {
  try {
    const { status, note } = req.body;

    const collector = await Collector.findOne({ userId: req.user._id });
    if (!collector) {
      return res.status(403).json({ success: false, message: 'Collector profile not found' });
    }

    const booking = await Booking.findOne({
      bookingId: req.params.id,
      collectorId: collector._id,
    });

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Pickup not found' });
    }

    const allowedNext = VALID_TRANSITIONS[booking.status];
    if (!allowedNext || !allowedNext.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot transition from ${booking.status} to ${status}`,
      });
    }

    const prevStatus = booking.status;
    booking.status = status;
    await booking.save();

    await PickupStatusHistory.create({
      bookingId: booking._id,
      fromStatus: prevStatus,
      toStatus: status,
      changedBy: req.user._id,
      role: 'collector',
      note: note || `Status updated to ${status}`,
    });

    res.json({ success: true, booking });
  } catch (err) {
    next(err);
  }
};

// POST /api/collector/pickups/:id/verify-weight
const verifyWeight = async (req, res, next) => {
  try {
    const {
      capturedWeightKg,
      tareWeightKg,
      netWeightKg,
      materialVerified,
      notes: verifyNotes,
    } = req.body;

    if (!capturedWeightKg || !netWeightKg) {
      return res.status(400).json({ success: false, message: 'capturedWeightKg and netWeightKg are required' });
    }

    const collector = await Collector.findOne({ userId: req.user._id });
    if (!collector) {
      return res.status(403).json({ success: false, message: 'Collector profile not found' });
    }

    const booking = await Booking.findOne({
      bookingId: req.params.id,
      collectorId: collector._id,
    });

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Pickup not found' });
    }

    if (booking.status !== 'WEIGHING') {
      return res.status(400).json({ success: false, message: 'Pickup must be in WEIGHING status' });
    }

    // Recalculate final amount based on actual weight using booking's snapshotted junkyard rate
    const { calculatePricing } = require('../services/pricingService');
    const finalPricing = calculatePricing(
      booking.categoryId,
      parseFloat(netWeightKg),
      booking.condition,
      booking.ratePerKg
    );

    booking.weighed = {
      capturedWeightKg: parseFloat(capturedWeightKg),
      tareWeightKg: parseFloat(tareWeightKg || 0),
      netWeightKg: parseFloat(netWeightKg),
      verifiedRatePerKg: booking.ratePerKg,
      materialVerified: materialVerified !== false,
      notes: verifyNotes || 'Weight verified by collector',
      finalPayableAmount: finalPricing.finalEstimatedPrice,
      verifiedAt: new Date(),
      verifiedByCollectorId: collector._id,
    };
    booking.status = 'PAYMENT_PENDING';
    await booking.save();

    await PickupStatusHistory.create({
      bookingId: booking._id,
      fromStatus: 'WEIGHING',
      toStatus: 'PAYMENT_PENDING',
      changedBy: req.user._id,
      role: 'collector',
      note: `Weight verified: ${netWeightKg} kg. Final: ₹${finalPricing.finalEstimatedPrice}`,
    });

    res.json({ success: true, booking, finalPayableAmount: finalPricing.finalEstimatedPrice });
  } catch (err) {
    next(err);
  }
};

// POST /api/collector/location
const updateLocation = async (req, res, next) => {
  try {
    const { latitude, longitude } = req.body;

    if (latitude === undefined || longitude === undefined) {
      return res.status(400).json({ success: false, message: 'latitude and longitude are required' });
    }

    const collector = await Collector.findOneAndUpdate(
      { userId: req.user._id },
      { currentLocation: { latitude, longitude, updatedAt: new Date() } },
      { new: true }
    );

    if (!collector) {
      return res.status(404).json({ success: false, message: 'Collector profile not found' });
    }

    res.json({ success: true, location: collector.currentLocation });
  } catch (err) {
    next(err);
  }
};

// ADMIN: Assign a collector to a booking
const assignCollector = async (req, res, next) => {
  try {
    const { bookingId, collectorId } = req.body;
    if (!bookingId || !collectorId) {
      return res.status(400).json({ success: false, message: 'bookingId and collectorId are required' });
    }

    const booking = await Booking.findOne({ bookingId });
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });

    const collector = await Collector.findById(collectorId);
    if (!collector) return res.status(404).json({ success: false, message: 'Collector not found' });

    const prevStatus = booking.status;
    booking.collectorId = collector._id;
    booking.status = 'ASSIGNED';
    await booking.save();

    await PickupStatusHistory.create({
      bookingId: booking._id,
      fromStatus: prevStatus,
      toStatus: 'ASSIGNED',
      changedBy: req.user._id,
      role: 'admin',
      note: `Assigned to collector ${collector.name}`,
    });

    res.json({ success: true, booking });
  } catch (err) {
    next(err);
  }
};

module.exports = { getMyPickups, acceptPickup, updatePickupStatus, verifyWeight, updateLocation, assignCollector };

