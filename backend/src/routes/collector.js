// src/routes/collector.js
const express = require('express');
const router = express.Router();
const {
  getMyPickups,
  acceptPickup,
  updatePickupStatus,
  verifyWeight,
  updateLocation,
  assignCollector,
} = require('../controllers/collectorController');
const { auth, requireRole } = require('../middleware/auth');

router.use(auth);

// Collector-only routes
router.get('/pickups', requireRole('collector', 'admin'), getMyPickups);
router.post('/pickups/:id/accept', requireRole('collector', 'admin'), acceptPickup);
router.patch('/pickups/:id/status', requireRole('collector', 'admin'), updatePickupStatus);
router.post('/pickups/:id/verify-weight', requireRole('collector', 'admin'), verifyWeight);
router.post('/location', requireRole('collector', 'admin'), updateLocation);

// Admin only
router.post('/assign', requireRole('admin'), assignCollector);

module.exports = router;

