// src/models/recordModel.js
const { getDB, saveDB } = require('../config/database');
const { v4: uuidv4 } = require('uuid');

function execQuery(db, sql, params = {}) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

function findAll(filters = {}, { page = 1, limit = 20 } = {}) {
  const db = getDB();
  const conditions = ['is_deleted = 0'];
  const params = {};
  if (filters.type)     { conditions.push('type = :type');         params[':type']     = filters.type; }
  if (filters.category) { conditions.push('category = :category'); params[':category'] = filters.category; }
  if (filters.dateFrom) { conditions.push('date >= :dateFrom');    params[':dateFrom'] = filters.dateFrom; }
  if (filters.dateTo)   { conditions.push('date <= :dateTo');      params[':dateTo']   = filters.dateTo; }
  const where = 'WHERE ' + conditions.join(' AND ');
  const offset = (page - 1) * limit;
  const rows = execQuery(db, `SELECT * FROM financial_records ${where} ORDER BY date DESC LIMIT :limit OFFSET :offset`, { ...params, ':limit': limit, ':offset': offset });
  const countRows = execQuery(db, `SELECT COUNT(*) as total FROM financial_records ${where}`, params);
  const total = countRows[0]?.total || 0;
  return { data: rows, pagination: { total, page, limit, pages: Math.ceil(total / limit) } };
}

function findById(id) {
  const rows = execQuery(getDB(), 'SELECT * FROM financial_records WHERE id = :id AND is_deleted = 0', { ':id': id });
  return rows[0] || null;
}

function create({ amount, type, category, date, notes, created_by }) {
  const db = getDB();
  const id = uuidv4();
  db.run(`INSERT INTO financial_records (id, amount, type, category, date, notes, created_by) VALUES (:id, :amount, :type, :category, :date, :notes, :created_by)`,
    { ':id': id, ':amount': amount, ':type': type, ':category': category, ':date': date, ':notes': notes || null, ':created_by': created_by });
  saveDB();
  return findById(id);
}
function update(id, fields) {
  const db = getDB();
  const allowed = ['amount', 'type', 'category', 'date', 'notes'];
  const updates = Object.entries(fields).filter(([k]) => allowed.includes(k));
  if (!updates.length) return findById(id);
  const setClause = updates.map(([k]) => `${k} = :${k}`).join(', ');
  const params = {};
  updates.forEach(([k, v]) => { params[`:${k}`] = v; });
  params[':id'] = id;
  db.run(`UPDATE financial_records SET ${setClause}, updated_at = datetime('now') WHERE id = :id AND is_deleted = 0`, params);
  saveDB();
  return findById(id);
}

function remove(id) {
  getDB().run(`UPDATE financial_records SET is_deleted = 1, updated_at = datetime('now') WHERE id = :id`, { ':id': id });
  saveDB();
}

function getTotals(filters = {}) {
  const db = getDB();
  const conditions = ['is_deleted = 0'];
  const params = {};
  if (filters.type)     { conditions.push('type = :type');         params[':type']     = filters.type; }
  if (filters.category) { conditions.push('category = :category'); params[':category'] = filters.category; }
  if (filters.dateFrom) { conditions.push('date >= :dateFrom');    params[':dateFrom'] = filters.dateFrom; }
  if (filters.dateTo)   { conditions.push('date <= :dateTo');      params[':dateTo']   = filters.dateTo; }
  return execQuery(db, `SELECT type, SUM(amount) as total FROM financial_records WHERE ${conditions.join(' AND ')} GROUP BY type`, params);
}

function getCategoryBreakdown(filters = {}) {
  const db = getDB();
  const conditions = ['is_deleted = 0'];
  const params = {};
  if (filters.dateFrom) { conditions.push('date >= :dateFrom'); params[':dateFrom'] = filters.dateFrom; }
  if (filters.dateTo)   { conditions.push('date <= :dateTo');   params[':dateTo']   = filters.dateTo; }
  return execQuery(db, `SELECT category, type, SUM(amount) as total, COUNT(*) as count FROM financial_records WHERE ${conditions.join(' AND ')} GROUP BY category, type ORDER BY total DESC`, params);
}

function getMonthlyTrends(year) {
  return execQuery(getDB(), `SELECT strftime('%m', date) as month, type, SUM(amount) as total FROM financial_records WHERE is_deleted = 0 AND strftime('%Y', date) = :year GROUP BY month, type ORDER BY month`, { ':year': String(year) });
}

function getWeeklyTrends() {
  return execQuery(getDB(), `SELECT strftime('%Y-W%W', date) as week, type, SUM(amount) as total FROM financial_records WHERE is_deleted = 0 GROUP BY week, type ORDER BY week DESC LIMIT 26`, {});
}

function getRecentActivity(limit = 10) {
  return execQuery(getDB(), `SELECT * FROM financial_records WHERE is_deleted = 0 ORDER BY created_at DESC LIMIT :limit`, { ':limit': limit });
}

module.exports = { findAll, findById, create, update, remove, getTotals, getCategoryBreakdown, getMonthlyTrends, getWeeklyTrends, getRecentActivity };