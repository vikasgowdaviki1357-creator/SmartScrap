// src/routes/scrap.js
const express = require('express');
const multer = require('multer');
const router = express.Router();
const { getCategories, getPrices, getEstimate, classifyScrap } = require('../controllers/scrapController');
const { auth } = require('../middleware/auth');

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const scrapUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_IMAGE_TYPES.has(file.mimetype)) {
      const err = new Error('Invalid image type. Only JPEG, PNG, and WEBP are allowed.');
      err.statusCode = 400;
      return cb(err, false);
    }
    cb(null, true);
  },
});

const handleScrapImageUpload = (req, res, next) => {
  scrapUpload.single('image')(req, res, (err) => {
    if (!err) return next();
    return res.status(err.statusCode || 400).json({
      success: false,
      message: err.message || 'Invalid image upload',
    });
  });
};

router.get('/categories', getCategories);         // public
router.get('/prices', getPrices);                 // public
router.post('/estimate', auth, getEstimate);      // authenticated
router.post('/classify', auth, handleScrapImageUpload, classifyScrap); // authenticated

module.exports = router;
