// src/services/dashboardService.js
// All aggregation logic lives here, keeping the controller thin.

const recordModel = require('../models/recordModel');

function buildSummary(filters = {}) {
  // Income / expense totals
  const totalsRaw = recordModel.getTotals(filters);
  const totalsMap = Object.fromEntries(totalsRaw.map((r) => [r.type, r.total]));
  const totalIncome  = totalsMap.income  || 0;
  const totalExpense = totalsMap.expense || 0;
  const netBalance   = totalIncome - totalExpense;

  // Category breakdown
  const categoryBreakdown = recordModel.getCategoryBreakdown(filters);

  // Recent activity
  const recentActivity = recordModel.getRecentActivity(10);

  return {
    totalIncome,
    totalExpense,
    netBalance,
    categoryBreakdown,
    recentActivity,
  };
}

function buildMonthlyTrends(year) {
  const currentYear = year || new Date().getFullYear();
  const raw = recordModel.getMonthlyTrends(currentYear);

  // Build a full 12-month map for consistent charting
  const months = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));
  const result = months.map((month) => {
    const income  = raw.find((r) => r.month === month && r.type === 'income')?.total  || 0;
    const expense = raw.find((r) => r.month === month && r.type === 'expense')?.total || 0;
    return { month: `${currentYear}-${month}`, income, expense, net: income - expense };
  });

  return { year: currentYear, trends: result };
}

function buildWeeklyTrends() {
  const raw = recordModel.getWeeklyTrends();

  // Merge income + expense rows for the same week
  const weekMap = {};
  for (const row of raw) {
    if (!weekMap[row.week]) weekMap[row.week] = { week: row.week, income: 0, expense: 0 };
    weekMap[row.week][row.type] = row.total;
  }

  const trends = Object.values(weekMap)
    .sort((a, b) => a.week.localeCompare(b.week))
    .map((w) => ({ ...w, net: w.income - w.expense }));

  return { trends };
}

module.exports = { buildSummary, buildMonthlyTrends, buildWeeklyTrends };
