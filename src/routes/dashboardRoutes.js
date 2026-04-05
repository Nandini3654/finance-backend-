// src/routes/dashboardRoutes.js
const express = require('express');
const { query } = require('express-validator');
const {
  getSummary,
  getMonthlyTrends,
  getWeeklyTrends,
} = require('../controllers/dashboardController');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = express.Router();

// Dashboard is accessible to analyst and admin (not viewer)
router.use(authenticate, authorize('analyst', 'admin'));

// GET /api/dashboard/summary
router.get(
  '/summary',
  [
    query('dateFrom').optional().isISO8601(),
    query('dateTo').optional().isISO8601(),
    query('category').optional().trim(),
    query('type').optional().isIn(['income', 'expense']),
  ],
  validate,
  getSummary
);

// GET /api/dashboard/trends/monthly
router.get(
  '/trends/monthly',
  [query('year').optional().isInt({ min: 2000, max: 2100 })],
  validate,
  getMonthlyTrends
);

// GET /api/dashboard/trends/weekly
router.get('/trends/weekly', getWeeklyTrends);

module.exports = router;
