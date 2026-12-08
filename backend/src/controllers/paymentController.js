// src/controllers/paymentController.js
const Payment = require('../models/Payment');
const Booking = require('../models/Booking');
const PickupStatusHistory = require('../models/PickupStatusHistory');
const User = require('../models/User');
const crypto = require('crypto');

// POST /api/payments/create
const createPayment = async (req, res, next) => {
  try {
    const { bookingId, method, upiId, bankAccountNumber, ifscCode } = req.body;

    if (!bookingId || !method) {
      return res.status(400).json({ success: false, message: 'bookingId and method are required' });
    }

    if (!['UPI', 'BANK_TRANSFER', 'CASH'].includes(method)) {
      return res.status(400).json({ success: false, message: 'Invalid payment method' });
    }

    // Find booking (customer must own it or collector/admin assigned)
    const bookingQuery = req.user.role === 'collector' || req.user.role === 'admin'
      ? { bookingId }
      : { bookingId, userId: req.user._id };

    const booking = await Booking.findOne(bookingQuery);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    if (booking.status !== 'PAYMENT_PENDING') {
      return res.status(400).json({ success: false, message: 'Booking is not ready for payment' });
    }

    // Prevent duplicate payment
    const existing = await Payment.findOne({
      bookingId: booking._id,
      status: { $in: ['COMPLETED', 'INITIATED'] },
    });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Payment already processed or initiated for this booking' });
    }

    const amount = booking.weighed?.finalPayableAmount || booking.pricing.finalEstimatedPrice;

    // === Razorpay integration ===
    if ((method === 'UPI' || method === 'BANK_TRANSFER') && process.env.RAZORPAY_KEY_ID) {
      try {
        const Razorpay = require('razorpay');
        const razorpay = new Razorpay({
          key_id: process.env.RAZORPAY_KEY_ID,
          key_secret: process.env.RAZORPAY_KEY_SECRET,
        });

        const razorpayOrder = await razorpay.orders.create({
          amount: amount * 100, // in paise
          currency: 'INR',
          receipt: booking.bookingId,
          notes: { bookingId: booking.bookingId, userId: booking.userId.toString() },
        });

        const payment = new Payment({
          bookingId: booking._id,
          userId: booking.userId,
          amount,
          method,
          upiId: method === 'UPI' ? upiId : undefined,
          bankAccountNumber: method === 'BANK_TRANSFER' ? bankAccountNumber : undefined,
          ifscCode: method === 'BANK_TRANSFER' ? ifscCode : undefined,
          status: 'INITIATED',
          razorpayOrderId: razorpayOrder.id,
        });
        await payment.save();

        return res.json({
          success: true,
          payment,
          razorpayOrderId: razorpayOrder.id,
          razorpayKeyId: process.env.RAZORPAY_KEY_ID,
          amount,
          currency: 'INR',
        });
      } catch (razorpayErr) {
        console.error('[Razorpay] Order creation failed:', razorpayErr.message);
      }
    }

    // === CASH payment ===
    if (method === 'CASH') {
      const internalTxnRef = `CASH-${booking.bookingId}-${Date.now()}`;
      const isCollectorOrAdmin = req.user.role === 'collector' || req.user.role === 'admin';

      const payment = new Payment({
        bookingId: booking._id,
        userId: booking.userId,
        amount,
        method: 'CASH',
        status: 'COMPLETED', // verified by doorstep cash settlement
        internalTxnRef,
        paidAt: new Date(),
        verifiedAt: new Date(),
      });
      await payment.save();

      booking.paymentId = payment._id;
      booking.status = 'COMPLETED';
      await booking.save();

      // Recalculate and update user statistics
      const netWeight = booking.weighed?.netWeightKg || booking.estimatedWeightKg;
      await User.findByIdAndUpdate(booking.userId, {
        $inc: {
          totalRecycledKg: netWeight,
          totalEarningsRupees: amount,
        },
      });
      const customer = await User.findById(booking.userId);
      if (customer) {
        customer.impactTreesSaved = Number((customer.totalRecycledKg * 0.03).toFixed(1));
        await customer.save();
      }

      await PickupStatusHistory.create({
        bookingId: booking._id,
        fromStatus: 'PAYMENT_PENDING',
        toStatus: 'COMPLETED',
        changedBy: req.user._id,
        role: isCollectorOrAdmin ? 'collector' : 'customer',
        note: `Cash payout settlement of ₹${amount} completed. Ref: ${internalTxnRef}`,
      });

      return res.json({ success: true, payment, booking });
    }

    // Online payment requested but gateway credentials are not configured
    return res.status(503).json({
      success: false,
      pendingIntegration: true,
      message: 'Payment gateway (Razorpay) credentials are not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env to enable online payouts.',
      amount,
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/payments/verify — verifies Razorpay signature server-side
const verifyPayment = async (req, res, next) => {
  try {
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature, bookingId } = req.body;

    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature || !bookingId) {
      return res.status(400).json({ success: false, message: 'Missing Razorpay verification fields' });
    }

    // Verify HMAC SHA-256 signature
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || '')
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');

    if (expectedSignature !== razorpaySignature) {
      return res.status(400).json({ success: false, message: 'Payment signature verification failed' });
    }

    const payment = await Payment.findOne({ razorpayOrderId });
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment record not found' });
    }

    payment.razorpayPaymentId = razorpayPaymentId;
    payment.razorpaySignature = razorpaySignature;
    payment.status = 'COMPLETED';
    payment.verifiedAt = new Date();
    payment.paidAt = new Date();
    await payment.save();

    const booking = await Booking.findById(payment.bookingId);
    if (booking) {
      booking.paymentId = payment._id;
      booking.status = 'COMPLETED';
      await booking.save();

      const netWeight = booking.weighed?.netWeightKg || booking.estimatedWeightKg;
      const user = await User.findById(payment.userId);
      if (user) {
        user.totalRecycledKg = Number((user.totalRecycledKg + netWeight).toFixed(1));
        user.totalEarningsRupees += payment.amount;
        user.impactTreesSaved = Number((user.totalRecycledKg * 0.03).toFixed(1));
        await user.save();
      }

      await PickupStatusHistory.create({
        bookingId: booking._id,
        fromStatus: 'PAYMENT_PENDING',
        toStatus: 'COMPLETED',
        changedBy: payment.userId,
        role: 'system',
        note: `Online payment verified. Razorpay Payment ID: ${razorpayPaymentId}`,
      });
    }

    res.json({ success: true, payment });
  } catch (err) {
    next(err);
  }
};

// POST /api/payments/webhook — asynchronous webhook validation
const handleWebhook = async (req, res, next) => {
  try {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET || process.env.RAZORPAY_KEY_SECRET;
    const signature = req.headers['x-razorpay-signature'];

    if (!secret || !signature) {
      return res.status(400).json({ success: false, message: 'Webhook signature missing or unconfigured' });
    }

    const shasum = crypto.createHmac('sha256', secret);
    shasum.update(JSON.stringify(req.body));
    const digest = shasum.digest('hex');

    if (digest !== signature) {
      return res.status(400).json({ success: false, message: 'Invalid webhook signature' });
    }

    const event = req.body.event;
    if (event === 'payment.captured' || event === 'order.paid') {
      const orderId = req.body.payload?.payment?.entity?.order_id || req.body.payload?.order?.entity?.id;
      if (orderId) {
        const payment = await Payment.findOne({ razorpayOrderId: orderId });
        if (payment && payment.status !== 'COMPLETED') {
          payment.status = 'COMPLETED';
          payment.paidAt = new Date();
          payment.verifiedAt = new Date();
          await payment.save();

          await Booking.findByIdAndUpdate(payment.bookingId, {
            status: 'COMPLETED',
            paymentId: payment._id,
          });
        }
      }
    }

    res.json({ status: 'ok' });
  } catch (err) {
    next(err);
  }
};

// GET /api/payments/:id
const getPayment = async (req, res, next) => {
  try {
    const payment = await Payment.findById(req.params.id).populate('bookingId', 'bookingId status');
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment not found' });
    }

    // Role check: customer must own it, collectors/admins can view assigned
    if (req.user.role === 'customer' && payment.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    res.json({ success: true, payment });
  } catch (err) {
    next(err);
  }
};

module.exports = { createPayment, verifyPayment, handleWebhook, getPayment };
