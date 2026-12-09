// src/utils/seed.js
// Seeds MongoDB with initial scrap categories and a demo collector
// Run once: node src/utils/seed.js
require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });

const mongoose = require('mongoose');
const ScrapCategory = require('../models/ScrapCategory');
const User = require('../models/User');
const Collector = require('../models/Collector');
const JunkyardRate = require('../models/JunkyardRate');

const CATEGORIES = [
  {
    categoryId: 'paper',
    name: 'Paper',
    icon: 'newspaper-outline',
    ratePerKg: 14,
    unit: 'kg',
    description: 'Newspapers, office paper, magazines, books and notebooks.',
    benefits: 'Saves 17 trees per ton and 70% less energy than virgin paper.',
    commonItems: ['Newspapers', 'Office Paper', 'School Notebooks', 'Magazines', 'Envelopes'],
  },
  {
    categoryId: 'plastic',
    name: 'Plastic',
    icon: 'water-outline',
    ratePerKg: 18,
    unit: 'kg',
    description: 'PET water bottles, HDPE containers, milk packets and hard plastics.',
    benefits: 'Prevents landfill overflow and protects marine biodiversity.',
    commonItems: ['Water Bottles', 'Milk Pouches', 'Oil Jugs', 'Plastic Containers', 'Buckets'],
  },
  {
    categoryId: 'metal',
    name: 'Metal',
    icon: 'hardware-chip-outline',
    ratePerKg: 38,
    unit: 'kg',
    description: 'Iron, aluminum cans, copper wires, brass, utensil scraps and steel.',
    benefits: 'Infinite recycling life cycle with 95% energy savings on aluminum.',
    commonItems: ['Beverage Cans', 'Iron Rods', 'Copper Wiring', 'Steel Utensils', 'Brass Fixtures'],
  },
  {
    categoryId: 'cardboard',
    name: 'Cardboard',
    icon: 'cube-outline',
    ratePerKg: 12,
    unit: 'kg',
    description: 'Corrugated delivery cartons, brown packing boxes and shoe boxes.',
    benefits: 'Reduces methane emissions and creates new packaging solutions.',
    commonItems: ['Amazon & Delivery Boxes', 'Grocery Cartons', 'Brown Packaging', 'Appliance Boxes'],
  },
  {
    categoryId: 'ewaste',
    name: 'E-Waste',
    icon: 'laptop-outline',
    ratePerKg: 48,
    unit: 'kg',
    description: 'Old phones, circuit boards, cables, broken laptops, adapters and batteries.',
    benefits: 'Safely extracts precious metals and prevents toxic lead/mercury leaching.',
    commonItems: ['Old Smartphones', 'Dead Laptops', 'Power Adapters & Cables', 'Circuit Boards', 'PCBs'],
  },
  {
    categoryId: 'glass',
    name: 'Glass',
    icon: 'wine-outline',
    ratePerKg: 8,
    unit: 'kg',
    description: 'Clean glass bottles, jars, sauce containers and transparent beverage bottles.',
    benefits: '100% recyclable endlessly with no loss in purity or quality.',
    commonItems: ['Glass Jars', 'Soda Bottles', 'Sauce Bottles', 'Clear Glass Vials'],
  },
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('[Seed] Connected to MongoDB');

    // Upsert categories
    for (const cat of CATEGORIES) {
      await ScrapCategory.findOneAndUpdate(
        { categoryId: cat.categoryId },
        cat,
        { upsert: true, new: true }
      );
    }
    console.log('[Seed] ✅ Scrap categories seeded');

    // Create a demo collector user (if not exists)
    let collectorUser = await User.findOne({ email: 'rajesh@smartscrap.in' });
    if (!collectorUser) {
      collectorUser = new User({
        firebaseUid: 'seed-collector-rajesh',
        name: 'Rajesh Kumar',
        email: 'rajesh@smartscrap.in',
        emailVerified: true,
        role: 'collector',
      });
      await collectorUser.save();
      console.log('[Seed] ✅ Collector user created (email: rajesh@smartscrap.in)');
    }

    let collectorProfile = await Collector.findOne({ userId: collectorUser._id });
    if (!collectorProfile) {
      collectorProfile = await Collector.create({
        userId: collectorUser._id,
        name: 'Rajesh Kumar',
        junkyardName: 'GreenCycle Scrap Hub',
        address: 'Indiranagar 2nd Stage, Bengaluru 560038',
        location: { latitude: 12.9784, longitude: 77.6408 },
        phone: '+919876543210',
        vehicleNumber: 'KA-04-EA-8842',
        vehicleType: 'Green Electric Cargo Auto',
        rating: 4.9,
        completedPickups: 1248,
        isAvailable: true,
      });
      console.log('[Seed] ✅ Collector profile created');
    }

    for (const cat of CATEGORIES) {
      await JunkyardRate.findOneAndUpdate(
        { junkyardId: collectorProfile._id, categoryId: cat.categoryId },
        {
          junkyardId: collectorProfile._id,
          ownerUserId: collectorUser._id,
          categoryId: cat.categoryId,
          categoryName: cat.name,
          pricePerKg: cat.ratePerKg,
          lastUpdated: new Date(),
        },
        { upsert: true, new: true }
      );
    }
    console.log('[Seed] ✅ Junkyard rates seeded');

    console.log('[Seed] ✅ Seed complete');
    process.exit(0);
  } catch (err) {
    console.error('[Seed] ❌ Error:', err.message);
    process.exit(1);
  }
}

seed();

