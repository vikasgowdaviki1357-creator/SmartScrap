// src/config/env.js
// Validates required environment variables on startup
const required = ['MONGODB_URI', 'JWT_SECRET'];

const validate = () => {
  if (process.env.NODE_ENV === 'test') {
    process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_super_secret_jwt_key_smart_scrap_12345';
    return;
  }
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    console.error('[ENV] Missing required environment variables:', missing.join(', '));
    process.exit(1);
  }
};

module.exports = { validate };

