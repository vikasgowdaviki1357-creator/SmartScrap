// src/controllers/junkyardController.js
const Collector = require('../models/Collector');
const JunkyardRate = require('../models/JunkyardRate');
const { SUPPORTED_CATEGORIES } = require('../services/aiClassificationService');

const ALLOWED_CATEGORY_MAP = new Map([
  ['paper', 'Paper'],
  ['plastic', 'Plastic'],
  ['metal', 'Metal'],
  ['iron', 'Iron'],
  ['steel', 'Steel'],
  ['aluminium', 'Aluminium'],
  ['copper', 'Copper'],
  ['cardboard', 'Cardboard'],
  ['ewaste', 'E-waste'],
  ['glass', 'Glass'],
  ['other', 'Other'],
  ...SUPPORTED_CATEGORIES.map((c) => [c.id, c.label]),
]);

// Haversine formula returning distance in kilometers
const haversineDistanceKm = (lat1, lon1, lat2, lon2) => {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
};

const isValidCoords = (lat, lng) =>
  typeof lat === 'number' &&
  typeof lng === 'number' &&
  !isNaN(lat) &&
  !isNaN(lng) &&
  lat >= -90 &&
  lat <= 90 &&
  lng >= -180 &&
  lng <= 180;

// GET /api/junkyards/nearby?lat=...&lng=...&categoryId=...&radiusKm=...
const getNearbyJunkyards = async (req, res, next) => {
  try {
    const { lat, lng, categoryId, radiusKm } = req.query;

    let userLat = null;
    let userLng = null;
    if (lat !== undefined && lng !== undefined && lat !== '' && lng !== '') {
      userLat = parseFloat(lat);
      userLng = parseFloat(lng);
      if (!isValidCoords(userLat, userLng)) {
        return res.status(400).json({ success: false, message: 'Invalid latitude or longitude' });
      }
    }

    const maxRadius = radiusKm ? Math.max(1, parseFloat(radiusKm) || 50) : null;
    const normalizedCat = categoryId ? String(categoryId).trim().toLowerCase() : null;

    // Fetch available junkyards (public-safe fields only; never expose private user info)
    const junkyards = await Collector.find({ isAvailable: true }).select(
      'name junkyardName address location rating completedPickups'
    );

    const junkyardIds = junkyards.map((j) => j._id);
    const allRates = await JunkyardRate.find({ junkyardId: { $in: junkyardIds } }).sort({
      categoryName: 1,
    });

    const ratesByJunkyard = new Map();
    allRates.forEach((rate) => {
      const key = rate.junkyardId.toString();
      if (!ratesByJunkyard.has(key)) ratesByJunkyard.set(key, []);
      ratesByJunkyard.get(key).push({
        categoryId: rate.categoryId,
        categoryName: rate.categoryName,
        pricePerKg: rate.pricePerKg,
        lastUpdated: rate.lastUpdated,
      });
    });

    let results = junkyards
      .map((j) => {
        const jLoc = j.location;
        const hasRegisteredLocation = isValidCoords(jLoc?.latitude, jLoc?.longitude);
        const distanceKm =
          userLat !== null && userLng !== null && hasRegisteredLocation
            ? haversineDistanceKm(userLat, userLng, jLoc.latitude, jLoc.longitude)
            : null;

        const categories = ratesByJunkyard.get(j._id.toString()) || [];
        const selectedRate = normalizedCat
          ? categories.find((c) => c.categoryId === normalizedCat)?.pricePerKg || null
          : null;

        return {
          id: j._id,
          name: j.junkyardName || j.name,
          address: j.address || 'Registered SmartScrap Partner',
          distanceKm,
          rating: j.rating,
          completedPickups: j.completedPickups,
          categories,
          selectedCategoryRate: selectedRate,
          isBestRate: false,
        };
      })
      .filter((item) => {
        if (maxRadius !== null && item.distanceKm !== null) {
          return item.distanceKm <= maxRadius;
        }
        return true;
      });

    // Highlight best available rate for the selected category (or highest overall rate)
    let bestRateValue = 0;
    results.forEach((item) => {
      const candidate =
        normalizedCat && item.selectedCategoryRate !== null
          ? item.selectedCategoryRate
          : Math.max(0, ...item.categories.map((c) => c.pricePerKg));
      if (candidate > bestRateValue) {
        bestRateValue = candidate;
      }
    });

    if (bestRateValue > 0) {
      results = results.map((item) => {
        const candidate =
          normalizedCat && item.selectedCategoryRate !== null
            ? item.selectedCategoryRate
            : Math.max(0, ...item.categories.map((c) => c.pricePerKg));
        return {
          ...item,
          isBestRate: candidate === bestRateValue,
        };
      });
    }

    // Sort by best rate (if categoryId specified) then nearest distance
    results.sort((a, b) => {
      if (normalizedCat) {
        const rateDiff = (b.selectedCategoryRate || 0) - (a.selectedCategoryRate || 0);
        if (rateDiff !== 0) return rateDiff;
      }
      if (a.distanceKm !== null && b.distanceKm !== null) {
        return a.distanceKm - b.distanceKm;
      }
      return 0;
    });

    res.json({
      success: true,
      bestRate: bestRateValue > 0 ? bestRateValue : null,
      junkyards: results,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/junkyards/my-rates (Collector / Admin)
const getMyRates = async (req, res, next) => {
  try {
    const collector = await Collector.findOne({ userId: req.user._id });
    if (!collector) {
      return res.status(404).json({ success: false, message: 'Junkyard profile not found' });
    }

    const rates = await JunkyardRate.find({ junkyardId: collector._id }).sort({ categoryName: 1 });
    res.json({
      success: true,
      junkyard: {
        id: collector._id,
        name: collector.junkyardName || collector.name,
        address: collector.address || '',
        location: collector.location || null,
      },
      rates,
    });
  } catch (err) {
    next(err);
  }
};

// PUT /api/junkyards/my-rates (Collector / Admin — manages only their own rates)
const upsertMyRate = async (req, res, next) => {
  try {
    const { categoryId, pricePerKg } = req.body;
    const normalizedCat = String(categoryId || '').trim().toLowerCase();

    if (!normalizedCat || !ALLOWED_CATEGORY_MAP.has(normalizedCat)) {
      return res.status(400).json({ success: false, message: 'Invalid scrap categoryId' });
    }

    const parsedPrice = Number(pricePerKg);
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0 || parsedPrice > 10000) {
      return res.status(400).json({
        success: false,
        message: 'pricePerKg must be a valid positive number (0.5 - 10000)',
      });
    }

    const collector = await Collector.findOne({ userId: req.user._id });
    if (!collector) {
      return res.status(404).json({ success: false, message: 'Junkyard profile not found' });
    }

    const categoryName = ALLOWED_CATEGORY_MAP.get(normalizedCat);
    const rate = await JunkyardRate.findOneAndUpdate(
      { junkyardId: collector._id, categoryId: normalizedCat },
      {
        junkyardId: collector._id,
        ownerUserId: req.user._id,
        categoryId: normalizedCat,
        categoryName,
        pricePerKg: Number(parsedPrice.toFixed(2)),
        lastUpdated: new Date(),
      },
      { upsert: true, new: true, runValidators: true }
    );

    res.json({ success: true, rate });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/junkyards/my-profile (Collector / Admin)
const updateMyJunkyardProfile = async (req, res, next) => {
  try {
    const { junkyardName, address, latitude, longitude } = req.body;
    const collector = await Collector.findOne({ userId: req.user._id });
    if (!collector) {
      return res.status(404).json({ success: false, message: 'Junkyard profile not found' });
    }

    if (typeof junkyardName === 'string' && junkyardName.trim()) {
      collector.junkyardName = junkyardName.trim();
    }
    if (typeof address === 'string') {
      collector.address = address.trim();
    }
    if (latitude !== undefined && longitude !== undefined) {
      const lat = Number(latitude);
      const lng = Number(longitude);
      if (!isValidCoords(lat, lng)) {
        return res.status(400).json({ success: false, message: 'Invalid latitude or longitude' });
      }
      collector.location = { latitude: lat, longitude: lng };
    }

    await collector.save();
    res.json({
      success: true,
      junkyard: {
        id: collector._id,
        name: collector.junkyardName || collector.name,
        address: collector.address || '',
        location: collector.location || null,
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getNearbyJunkyards,
  getMyRates,
  upsertMyRate,
  updateMyJunkyardProfile,
};
