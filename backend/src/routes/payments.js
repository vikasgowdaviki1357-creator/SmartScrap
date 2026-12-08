// src/routes/payments.js
const express = require('express');
const router = express.Router();
const {
  createPayment,
  verifyPayment,
  handleWebhook,
  getPayment,
} = require('../controllers/paymentController');
const { auth } = require('../middleware/auth');

// Public Webhook route (authenticated by X-Razorpay-Signature HMAC)
router.post('/webhook', handleWebhook);

// Authenticated payment routes
router.use(auth);
router.post('/create', createPayment);
router.post('/verify', verifyPayment);
router.get('/:id', getPayment);

module.exports = router;
