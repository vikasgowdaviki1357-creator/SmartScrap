// src/routes/junkyards.js
const express = require('express');
const router = express.Router();
const {
  getNearbyJunkyards,
  getMyRates,
  upsertMyRate,
  updateMyJunkyardProfile,
} = require('../controllers/junkyardController');
const { auth, requireRole } = require('../middleware/auth');

router.use(auth);

// Seller discovery & rate comparison
router.get('/nearby', getNearbyJunkyards);

// Junkyard Owner (collector / admin) rate & profile management
router.get('/my-rates', requireRole('collector', 'admin'), getMyRates);
router.put('/my-rates', requireRole('collector', 'admin'), upsertMyRate);
router.patch('/my-profile', requireRole('collector', 'admin'), updateMyJunkyardProfile);

module.exports = router;
