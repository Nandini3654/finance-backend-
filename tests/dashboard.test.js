// tests/dashboard.test.js
const request = require('supertest');
const path    = require('path');

process.env.DB_PATH  = path.join(__dirname, 'dashboard_test.db');
process.env.NODE_ENV = 'test';

const app = require('../src/app');

async function loginAs(email, password, role) {
  const name = email.split('@')[0];
  await request(app).post('/api/auth/register').send({ name, email, password, role });
  const res = await request(app).post('/api/auth/login').send({ email, password });
  return res.body.data?.token;
}

let adminToken, analystToken, viewerToken;

beforeAll(async () => {
  adminToken   = await loginAs('dash_admin@test.com',   'pass1234', 'admin');
  analystToken = await loginAs('dash_analyst@test.com', 'pass1234', 'analyst');
  viewerToken  = await loginAs('dash_viewer@test.com',  'pass1234', 'viewer');

  // seed a few records
  const records = [
    { amount: 3000, type: 'income',  category: 'Salary',     date: '2024-01-15' },
    { amount: 500,  type: 'expense', category: 'Rent',        date: '2024-01-20' },
    { amount: 200,  type: 'expense', category: 'Groceries',   date: '2024-02-05' },
    { amount: 1500, type: 'income',  category: 'Freelance',   date: '2024-02-10' },
  ];
  for (const r of records) {
    await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(r);
  }
});

afterAll(() => {
  const { getDB } = require('../src/config/database');
  getDB().close();
  const fs = require('fs');
  const dbPath = path.join(__dirname, 'dashboard_test.db');
  if (fs.existsSync(dbPath)) fs.unlinkSync(dbPath);
});

describe('GET /api/dashboard/summary', () => {
  it('analyst can access summary', async () => {
    const res = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${analystToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('totalIncome');
    expect(res.body.data).toHaveProperty('totalExpense');
    expect(res.body.data).toHaveProperty('netBalance');
    expect(res.body.data).toHaveProperty('categoryBreakdown');
    expect(res.body.data).toHaveProperty('recentActivity');
  });

  it('admin can access summary', async () => {
    const res = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
  });

  it('viewer CANNOT access summary', async () => {
    const res = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(res.status).toBe(403);
  });

  it('totals are numerically correct', async () => {
    const res = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${adminToken}`);
    const { totalIncome, totalExpense, netBalance } = res.body.data;
    expect(totalIncome).toBeGreaterThanOrEqual(4500);   // 3000 + 1500
    expect(totalExpense).toBeGreaterThanOrEqual(700);   // 500 + 200
    expect(netBalance).toBeCloseTo(totalIncome - totalExpense, 2);
  });
});

describe('GET /api/dashboard/trends/monthly', () => {
  it('returns 12 months of data for a given year', async () => {
    const res = await request(app)
      .get('/api/dashboard/trends/monthly?year=2024')
      .set('Authorization', `Bearer ${analystToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.trends).toHaveLength(12);
  });

  it('viewer CANNOT access monthly trends', async () => {
    const res = await request(app)
      .get('/api/dashboard/trends/monthly')
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(res.status).toBe(403);
  });
});

describe('GET /api/dashboard/trends/weekly', () => {
  it('returns weekly trend data', async () => {
    const res = await request(app)
      .get('/api/dashboard/trends/weekly')
      .set('Authorization', `Bearer ${analystToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data.trends)).toBe(true);
  });
});
