// src/controllers/authController.js
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { verifyFirebaseIdToken } = require('../config/firebaseAdmin');

const signToken = (userId) =>
  jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

// POST /api/auth/firebase-login
// Verifies a Firebase ID token (for a verified Gmail/email user) and issues an application JWT.
const firebaseLogin = async (req, res, next) => {
  try {
    const { idToken, name } = req.body;

    if (!idToken || typeof idToken !== 'string' || !idToken.trim()) {
      return res.status(400).json({ success: false, message: 'Firebase ID token is required' });
    }

    let decodedToken;
    try {
      decodedToken = await verifyFirebaseIdToken(idToken.trim());
    } catch (err) {
  console.error('[Firebase Token Verification Error]', err.stack || err);

  return res.status(401).json({
    success: false,
    message: 'Firebase token verification failed',
    code: err.code || 'UNKNOWN_ERROR',
  });
}

    if (!decodedToken || !decodedToken.uid || !decodedToken.email) {
      return res.status(401).json({
        success: false,
        message: 'Firebase token does not contain a valid email identity',
      });
    }

    if (!decodedToken.email_verified) {
      return res.status(403).json({
        success: false,
        code: 'EMAIL_NOT_VERIFIED',
        message: 'Email is not verified. Please verify your Gmail address before logging in.',
      });
    }

    const normalizedEmail = decodedToken.email.trim().toLowerCase();
    const resolvedName =
      (typeof name === 'string' && name.trim()) ||
      (typeof decodedToken.name === 'string' && decodedToken.name.trim()) ||
      normalizedEmail.split('@')[0];

    let user = await User.findOne({
      $or: [{ firebaseUid: decodedToken.uid }, { email: normalizedEmail }],
    });

    if (!user) {
      user = new User({
        firebaseUid: decodedToken.uid,
        name: resolvedName,
        email: normalizedEmail,
        emailVerified: true,
      });
      await user.save();
    } else {
      if (!user.isActive) {
        return res.status(403).json({ success: false, message: 'Account is deactivated' });
      }
      let dirty = false;
      if (user.firebaseUid !== decodedToken.uid) {
        user.firebaseUid = decodedToken.uid;
        dirty = true;
      }
      if (!user.emailVerified) {
        user.emailVerified = true;
        dirty = true;
      }
      if (typeof name === 'string' && name.trim() && !user.name) {
        user.name = name.trim();
        dirty = true;
      }
      if (dirty) {
        await user.save();
      }
    }

    const token = signToken(user._id);
    res.json({
      success: true,
      message: 'Authentication successful',
      token,
      user: user.toJSON(),
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/auth/me
const getMe = async (req, res) => {
  res.json({ success: true, user: req.user });
};

// POST /api/auth/logout  (stateless JWT — client drops token)
const logout = async (req, res) => {
  res.json({ success: true, message: 'Logged out successfully' });
};

module.exports = { firebaseLogin, getMe, logout };
