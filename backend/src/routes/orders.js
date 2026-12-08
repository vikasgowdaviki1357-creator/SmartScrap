// src/routes/orders.js
const express = require('express');
const router = express.Router();
const { getMyOrders, getOrderById } = require('../controllers/orderController');
const { auth } = require('../middleware/auth');

router.use(auth);

router.get('/my', getMyOrders);
router.get('/:id', getOrderById);

module.exports = router;

