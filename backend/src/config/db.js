// src/config/db.js
// MongoDB connection with auto-retry and exponential backoff
const mongoose = require('mongoose');

const connectDB = async (retries = 5, delay = 2000) => {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const conn = await mongoose.connect(process.env.MONGODB_URI, {
        serverSelectionTimeoutMS: 10000,
        maxPoolSize: 10,
      });
      console.log(`[DB] MongoDB connected: ${conn.connection.host}`);
      return conn;
    } catch (err) {
      console.error(`[DB] Connection attempt ${attempt}/${retries} failed:`, err.message);
      if (attempt === retries) {
        console.error('[DB] All connection attempts exhausted.');
        if (process.env.NODE_ENV === 'production') {
          process.exit(1);
        }
      } else {
        const backoff = delay * Math.pow(1.5, attempt - 1);
        console.log(`[DB] Retrying connection in ${backoff / 1000}s...`);
        await new Promise((resolve) => setTimeout(resolve, backoff));
      }
    }
  }
};

module.exports = connectDB;
