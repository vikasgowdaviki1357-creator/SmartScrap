// src/routes/auth.js
const express = require('express');
const router = express.Router();
const { firebaseLogin, getMe, logout } = require('../controllers/authController');
const { auth } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiter');

router.post('/firebase-login', authLimiter, firebaseLogin);
router.get('/me', auth, getMe);
router.post('/logout', auth, logout);

module.exports = router;
