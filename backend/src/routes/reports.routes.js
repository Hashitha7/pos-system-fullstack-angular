const express = require('express');
const router = express.Router();
const { getDashboardStats, getSalesReport, getLowStockReport } = require('../controllers/reports.controller');
const { authenticate, requireAdmin } = require('../middleware/auth.middleware');

router.use(authenticate);
router.get('/dashboard', getDashboardStats);
router.get('/sales', getSalesReport);
router.get('/low-stock', getLowStockReport);

module.exports = router;
