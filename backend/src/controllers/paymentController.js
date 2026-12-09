// src/controllers/paymentController.js
const fs = require('fs');
const path = require('path');
const Payment = require('../models/Payment');
const Booking = require('../models/Booking');
const Collector = require('../models/Collector');
const PickupStatusHistory = require('../models/PickupStatusHistory');
const User = require('../models/User');

const removeFileQuietly = (filePath) => {
  if (!filePath) return;
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch (_) {}
};

const completeBookingAndCreditSeller = async (booking, payment, actorId, actorRole, note) => {
  if (!booking) return;
  const previousStatus = booking.status;
  booking.paymentId = payment._id;
  booking.status = 'COMPLETED';
  await booking.save();

  if (previousStatus !== 'COMPLETED') {
    const netWeight = booking.weighed?.netWeightKg || booking.estimatedWeightKg;
    await User.findByIdAndUpdate(booking.userId, {
      $inc: {
        totalRecycledKg: netWeight,
        totalEarningsRupees: payment.amount,
      },
    });
    const seller = await User.findById(booking.userId);
    if (seller) {
      seller.impactTreesSaved = Number((seller.totalRecycledKg * 0.03).toFixed(1));
      await seller.save();
    }
  }

  await PickupStatusHistory.create({
    bookingId: booking._id,
    fromStatus: previousStatus,
    toStatus: 'COMPLETED',
    changedBy: actorId,
    role: actorRole,
    note,
  });
};

const isAssignedCollector = async (userId, collectorId) => {
  if (!collectorId) return false;
  const collector = await Collector.findOne({ userId });
  return Boolean(collector && collector._id.toString() === collectorId.toString());
};

// POST /api/payments/ready
// Junkyard Owner (collector) or Admin marks a booking as ready for manual payment.
const markReadyForPayment = async (req, res, next) => {
  try {
    const { bookingId, method, upiId, bankAccountNumber, ifscCode } = req.body;

    if (!bookingId || !method) {
      return res.status(400).json({ success: false, message: 'bookingId and method are required' });
    }
    if (!['UPI', 'BANK_TRANSFER', 'CASH'].includes(method)) {
      return res.status(400).json({ success: false, message: 'Invalid payment method' });
    }

    const booking = await Booking.findOne({ bookingId });
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    if (req.user.role === 'collector') {
      const ownsAssignment = await isAssignedCollector(
        req.user._id,
        booking.collectorId || booking.selectedJunkyardId
      );
      if (!ownsAssignment) {
        return res.status(403).json({
          success: false,
          message: 'Only the assigned junkyard owner can mark this booking ready for payment',
        });
      }
    }

    if (!['WEIGHING', 'PAYMENT_PENDING'].includes(booking.status)) {
      return res.status(400).json({
        success: false,
        message: `Booking in status ${booking.status} cannot be marked ready for payment`,
      });
    }

    // Never trust payment amount from frontend; compute strictly on server
    const serverAmount = booking.weighed?.finalPayableAmount || booking.pricing.finalEstimatedPrice;

    let payment = await Payment.findOne({ bookingId: booking._id });
    if (payment) {
      if (payment.status === 'CONFIRMED') {
        return res.status(409).json({ success: false, message: 'Payment is already confirmed' });
      }
      payment.method = method;
      payment.amount = serverAmount;
      payment.upiId = method === 'UPI' ? (upiId || '').trim() : undefined;
      payment.bankAccountNumber = method === 'BANK_TRANSFER' ? (bankAccountNumber || '').trim() : undefined;
      payment.ifscCode = method === 'BANK_TRANSFER' ? (ifscCode || '').trim().toUpperCase() : undefined;
      payment.collectorId = booking.collectorId || booking.selectedJunkyardId || payment.collectorId;
      await payment.save();
    } else {
      const internalTxnRef = `MAN-${booking.bookingId}-${Date.now()}`;
      payment = new Payment({
        bookingId: booking._id,
        userId: booking.userId,
        collectorId: booking.collectorId || booking.selectedJunkyardId,
        amount: serverAmount,
        method,
        upiId: method === 'UPI' ? (upiId || '').trim() : undefined,
        bankAccountNumber: method === 'BANK_TRANSFER' ? (bankAccountNumber || '').trim() : undefined,
        ifscCode: method === 'BANK_TRANSFER' ? (ifscCode || '').trim().toUpperCase() : undefined,
        status: 'PENDING',
        internalTxnRef,
      });
      await payment.save();
    }

    const previousStatus = booking.status;
    booking.paymentId = payment._id;
    booking.status = 'PAYMENT_PENDING';
    await booking.save();

    if (previousStatus !== 'PAYMENT_PENDING') {
      await PickupStatusHistory.create({
        bookingId: booking._id,
        fromStatus: previousStatus,
        toStatus: 'PAYMENT_PENDING',
        changedBy: req.user._id,
        role: req.user.role,
        note: `Marked ready for manual ${method} payment of ₹${serverAmount}`,
      });
    }

    res.json({ success: true, payment, booking });
  } catch (err) {
    next(err);
  }
};

// POST /api/payments/:id/proof
// Junkyard Owner (collector) or Admin uploads payment screenshot as proof.
// NEVER marks payment as CONFIRMED automatically.
const uploadPaymentProof = async (req, res, next) => {
  const uploadedPath = req.file?.path;
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Payment screenshot file is required' });
    }

    const payment = await Payment.findById(req.params.id);
    if (!payment) {
      removeFileQuietly(uploadedPath);
      return res.status(404).json({ success: false, message: 'Payment not found' });
    }

    const booking = await Booking.findById(payment.bookingId);
    if (!booking) {
      removeFileQuietly(uploadedPath);
      return res.status(404).json({ success: false, message: 'Associated booking not found' });
    }

    if (req.user.role === 'collector') {
      const ownsAssignment = await isAssignedCollector(req.user._id, booking.collectorId || payment.collectorId);
      if (!ownsAssignment) {
        removeFileQuietly(uploadedPath);
        return res.status(403).json({
          success: false,
          message: 'Only the assigned junkyard owner can upload payment proof',
        });
      }
    }

    if (!['PENDING', 'REJECTED'].includes(payment.status)) {
      removeFileQuietly(uploadedPath);
      return res.status(400).json({
        success: false,
        message: `Cannot upload proof when payment status is ${payment.status}`,
      });
    }

    // Remove previous proof file if re-uploading after rejection
    if (payment.proofImage?.storagePath && payment.proofImage.storagePath !== uploadedPath) {
      removeFileQuietly(payment.proofImage.storagePath);
    }

    payment.proofImage = {
      filename: req.file.filename,
      mimeType: req.file.mimetype,
      sizeBytes: req.file.size,
      storagePath: req.file.path,
      uploadedAt: new Date(),
      uploadedBy: req.user._id,
    };
    payment.status = 'PROOF_UPLOADED';
    payment.paidAt = new Date();
    payment.rejectionReason = '';
    await payment.save();

    res.json({
      success: true,
      message: 'Payment proof uploaded. Awaiting seller confirmation.',
      payment,
    });
  } catch (err) {
    removeFileQuietly(uploadedPath);
    next(err);
  }
};

// GET /api/payments/:id/proof
// Streams the payment proof screenshot ONLY to the relevant Seller, assigned Collector, or Admin.
const getPaymentProofImage = async (req, res, next) => {
  try {
    const payment = await Payment.findById(req.params.id);
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment not found' });
    }

    const isSeller = payment.userId.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';
    const isCollector =
      req.user.role === 'collector' &&
      (await isAssignedCollector(req.user._id, payment.collectorId));

    if (!isSeller && !isAdmin && !isCollector) {
      return res.status(403).json({ success: false, message: 'Unauthorized to view payment screenshot' });
    }

    if (!payment.proofImage || !payment.proofImage.storagePath) {
      return res.status(404).json({ success: false, message: 'No payment proof uploaded' });
    }

    const resolvedPath = path.resolve(payment.proofImage.storagePath);
    if (!fs.existsSync(resolvedPath)) {
      return res.status(404).json({ success: false, message: 'Proof image file not found' });
    }

    res.setHeader('Content-Type', payment.proofImage.mimeType || 'image/jpeg');
    res.setHeader('Cache-Control', 'private, max-age=300');
    return res.sendFile(resolvedPath);
  } catch (err) {
    next(err);
  }
};

// POST /api/payments/:id/confirm
// Seller explicitly confirms payment was received.
const confirmPayment = async (req, res, next) => {
  try {
    const payment = await Payment.findById(req.params.id);
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment not found' });
    }

    if (payment.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only the seller can confirm this payment' });
    }

    const canConfirm =
      payment.status === 'PROOF_UPLOADED' ||
      (payment.status === 'PENDING' && payment.method === 'CASH');

    if (!canConfirm) {
      return res.status(400).json({
        success: false,
        message: `Payment in status ${payment.status} cannot be confirmed`,
      });
    }

    payment.status = 'CONFIRMED';
    payment.verifiedAt = new Date();
    payment.sellerConfirmedAt = new Date();
    if (!payment.paidAt) payment.paidAt = new Date();
    await payment.save();

    const booking = await Booking.findById(payment.bookingId);
    await completeBookingAndCreditSeller(
      booking,
      payment,
      req.user._id,
      'customer',
      `Seller confirmed receipt of ₹${payment.amount} (${payment.method})`
    );

    res.json({ success: true, message: 'Payment confirmed', payment, booking });
  } catch (err) {
    next(err);
  }
};

// POST /api/payments/:id/reject
// Seller rejects incorrect or invalid payment proof.
const rejectPayment = async (req, res, next) => {
  try {
    const { reason } = req.body;
    if (!reason || typeof reason !== 'string' || !reason.trim()) {
      return res.status(400).json({ success: false, message: 'Rejection reason is required' });
    }

    const payment = await Payment.findById(req.params.id);
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment not found' });
    }

    if (payment.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only the seller can reject this payment' });
    }

    if (payment.status !== 'PROOF_UPLOADED') {
      return res.status(400).json({
        success: false,
        message: 'Only payments with uploaded proof can be rejected',
      });
    }

    payment.status = 'REJECTED';
    payment.rejectionReason = reason.trim();
    payment.sellerRejectedAt = new Date();
    await payment.save();

    res.json({ success: true, message: 'Payment proof rejected', payment });
  } catch (err) {
    next(err);
  }
};

// POST /api/payments/:id/dispute
// Seller raises a dispute if payment is not received.
const raiseDispute = async (req, res, next) => {
  try {
    const { reason } = req.body;
    if (!reason || typeof reason !== 'string' || !reason.trim()) {
      return res.status(400).json({ success: false, message: 'Dispute reason is required' });
    }

    const payment = await Payment.findById(req.params.id);
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment not found' });
    }

    if (payment.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only the seller can raise a dispute' });
    }

    if (!['PENDING', 'PROOF_UPLOADED', 'REJECTED'].includes(payment.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot raise a dispute when payment status is ${payment.status}`,
      });
    }

    const cleanReason = reason.trim();
    payment.status = 'DISPUTED';
    payment.dispute = {
      isDisputed: true,
      reason: cleanReason,
      raisedBy: req.user._id,
      raisedAt: new Date(),
      status: 'OPEN',
      resolutionNote: '',
      resolvedBy: null,
      resolvedAt: null,
    };
    payment.disputeHistory.push({
      action: 'DISPUTE_RAISED',
      decision: 'OPEN',
      note: cleanReason,
      decidedBy: req.user._id,
      decidedAt: new Date(),
    });
    await payment.save();

    res.json({ success: true, message: 'Dispute raised for admin review', payment });
  } catch (err) {
    next(err);
  }
};

// GET /api/payments/disputes
// Admin views disputed payments.
const getDisputedPayments = async (req, res, next) => {
  try {
    const disputes = await Payment.find({
      $or: [{ status: 'DISPUTED' }, { 'dispute.isDisputed': true }],
    })
      .sort({ updatedAt: -1 })
      .populate('bookingId', 'bookingId status categoryName estimatedWeightKg weighed')
      .populate('userId', 'name email')
      .populate('collectorId', 'name phone vehicleNumber');

    res.json({ success: true, disputes });
  } catch (err) {
    next(err);
  }
};

// POST /api/payments/:id/resolve
// Admin resolves a disputed payment.
const resolveDispute = async (req, res, next) => {
  try {
    const { decision, note } = req.body;
    if (!['CONFIRMED', 'REJECTED'].includes(decision)) {
      return res.status(400).json({
        success: false,
        message: 'Decision must be CONFIRMED or REJECTED',
      });
    }
    if (!note || typeof note !== 'string' || !note.trim()) {
      return res.status(400).json({ success: false, message: 'Resolution note is required' });
    }

    const payment = await Payment.findById(req.params.id);
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment not found' });
    }

    if (payment.status !== 'DISPUTED') {
      return res.status(400).json({ success: false, message: 'Payment is not currently disputed' });
    }

    const cleanNote = note.trim();
    payment.status = decision;
    payment.dispute.status = decision === 'CONFIRMED' ? 'RESOLVED_CONFIRMED' : 'RESOLVED_REJECTED';
    payment.dispute.resolutionNote = cleanNote;
    payment.dispute.resolvedBy = req.user._id;
    payment.dispute.resolvedAt = new Date();
    payment.disputeHistory.push({
      action: 'ADMIN_RESOLVED',
      decision,
      note: cleanNote,
      decidedBy: req.user._id,
      decidedAt: new Date(),
    });

    if (decision === 'CONFIRMED') {
      payment.verifiedAt = new Date();
      if (!payment.paidAt) payment.paidAt = new Date();
    } else {
      payment.rejectionReason = cleanNote;
    }

    await payment.save();

    if (decision === 'CONFIRMED') {
      const booking = await Booking.findById(payment.bookingId);
      await completeBookingAndCreditSeller(
        booking,
        payment,
        req.user._id,
        'admin',
        `Admin resolved dispute in favor of payment confirmation: ${cleanNote}`
      );
    }

    res.json({ success: true, message: `Dispute resolved as ${decision}`, payment });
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

    const isSeller = payment.userId.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';
    const isCollector =
      req.user.role === 'collector' &&
      (await isAssignedCollector(req.user._id, payment.collectorId));

    if (!isSeller && !isAdmin && !isCollector) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    res.json({ success: true, payment });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  markReadyForPayment,
  uploadPaymentProof,
  getPaymentProofImage,
  confirmPayment,
  rejectPayment,
  raiseDispute,
  getDisputedPayments,
  resolveDispute,
  getPayment,
};
