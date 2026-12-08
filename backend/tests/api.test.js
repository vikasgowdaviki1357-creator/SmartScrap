// backend/tests/api.test.js
// End-to-end integration test suite covering all 20 API endpoints
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_smart_scrap_secure_key_12345';

const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/index');

const ScrapCategory = require('../src/models/ScrapCategory');
const Collector = require('../src/models/Collector');
const User = require('../src/models/User');

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);

  // Seed categories
  await ScrapCategory.create([
    {
      categoryId: 'paper',
      name: 'Paper',
      ratePerKg: 14,
      unit: 'kg',
      description: 'Newspapers, office paper',
      benefits: 'Saves 17 trees per ton',
      commonItems: ['Newspapers', 'Books'],
    },
    {
      categoryId: 'plastic',
      name: 'Plastic',
      ratePerKg: 18,
      unit: 'kg',
      description: 'Bottles and containers',
      benefits: 'Reduces landfill',
      commonItems: ['Bottles'],
    },
  ]);
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

describe('Smart Scrap API Complete Integration Test Suite', () => {
  let customerToken = '';
  let customerUser = null;
  let collectorToken = '';
  let collectorUser = null;
  let collectorDoc = null;
  let createdBookingId = '';

  // ─── Health check ───────────────────────────────────────────────────────────
  test('GET /health returns 200 ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('SmartScrap API');
  });

  // ─── Auth: Customer Registration & Login ────────────────────────────────────
  test('POST /api/auth/register creates customer user and returns JWT', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Likhith R',
      phone: '+919845012345',
      password: 'password123',
      email: 'likhith@smartscrap.in',
    });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.phone).toBe('+919845012345');
    customerToken = res.body.token;
    customerUser = res.body.user;
  });

  test('POST /api/auth/register rejects duplicate phone', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Duplicate User',
      phone: '+919845012345',
      password: 'password123',
    });
    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  test('POST /api/auth/login authenticates registered customer', async () => {
    const res = await request(app).post('/api/auth/login').send({
      phone: '+919845012345',
      password: 'password123',
    });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeDefined();
  });

  test('POST /api/auth/login rejects wrong password', async () => {
    const res = await request(app).post('/api/auth/login').send({
      phone: '+919845012345',
      password: 'wrongpassword',
    });
    expect(res.status).toBe(401);
  });

  test('GET /api/auth/me returns current user with valid token', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.user.name).toBe('Likhith R');
  });

  test('GET /api/auth/me rejects without token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  // ─── Setup Collector User & Role ───────────────────────────────────────────
  test('Setup Collector account for workflow testing', async () => {
    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Rajesh Kumar',
      phone: '+919876543210',
      password: 'collectorpass',
    });
    expect(regRes.status).toBe(201);
    collectorToken = regRes.body.token;
    collectorUser = regRes.body.user;

    // Elevate role to collector in DB
    await User.findByIdAndUpdate(collectorUser._id, { role: 'collector' });

    // Create collector profile doc
    collectorDoc = await Collector.create({
      userId: collectorUser._id,
      name: 'Rajesh Kumar',
      phone: '+919876543210',
      vehicleNumber: 'KA-04-EA-8842',
      vehicleType: 'Green Electric Cargo Auto',
      rating: 4.9,
      completedPickups: 120,
    });
    expect(collectorDoc).toBeDefined();
  });

  // ─── Scrap Categories & Pricing ────────────────────────────────────────────
  test('GET /api/scrap/categories returns seeded categories', async () => {
    const res = await request(app).get('/api/scrap/categories');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.categories)).toBe(true);
    expect(res.body.categories.length).toBeGreaterThanOrEqual(2);
  });

  test('GET /api/scrap/prices returns category pricing mapping', async () => {
    const res = await request(app).get('/api/scrap/prices');
    expect(res.status).toBe(200);
    expect(res.body.prices.paper).toBeDefined();
    expect(res.body.prices.paper.ratePerKg).toBe(14);
  });

  test('POST /api/scrap/estimate computes dynamic pricing breakdown', async () => {
    const res = await request(app)
      .post('/api/scrap/estimate')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        categoryId: 'paper',
        weightKg: 20,
        condition: 'Clean & Sorted (+10% Bonus)',
      });
    expect(res.status).toBe(200);
    const p = res.body.pricing;
    // 20kg * 14 = 280 base
    expect(p.basePrice).toBe(280);
    // 10% quality bonus = 28
    expect(p.qualityBonus).toBe(28);
    // 20kg >= 5kg -> transportation = 0
    expect(p.transportationCost).toBe(0);
    // eco reward = 20
    expect(p.greenEcoIncentive).toBe(20);
    // total = 280 + 28 - 0 + 20 = 328
    expect(p.finalEstimatedPrice).toBe(328);
  });

  // ─── Booking System ────────────────────────────────────────────────────────
  test('POST /api/bookings creates a new booking with SS-XXXX ID and price snapshot', async () => {
    const res = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        categoryId: 'paper',
        weightKg: 20,
        condition: 'Clean & Sorted (+10% Bonus)',
        notes: 'Bundled with jute string',
        pickupAddress: {
          title: 'Home',
          street: 'Flat 402, Green Valley',
          area: 'Indiranagar',
          city: 'Bengaluru',
          pincode: '560038',
        },
        pickupDate: 'Today',
        pickupTimeSlot: '01:00 PM - 04:00 PM',
      });

    expect(res.status).toBe(201);
    expect(res.body.booking.bookingId).toMatch(/^SS-\d+$/);
    expect(res.body.booking.status).toBe('BOOKED');
    expect(res.body.booking.pricing.finalEstimatedPrice).toBe(328);
    createdBookingId = res.body.booking.bookingId;
  });

  test('GET /api/bookings/my returns customer bookings', async () => {
    const res = await request(app)
      .get('/api/bookings/my')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.bookings)).toBe(true);
    expect(res.body.bookings.some((b) => b.bookingId === createdBookingId)).toBe(true);
  });

  test('GET /api/bookings/:id returns single booking by ID', async () => {
    const res = await request(app)
      .get(`/api/bookings/${createdBookingId}`)
      .set('Authorization', `Bearer ${customerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.booking.bookingId).toBe(createdBookingId);
  });

  // ─── Collector Workflow ─────────────────────────────────────────────────────
  test('Admin assigns collector to the booking', async () => {
    const adminUser = await User.create({
      name: 'Admin',
      phone: '+919000000000',
      passwordHash: 'adminpass',
      role: 'admin',
    });
    const adminToken = require('jsonwebtoken').sign(
      { userId: adminUser._id },
      process.env.JWT_SECRET
    );

    const res = await request(app)
      .post('/api/collector/assign')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        bookingId: createdBookingId,
        collectorId: collectorDoc._id.toString(),
      });
    expect(res.status).toBe(200);
    expect(res.body.booking.status).toBe('ASSIGNED');
  });

  test('GET /api/collector/pickups lists assigned pickups for collector', async () => {
    const res = await request(app)
      .get('/api/collector/pickups')
      .set('Authorization', `Bearer ${collectorToken}`);
    expect(res.status).toBe(200);
    expect(res.body.pickups.some((p) => p.bookingId === createdBookingId)).toBe(true);
  });

  test('POST /api/collector/pickups/:id/accept transitions to ACCEPTED', async () => {
    const res = await request(app)
      .post(`/api/collector/pickups/${createdBookingId}/accept`)
      .set('Authorization', `Bearer ${collectorToken}`);
    expect(res.status).toBe(200);
    expect(res.body.booking.status).toBe('ACCEPTED');
  });

  test('PATCH /api/collector/pickups/:id/status transitions through ARRIVING -> COLLECTED -> WEIGHING', async () => {
    // Step 1: ARRIVING
    let res = await request(app)
      .patch(`/api/collector/pickups/${createdBookingId}/status`)
      .set('Authorization', `Bearer ${collectorToken}`)
      .send({ status: 'ARRIVING' });
    expect(res.status).toBe(200);
    expect(res.body.booking.status).toBe('ARRIVING');

    // Step 2: COLLECTED
    res = await request(app)
      .patch(`/api/collector/pickups/${createdBookingId}/status`)
      .set('Authorization', `Bearer ${collectorToken}`)
      .send({ status: 'COLLECTED' });
    expect(res.status).toBe(200);
    expect(res.body.booking.status).toBe('COLLECTED');

    // Step 3: WEIGHING
    res = await request(app)
      .patch(`/api/collector/pickups/${createdBookingId}/status`)
      .set('Authorization', `Bearer ${collectorToken}`)
      .send({ status: 'WEIGHING' });
    expect(res.status).toBe(200);
    expect(res.body.booking.status).toBe('WEIGHING');
  });

  test('POST /api/collector/location updates collector GPS coordinates', async () => {
    const res = await request(app)
      .post('/api/collector/location')
      .set('Authorization', `Bearer ${collectorToken}`)
      .send({ latitude: 12.9716, longitude: 77.5946 });
    expect(res.status).toBe(200);
    expect(res.body.location.latitude).toBe(12.9716);
  });

  // ─── Weight Verification ────────────────────────────────────────────────────
  test('POST /api/collector/pickups/:id/verify-weight records actual measured weight and recalculates value', async () => {
    const res = await request(app)
      .post(`/api/collector/pickups/${createdBookingId}/verify-weight`)
      .set('Authorization', `Bearer ${collectorToken}`)
      .send({
        capturedWeightKg: 22.5,
        tareWeightKg: 0.5,
        netWeightKg: 22.0,
        materialVerified: true,
        notes: 'Certified digital scale reading confirmed with customer',
      });

    expect(res.status).toBe(200);
    expect(res.body.booking.status).toBe('PAYMENT_PENDING');
    expect(res.body.booking.weighed.netWeightKg).toBe(22);
    // 22kg * 14 = 308 base + 31 quality bonus + 20 eco incentive = 359
    expect(res.body.finalPayableAmount).toBe(359);
  });

  // ─── Payment Processing ─────────────────────────────────────────────────────
  test('POST /api/payments/create processes CASH payment and completes order', async () => {
    const res = await request(app)
      .post('/api/payments/create')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        bookingId: createdBookingId,
        method: 'CASH',
      });

    expect(res.status).toBe(200);
    expect(res.body.payment.status).toBe('COMPLETED');
    expect(res.body.payment.amount).toBe(359);
    expect(res.body.booking.status).toBe('COMPLETED');
  });

  test('POST /api/payments/create prevents duplicate payment for already completed order', async () => {
    const res = await request(app)
      .post('/api/payments/create')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        bookingId: createdBookingId,
        method: 'CASH',
      });
    expect(res.status).toBe(400); // not in PAYMENT_PENDING status
  });

  // ─── Orders View ────────────────────────────────────────────────────────────
  test('GET /api/orders/my returns completed order with payment details', async () => {
    const res = await request(app)
      .get('/api/orders/my')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(res.status).toBe(200);
    const order = res.body.orders.find((o) => o.bookingId === createdBookingId);
    expect(order).toBeDefined();
    expect(order.status).toBe('COMPLETED');
    expect(order.paymentId.status).toBe('COMPLETED');
  });

  test('GET /api/orders/:id returns specific order', async () => {
    const res = await request(app)
      .get(`/api/orders/${createdBookingId}`)
      .set('Authorization', `Bearer ${customerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.order.bookingId).toBe(createdBookingId);
  });

  // ─── Customer Profile & Address ─────────────────────────────────────────────
  test('GET /api/profile returns updated user stats after completion', async () => {
    const res = await request(app)
      .get('/api/profile')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.profile.totalRecycledKg).toBe(22);
    expect(res.body.profile.totalEarningsRupees).toBe(359);
  });

  test('POST /api/profile/address adds new address to user profile', async () => {
    const res = await request(app)
      .post('/api/profile/address')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        title: 'Office',
        street: '12th Main Tech Park',
        area: 'HSR Layout',
        city: 'Bengaluru',
        pincode: '560102',
        isDefault: false,
      });
    expect(res.status).toBe(200);
    expect(res.body.savedAddresses.some((a) => a.title === 'Office')).toBe(true);
  });

  test('PATCH /api/profile updates profile info', async () => {
    const res = await request(app)
      .patch('/api/profile')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        defaultUpiId: 'likhith@okhdfcbank',
      });
    expect(res.status).toBe(200);
    expect(res.body.profile.defaultUpiId).toBe('likhith@okhdfcbank');
  });

  // ─── Cancellation Rule ──────────────────────────────────────────────────────
  test('PATCH /api/bookings/:id/cancel rejects cancelling a COMPLETED booking', async () => {
    const res = await request(app)
      .patch(`/api/bookings/${createdBookingId}/cancel`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ reason: 'No longer needed' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});

