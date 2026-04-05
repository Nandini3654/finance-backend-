// src/controllers/dashboardController.js
const dashboardService = require('../services/dashboardService');

// GET /api/dashboard/summary
function getSummary(req, res, next) {
  try {
    const { dateFrom, dateTo, category, type } = req.query;
    const summary = dashboardService.buildSummary({ dateFrom, dateTo, category, type });
    return res.json({ success: true, data: summary });
  } catch (err) {
    next(err);
  }
}

// GET /api/dashboard/trends/monthly
function getMonthlyTrends(req, res, next) {
  try {
    const year = req.query.year ? parseInt(req.query.year, 10) : null;
    const data = dashboardService.buildMonthlyTrends(year);
    return res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

// GET /api/dashboard/trends/weekly
function getWeeklyTrends(req, res, next) {
  try {
    const data = dashboardService.buildWeeklyTrends();
    return res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = { getSummary, getMonthlyTrends, getWeeklyTrends };
