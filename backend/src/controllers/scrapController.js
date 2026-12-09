// src/controllers/scrapController.js
const ScrapCategory = require('../models/ScrapCategory');
const JunkyardRate = require('../models/JunkyardRate');
const { calculatePricing } = require('../services/pricingService');
const { classifyScrapImage, SUPPORTED_CATEGORIES } = require('../services/aiClassificationService');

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
// Uses selected junkyard's rate from MongoDB when junkyardId is provided.
const getEstimate = async (req, res, next) => {
  try {
    const { categoryId, weightKg, condition, junkyardId } = req.body;

    if (!categoryId || !weightKg) {
      return res.status(400).json({ success: false, message: 'categoryId and weightKg are required' });
    }

    const weight = parseFloat(weightKg);
    if (isNaN(weight) || weight <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid weightKg' });
    }

    const normalizedCat = String(categoryId).trim().toLowerCase();
    const category = await ScrapCategory.findOne({ categoryId: normalizedCat, isActive: true });
    const isSupportedAiCategory = SUPPORTED_CATEGORIES.some((c) => c.id === normalizedCat);

    if (!category && !isSupportedAiCategory) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    let rateOverride = category?.ratePerKg || null;
    if (junkyardId) {
      const junkyardRate = await JunkyardRate.findOne({
        junkyardId,
        categoryId: normalizedCat,
      });
      if (junkyardRate) {
        rateOverride = junkyardRate.pricePerKg;
      }
    }

    const pricing = calculatePricing(
      normalizedCat,
      weight,
      condition || 'Standard Mixed',
      rateOverride
    );
    res.json({ success: true, pricing });
  } catch (err) {
    next(err);
  }
};

// POST /api/scrap/classify
const classifyScrap = async (req, res, next) => {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ success: false, message: 'Scrap image file is required' });
    }

    const result = await classifyScrapImage(req.file.buffer, req.file.mimetype);
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
};

module.exports = { getCategories, getPrices, getEstimate, classifyScrap };
