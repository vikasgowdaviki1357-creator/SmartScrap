// src/controllers/orderController.js
// Orders = completed view of bookings (alias)
const Booking = require('../models/Booking');

// GET /api/orders/my
const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Booking.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .populate('collectorId', 'name phone vehicleNumber vehicleType rating completedPickups')
      .populate('paymentId', 'status amount method paidAt internalTxnRef proofImage rejectionReason dispute');

    res.json({ success: true, orders });
  } catch (err) {
    next(err);
  }
};

// GET /api/orders/:id
const getOrderById = async (req, res, next) => {
  try {
    const order = await Booking.findOne({
      bookingId: req.params.id,
      userId: req.user._id,
    })
      .populate('collectorId', 'name phone vehicleNumber vehicleType rating completedPickups currentLocation')
      .populate('paymentId');

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    res.json({ success: true, order });
  } catch (err) {
    next(err);
  }
};

module.exports = { getMyOrders, getOrderById };

