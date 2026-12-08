// src/routes/profile.js
const express = require('express');
const router = express.Router();
const { getProfile, updateProfile, addAddress } = require('../controllers/profileController');
const { auth } = require('../middleware/auth');

router.use(auth);

router.get('/', getProfile);
router.patch('/', updateProfile);
router.post('/address', addAddress);

module.exports = router;

