// src/controllers/scrapController.js
const ScrapCategory = require('../models/ScrapCategory');
const { calculatePricing } = require('../services/pricingService');

// GET /api/scrap/categories
const getCategories = async (req, res, next) => {
  try {
    const categories = await ScrapCategory.find({ isActive: true }).sort({ categoryId: 1 });
    res.json({ success: true, categories });
  } catch (err) {
    next(err);
  }
};

// GET /api/scrap/prices
const getPrices = async (req, res, next) => {
  try {
    const categories = await ScrapCategory.find({ isActive: true }).select('categoryId name ratePerKg unit');
    const prices = {};
    categories.forEach((c) => {
      prices[c.categoryId] = { name: c.name, ratePerKg: c.ratePerKg, unit: c.unit };
    });
    res.json({ success: true, prices });
  } catch (err) {
    next(err);
  }
};

// POST /api/scrap/estimate
const getEstimate = async (req, res, next) => {
  try {
    const { categoryId, weightKg, condition } = req.body;

    if (!categoryId || !weightKg) {
      return res.status(400).json({ success: false, message: 'categoryId and weightKg are required' });
    }

    const weight = parseFloat(weightKg);
    if (isNaN(weight) || weight <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid weightKg' });
    }

    // Verify category exists in DB
    const category = await ScrapCategory.findOne({ categoryId, isActive: true });
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    const pricing = calculatePricing(categoryId, weight, condition || 'Standard Mixed');
    res.json({ success: true, pricing });
  } catch (err) {
    next(err);
  }
};

module.exports = { getCategories, getPrices, getEstimate };

