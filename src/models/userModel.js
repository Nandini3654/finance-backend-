// src/models/userModel.js
const { getDB } = require('../config/database');
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');

const SALT_ROUNDS = 10;

// ─── helpers ────────────────────────────────────────────────────────────────

function strip(user) {
  if (!user) return null;
  const { password, ...safe } = user;
  return safe;
}

// ─── queries ────────────────────────────────────────────────────────────────

function findAll({ status } = {}) {
  const db = getDB();
  if (status) {
    return db.prepare('SELECT * FROM users WHERE status = ?').all(status).map(strip);
  }
  return db.prepare('SELECT * FROM users').all().map(strip);
}

function findById(id) {
  const db = getDB();
  return strip(db.prepare('SELECT * FROM users WHERE id = ?').get(id));
}

function findByIdWithPassword(id) {
  return getDB().prepare('SELECT * FROM users WHERE id = ?').get(id);
}

function findByEmail(email) {
  return getDB().prepare('SELECT * FROM users WHERE email = ?').get(email);
}

async function create({ name, email, password, role = 'viewer' }) {
  const db = getDB();
  const id = uuidv4();
  const hash = await bcrypt.hash(password, SALT_ROUNDS);

  db.prepare(`
    INSERT INTO users (id, name, email, password, role)
    VALUES (?, ?, ?, ?, ?)
  `).run(id, name, email, hash, role);

  return findById(id);
}

function update(id, fields) {
  const db = getDB();
  const allowed = ['name', 'role', 'status'];
  const updates = Object.entries(fields).filter(([k]) => allowed.includes(k));
  if (!updates.length) return findById(id);

  const setClause = updates.map(([k]) => `${k} = ?`).join(', ');
  const values = updates.map(([, v]) => v);

  db.prepare(`
    UPDATE users SET ${setClause}, updated_at = datetime('now') WHERE id = ?
  `).run(...values, id);

  return findById(id);
}

function remove(id) {
  return getDB().prepare('DELETE FROM users WHERE id = ?').run(id);
}

async function verifyPassword(plaintext, hash) {
  return bcrypt.compare(plaintext, hash);
}

module.exports = {
  findAll,
  findById,
  findByIdWithPassword,
  findByEmail,
  create,
  update,
  remove,
  verifyPassword,
};
