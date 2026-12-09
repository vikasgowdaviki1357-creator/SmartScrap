// src/index.js — Smart Scrap Backend Entry Point
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const { validate: validateEnv } = require('./config/env');
validateEnv();

const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const mongoose = require('mongoose');

const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');
const { apiLimiter } = require('./middleware/rateLimiter');

// Route modules
const authRoutes = require('./routes/auth');
const scrapRoutes = require('./routes/scrap');
const bookingRoutes = require('./routes/bookings');
const collectorRoutes = require('./routes/collector');
const paymentRoutes = require('./routes/payments');
const orderRoutes = require('./routes/orders');
const profileRoutes = require('./routes/profile');
const junkyardRoutes = require('./routes/junkyards');

const app = express();

// Trust first proxy (required for accurate rate-limiting behind Render/Railway/Nginx)
app.set('trust proxy', 1);

// Security Headers Middleware
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});

// CORS Configuration
const allowedOrigins = (process.env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
app.use(cors({
  origin: (origin, cb) => {
    if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
      return cb(null, true);
    }
    cb(new Error(`CORS: origin ${origin} not allowed`));
  },
  credentials: true,
}));

// Body parsing with size bounds
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// Request logging
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('combined'));
}

// Global rate limiting
app.use('/api', apiLimiter);

// Enhanced Health Check Endpoint
app.get('/health', (req, res) => {
  const dbState = mongoose.connection.readyState;
  const dbStatusMap = { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' };
  const isHealthy = dbState === 1 || process.env.NODE_ENV === 'test';

  res.status(isHealthy ? 200 : 503).json({
    status: isHealthy ? 'ok' : 'degraded',
    service: 'SmartScrap API',
    database: dbStatusMap[dbState] || 'unknown',
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/scrap', scrapRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/collector', collectorRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/junkyards', junkyardRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.method} ${req.path} not found` });
});

// Global error handler
app.use(errorHandler);

let server;

// Connect to MongoDB & Start Server
if (process.env.NODE_ENV !== 'test') {
  connectDB().then(() => {
    const PORT = process.env.PORT || 5000;
    server = app.listen(PORT, '0.0.0.0', () => {
      console.log(`[Server] Smart Scrap API listening on port ${PORT} (${process.env.NODE_ENV || 'development'})`);
    });
  });

  // Graceful Shutdown
  const gracefulShutdown = async (signal) => {
    console.log(`\n[Server] Received ${signal}. Initiating graceful shutdown...`);
    if (server) {
      server.close(() => {
        console.log('[Server] HTTP server closed.');
      });
    }
    try {
      await mongoose.connection.close(false);
      console.log('[DB] MongoDB connection closed.');
    } catch (err) {
      console.error('[DB] Error during disconnection:', err);
    }
    process.exit(0);
  };

  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
}

module.exports = app;
