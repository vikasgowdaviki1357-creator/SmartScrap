// backend/tests/live_audit.js
// Automated live end-to-end audit testing all 20+ endpoints against live MongoDB & Express
const assert = require('assert');

const BASE_URL = 'http://127.0.0.1:5000';

async function req(method, endpoint, body = null, token = null) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${endpoint}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const isJson = (res.headers.get('content-type') || '').includes('application/json');
  const data = isJson ? await res.json().catch(() => ({})) : await res.text();
  return { status: res.status, data };
}

const results = [];

function record(stepNumber, description, passed, details = '') {
  results.push({ stepNumber, description, passed, details });
  const icon = passed ? '✅ PASS' : '❌ FAIL';
  console.log(`${icon} [Step ${stepNumber}] ${description}`);
  if (details) console.log(`       └─ ${details}`);
}

async function runAudit() {
  console.log('\n============================================================');
  console.log('       SMART SCRAP PHASE 2 LIVE AUDIT SUITE                 ');
  console.log('============================================================\n');

  const mongoose = require('mongoose');
  await mongoose.connect('mongodb://127.0.0.1:27017/smartscrap');

  let customer1Token = '';
  let customer1User = null;
  let customer2Token = '';
  let customer2User = null;
  let collectorToken = '';
  let collectorUser = null;
  let bookingId = '';
  let paymentId = '';

  const timestamp = Date.now().toString().slice(-6);

  try {
    // -------------------------------------------------------------
    // 1. Health Check
    // -------------------------------------------------------------
    const health = await req('GET', '/health');
    record(1, 'Backend Server & Health Endpoint', health.status === 200 && health.data.status === 'ok', `status: ${health.data.status}`);

    // -------------------------------------------------------------
    // 2. Customer Registration
    // -------------------------------------------------------------
    const regCust1 = await req('POST', '/api/auth/register', {
      name: 'Aditi Sharma',
      phone: `+91981${timestamp}`,
      password: 'SecurePassword123!',
      email: `aditi_${timestamp}@example.com`,
    });
    customer1Token = regCust1.data.token;
    customer1User = regCust1.data.user;
    record(2, 'Customer Registration (Bcrypt + JWT)', regCust1.status === 201 && !!customer1Token, `User ID: ${customer1User?._id}`);

    // Test duplicate registration rejection
    const regDup = await req('POST', '/api/auth/register', {
      name: 'Duplicate',
      phone: `+91981${timestamp}`,
      password: 'password',
    });
    record(3, 'Duplicate Registration Rejection (409 Conflict)', regDup.status === 409, `HTTP ${regDup.status}`);

    // -------------------------------------------------------------
    // 3. Customer Login & JWT Verification
    // -------------------------------------------------------------
    const loginRes = await req('POST', '/api/auth/login', {
      phone: `+91981${timestamp}`,
      password: 'SecurePassword123!',
    });
    record(4, 'Customer Login & Token Issuance', loginRes.status === 200 && !!loginRes.data.token, `Token length: ${loginRes.data.token?.length}`);

    // Verify /api/auth/me
    const meRes = await req('GET', '/api/auth/me', null, customer1Token);
    record(5, 'Protected Route Authentication (GET /api/auth/me)', meRes.status === 200 && meRes.data.user?.name === 'Aditi Sharma', `User Name: ${meRes.data.user?.name}`);

    // Verify unauthenticated access rejected
    const unauthRes = await req('GET', '/api/auth/me');
    record(6, 'Unauthenticated Access Blocked (401 Unauthorized)', unauthRes.status === 401, `HTTP ${unauthRes.status}`);

    // Register second customer for data isolation testing
    const regCust2 = await req('POST', '/api/auth/register', {
      name: 'Vikram Mehta',
      phone: `+91982${timestamp}`,
      password: 'SecurePassword123!',
      email: `vikram_${timestamp}@example.com`,
    });
    customer2Token = regCust2.data.token;
    customer2User = regCust2.data.user;

    // -------------------------------------------------------------
    // 4. Collector Login (from seeded database)
    // -------------------------------------------------------------
    const collectorLogin = await req('POST', '/api/auth/login', {
      phone: '+919876543210',
      password: 'collector123',
    });
    collectorToken = collectorLogin.data.token;
    collectorUser = collectorLogin.data.user;
    record(7, 'Collector Authentication & Role Verification', collectorLogin.status === 200 && collectorUser?.role === 'collector', `Role: ${collectorUser?.role}`);

    // -------------------------------------------------------------
    // 5. Scrap Categories & Live Prices from MongoDB
    // -------------------------------------------------------------
    const categoriesRes = await req('GET', '/api/scrap/categories');
    const categories = categoriesRes.data.categories || [];
    const hasAll6 = ['paper', 'plastic', 'metal', 'cardboard', 'ewaste', 'glass'].every(
      (id) => categories.some((c) => c.categoryId === id)
    );
    record(8, 'Fetch All 6 Scrap Categories from MongoDB', categoriesRes.status === 200 && hasAll6, `Categories count: ${categories.length}`);

    const pricesRes = await req('GET', '/api/scrap/prices');
    const prices = pricesRes.data.prices || {};
    record(9, 'Fetch Live Scrap Pricing Mapping from MongoDB', pricesRes.status === 200 && prices.paper?.ratePerKg === 14, `Paper: ₹${prices.paper?.ratePerKg}/kg, Metal: ₹${prices.metal?.ratePerKg}/kg`);

    // -------------------------------------------------------------
    // 6. Pricing Calculation Engine with Multiple Weights
    // -------------------------------------------------------------
    // Case 1: 25kg Paper (Clean & Sorted) -> ₹405
    const est1 = await req('POST', '/api/scrap/estimate', {
      categoryId: 'paper',
      weightKg: 25,
      condition: 'Clean & Sorted (+10% Bonus)',
    }, customer1Token);
    const p1 = est1.data.pricing;
    const est1Pass = p1?.basePrice === 350 && p1?.qualityBonus === 35 && p1?.transportationCost === 0 && p1?.greenEcoIncentive === 20 && p1?.finalEstimatedPrice === 405;

    // Case 2: 3kg Plastic (Standard Mixed, <5kg convenience fee applies) -> 3*18=54, -15 fee + 20 eco = 59
    const est2 = await req('POST', '/api/scrap/estimate', {
      categoryId: 'plastic',
      weightKg: 3,
      condition: 'Standard Mixed',
    }, customer1Token);
    const p2 = est2.data.pricing;
    const est2Pass = p2?.basePrice === 54 && p2?.qualityBonus === 0 && p2?.transportationCost === 15 && p2?.finalEstimatedPrice === 59;

    record(10, 'Dynamic Pricing Engine (Multi-weight & segregate bonus)', est1Pass && est2Pass, `25kg Paper: ₹${p1?.finalEstimatedPrice}, 3kg Plastic: ₹${p2?.finalEstimatedPrice}`);

    // -------------------------------------------------------------
    // 7. Booking Creation & MongoDB Storage
    // -------------------------------------------------------------
    const createBookingRes = await req('POST', '/api/bookings', {
      categoryId: 'paper',
      weightKg: 25,
      condition: 'Clean & Sorted (+10% Bonus)',
      notes: 'Bundled tightly with twine',
      pickupAddress: {
        title: 'Home',
        street: 'Flat 402, Green Valley Apartments',
        area: 'Indiranagar',
        city: 'Bengaluru',
        pincode: '560038',
      },
      pickupDate: 'Today',
      pickupTimeSlot: '01:00 PM - 04:00 PM',
    }, customer1Token);

    bookingId = createBookingRes.data.booking?.bookingId;
    const bookingDbId = createBookingRes.data.booking?._id;
    const bookingCreated = createBookingRes.status === 201 && /^SS-\d+$/.test(bookingId);
    record(11, 'Create Scrap Booking (Unique ID & Price Snapshot)', bookingCreated, `Booking ID: ${bookingId}, Status: ${createBookingRes.data.booking?.status}`);

    // Customer 1 fetching their bookings
    const myBookingsRes = await req('GET', '/api/bookings/my', null, customer1Token);
    const inList = (myBookingsRes.data.bookings || []).some((b) => b.bookingId === bookingId);
    record(12, 'List Customer Bookings (GET /api/bookings/my)', myBookingsRes.status === 200 && inList, `Bookings: ${myBookingsRes.data.bookings?.length}`);

    // Fetch booking by ID
    const singleBookingRes = await req('GET', `/api/bookings/${bookingId}`, null, customer1Token);
    record(13, 'Fetch Booking by ID (GET /api/bookings/:id)', singleBookingRes.status === 200 && singleBookingRes.data.booking?.bookingId === bookingId, `Retrieved ID: ${singleBookingRes.data.booking?.bookingId}`);

    // -------------------------------------------------------------
    // 8. Collector Assignment & Workflow
    // -------------------------------------------------------------
    const jwt = require('jsonwebtoken');
    const UserModel = require('../src/models/User');
    const CollectorModel = require('../src/models/Collector');

    // Create an Admin user for authorized assignment
    const adminUser = await UserModel.create({
      name: 'System Admin',
      phone: `+91999${timestamp}`,
      passwordHash: 'adminpass123',
      role: 'admin',
    });
    const adminToken = jwt.sign(
      { userId: adminUser._id },
      process.env.JWT_SECRET || 'smart_scrap_live_audit_jwt_secret_key_2026_super_secure_32_chars'
    );

    const collectorDoc = await CollectorModel.findOne({ name: 'Rajesh Kumar' });

    // Assign collector
    const assignRes = await req('POST', '/api/collector/assign', {
      bookingId,
      collectorId: collectorDoc._id.toString(),
    }, adminToken);
    record(14, 'Assign Collector to Booking (Status -> ASSIGNED)', assignRes.status === 200 && assignRes.data.booking?.status === 'ASSIGNED', `New Status: ${assignRes.data.booking?.status}`);

    // Collector views their assigned pickups
    const pickupsRes = await req('GET', '/api/collector/pickups', null, collectorToken);
    const assignedInList = (pickupsRes.data.pickups || []).some((p) => p.bookingId === bookingId);
    record(15, 'Collector Views Assigned Pickups (GET /api/collector/pickups)', pickupsRes.status === 200 && assignedInList, `Assigned count: ${pickupsRes.data.pickups?.length}`);

    // Collector accepts pickup
    const acceptRes = await req('POST', `/api/collector/pickups/${bookingId}/accept`, null, collectorToken);
    record(16, 'Collector Accepts Pickup (Status -> ACCEPTED)', acceptRes.status === 200 && acceptRes.data.booking?.status === 'ACCEPTED', `Status: ${acceptRes.data.booking?.status}`);

    // -------------------------------------------------------------
    // 9. Status Transitions Sequence
    // -------------------------------------------------------------
    // ACCEPTED -> ARRIVING
    const arrivingRes = await req('PATCH', `/api/collector/pickups/${bookingId}/status`, { status: 'ARRIVING' }, collectorToken);
    // ARRIVING -> COLLECTED
    const collectedRes = await req('PATCH', `/api/collector/pickups/${bookingId}/status`, { status: 'COLLECTED' }, collectorToken);
    // COLLECTED -> WEIGHING
    const weighingRes = await req('PATCH', `/api/collector/pickups/${bookingId}/status`, { status: 'WEIGHING' }, collectorToken);

    const validChain = arrivingRes.status === 200 && collectedRes.status === 200 && weighingRes.status === 200 && weighingRes.data.booking?.status === 'WEIGHING';
    record(17, 'Status Sequence: ACCEPTED -> ARRIVING -> COLLECTED -> WEIGHING', validChain, `Reached Status: ${weighingRes.data.booking?.status}`);

    // Update Collector GPS Location
    const locRes = await req('POST', '/api/collector/location', { latitude: 12.9716, longitude: 77.5946 }, collectorToken);
    record(18, 'Update Collector GPS Coordinates (POST /api/collector/location)', locRes.status === 200 && locRes.data.location?.latitude === 12.9716, `Lat: ${locRes.data.location?.latitude}, Lng: ${locRes.data.location?.longitude}`);

    // -------------------------------------------------------------
    // 10. Actual Weight Recording & Price Recalculation
    // -------------------------------------------------------------
    // Scale measures: gross 26.6 kg, tare 0.6 kg -> net 26.0 kg
    // 26kg * 14 = 364 base + 36 quality bonus + 20 eco reward = ₹420 final payable
    const verifyWeightRes = await req('POST', `/api/collector/pickups/${bookingId}/verify-weight`, {
      capturedWeightKg: 26.6,
      tareWeightKg: 0.6,
      netWeightKg: 26.0,
      materialVerified: true,
      notes: 'Certified SmartScale BT-8802 reading verified with customer',
    }, collectorToken);

    const weightVerified = verifyWeightRes.status === 200 &&
      verifyWeightRes.data.booking?.status === 'PAYMENT_PENDING' &&
      verifyWeightRes.data.finalPayableAmount === 420;
    record(19, 'Actual Weight Recording & Recalculate Final Payout', weightVerified, `Net: 26.0 kg, Final Amount: ₹${verifyWeightRes.data.finalPayableAmount}`);

    // -------------------------------------------------------------
    // 11. Payment Verification (Including Invalid Signature Handling)
    // -------------------------------------------------------------
    // Test Razorpay invalid signature rejection
    const fakeVerify = await req('POST', '/api/payments/verify', {
      razorpayOrderId: 'order_test_123',
      razorpayPaymentId: 'pay_test_456',
      razorpaySignature: 'invalid_fraudulent_signature_hex',
      bookingId,
    }, customer1Token);
    record(20, 'Payment Security: Invalid Signature Rejection (400 Bad Request)', fakeVerify.status === 400, `Result: ${fakeVerify.data.message}`);

    // Process Cash Payment to complete order
    const cashPayRes = await req('POST', '/api/payments/create', {
      bookingId,
      method: 'CASH',
    }, customer1Token);
    paymentId = cashPayRes.data.payment?._id;
    const paymentSuccess = cashPayRes.status === 200 &&
      cashPayRes.data.payment?.status === 'COMPLETED' &&
      cashPayRes.data.booking?.status === 'COMPLETED' &&
      cashPayRes.data.payment?.amount === 420;
    record(21, 'Cash Payment Processing & Order Completion (Status -> COMPLETED)', paymentSuccess, `Paid Amount: ₹${cashPayRes.data.payment?.amount}, TxnRef: ${cashPayRes.data.payment?.internalTxnRef}`);

    // Duplicate payment prevention
    const dupPayRes = await req('POST', '/api/payments/create', {
      bookingId,
      method: 'CASH',
    }, customer1Token);
    record(22, 'Duplicate Payment Prevention (Rejected for Completed Order)', dupPayRes.status === 400 || dupPayRes.status === 409, `HTTP ${dupPayRes.status}`);

    // Fetch payment by ID
    const getPayRes = await req('GET', `/api/payments/${paymentId}`, null, customer1Token);
    record(23, 'Fetch Payment Record by ID (GET /api/payments/:id)', getPayRes.status === 200 && getPayRes.data.payment?._id === paymentId, `Method: ${getPayRes.data.payment?.method}, Status: ${getPayRes.data.payment?.status}`);

    // -------------------------------------------------------------
    // 12. Customer-Specific Data Isolation
    // -------------------------------------------------------------
    // Customer 2 tries to access Customer 1's booking
    const cust2Access = await req('GET', `/api/bookings/${bookingId}`, null, customer2Token);
    const isolated = cust2Access.status === 404; // User-filtered query returns not found
    record(24, 'Data Isolation: Customer 2 cannot access Customer 1 booking (404 Not Found)', isolated, `Customer 2 status: HTTP ${cust2Access.status}`);

    // Customer 2 tries to access Customer 1's payment
    const cust2Pay = await req('GET', `/api/payments/${paymentId}`, null, customer2Token);
    const payIsolated = cust2Pay.status === 403;
    record(25, 'Data Isolation: Customer 2 cannot view Customer 1 payment (403 Forbidden)', payIsolated, `Customer 2 payment status: HTTP ${cust2Pay.status}`);

    // -------------------------------------------------------------
    // 13. My Orders Endpoint
    // -------------------------------------------------------------
    const ordersRes = await req('GET', '/api/orders/my', null, customer1Token);
    const orderFound = (ordersRes.data.orders || []).some((o) => o.bookingId === bookingId && o.status === 'COMPLETED');
    record(26, 'Fetch Customer Orders (GET /api/orders/my)', ordersRes.status === 200 && orderFound, `Completed orders: ${ordersRes.data.orders?.length}`);

    // Order by ID
    const singleOrderRes = await req('GET', `/api/orders/${bookingId}`, null, customer1Token);
    record(27, 'Fetch Single Order by ID (GET /api/orders/:id)', singleOrderRes.status === 200 && singleOrderRes.data.order?.bookingId === bookingId, `Order Status: ${singleOrderRes.data.order?.status}`);

    // -------------------------------------------------------------
    // 14. Customer Profile & Address Management
    // -------------------------------------------------------------
    // Add new address
    const addAddrRes = await req('POST', '/api/profile/address', {
      title: 'Studio',
      street: '100 Feet Road, 4th Block',
      area: 'Koramangala',
      city: 'Bengaluru',
      pincode: '560034',
      isDefault: false,
    }, customer1Token);
    record(28, 'Add Saved Address to User Profile (POST /api/profile/address)', addAddrRes.status === 200 && (addAddrRes.data.savedAddresses || []).length > 0, `Addresses: ${addAddrRes.data.savedAddresses?.length}`);

    // Update profile (default UPI ID)
    const updateProfRes = await req('PATCH', '/api/profile', {
      defaultUpiId: 'aditi@okaxis',
    }, customer1Token);
    record(29, 'Update User Profile Info (PATCH /api/profile)', updateProfRes.status === 200 && updateProfRes.data.profile?.defaultUpiId === 'aditi@okaxis', `Default UPI: ${updateProfRes.data.profile?.defaultUpiId}`);

    // Verify recycled impact stats updated after order completion
    const getProfRes = await req('GET', '/api/profile', null, customer1Token);
    const statsUpdated = getProfRes.data.profile?.totalRecycledKg === 26 && getProfRes.data.profile?.totalEarningsRupees === 420;
    record(30, 'Recycled Impact Statistics Aggregated (26 kg, ₹420 earned)', statsUpdated, `Kg: ${getProfRes.data.profile?.totalRecycledKg}, Earnings: ₹${getProfRes.data.profile?.totalEarningsRupees}, Trees: ${getProfRes.data.profile?.impactTreesSaved}`);

    // -------------------------------------------------------------
    // 15. Cancellation Rules
    // -------------------------------------------------------------
    const cancelRes = await req('PATCH', `/api/bookings/${bookingId}/cancel`, { reason: 'Test cancel' }, customer1Token);
    record(31, 'Cancellation Rule: Cannot cancel COMPLETED order (400 Bad Request)', cancelRes.status === 400, `Message: ${cancelRes.data.message}`);

    // Logout
    const logoutRes = await req('POST', '/api/auth/logout', null, customer1Token);
    record(32, 'Customer Logout (POST /api/auth/logout)', logoutRes.status === 200, `Message: ${logoutRes.data.message}`);

  } catch (err) {
    console.error('Audit run encountered an unexpected exception:', err);
  } finally {
    try {
      const mongoose = require('mongoose');
      await mongoose.disconnect();
    } catch (_) {}
  }

  console.log('\n============================================================');
  console.log('                 AUDIT SUMMARY REPORT                       ');
  console.log('============================================================');
  const total = results.length;
  const passed = results.filter((r) => r.passed).length;
  const failed = total - passed;
  console.log(`Total Verification Steps : ${total}`);
  console.log(`Passed                   : ${passed}`);
  console.log(`Failed                   : ${failed}`);
  console.log(`Overall Status           : ${failed === 0 ? '🟢 ALL TESTS PASSED' : '🔴 TESTS FAILED'}`);
  console.log('============================================================\n');

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runAudit();
