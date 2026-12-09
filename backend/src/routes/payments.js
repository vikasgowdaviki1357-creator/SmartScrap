// src/routes/payments.js
const express = require('express');
const router = express.Router();
const {
  markReadyForPayment,
  uploadPaymentProof,
  getPaymentProofImage,
  confirmPayment,
  rejectPayment,
  raiseDispute,
  getDisputedPayments,
  resolveDispute,
  getPayment,
} = require('../controllers/paymentController');
const { auth, requireRole } = require('../middleware/auth');
const { uploadProofMiddleware } = require('../middleware/uploadProof');

// All payment routes require JWT authentication
router.use(auth);

// Admin dispute management
router.get('/disputes', requireRole('admin'), getDisputedPayments);

// Junkyard Owner (collector) or Admin marks booking ready for payment & uploads proof
router.post('/ready', requireRole('collector', 'admin'), markReadyForPayment);
router.post('/:id/proof', requireRole('collector', 'admin'), uploadProofMiddleware, uploadPaymentProof);

// Authorized proof screenshot retrieval (relevant Seller, assigned Collector, or Admin)
router.get('/:id/proof', getPaymentProofImage);

// Seller (customer) explicit confirmation, rejection, and dispute actions
router.post('/:id/confirm', requireRole('customer'), confirmPayment);
router.post('/:id/reject', requireRole('customer'), rejectPayment);
router.post('/:id/dispute', requireRole('customer'), raiseDispute);

// Admin dispute resolution
router.post('/:id/resolve', requireRole('admin'), resolveDispute);

// Authorized payment details
router.get('/:id', getPayment);

module.exports = router;
