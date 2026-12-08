// src/routes/scrap.js
const express = require('express');
const router = express.Router();
const { getCategories, getPrices, getEstimate } = require('../controllers/scrapController');
const { auth } = require('../middleware/auth');

router.get('/categories', getCategories);         // public
router.get('/prices', getPrices);                 // public
router.post('/estimate', auth, getEstimate);      // authenticated

module.exports = router;

