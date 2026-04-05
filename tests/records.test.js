// tests/records.test.js
const request = require('supertest');
const path    = require('path');

process.env.DB_PATH  = path.join(__dirname, 'records_test.db');
process.env.NODE_ENV = 'test';

const app = require('../src/app');

// ─── helpers ─────────────────────────────────────────────────────────────────

async function loginAs(email, password, role) {
  const name = email.split('@')[0];
  await request(app).post('/api/auth/register').send({ name, email, password, role });
  const res = await request(app).post('/api/auth/login').send({ email, password });
  return res.body.data?.token;
}

const sampleRecord = {
  amount: 1500,
  type: 'income',
  category: 'Salary',
  date: '2024-06-01',
  notes: 'June salary',
};

let adminToken, analystToken, viewerToken;

beforeAll(async () => {
  adminToken   = await loginAs('rec_admin@test.com',   'pass1234', 'admin');
  analystToken = await loginAs('rec_analyst@test.com', 'pass1234', 'analyst');
  viewerToken  = await loginAs('rec_viewer@test.com',  'pass1234', 'viewer');
});

afterAll(() => {
  const { getDB } = require('../src/config/database');
  getDB().close();
  const fs = require('fs');
  const dbPath = path.join(__dirname, 'records_test.db');
  if (fs.existsSync(dbPath)) fs.unlinkSync(dbPath);
});

// ─── create ──────────────────────────────────────────────────────────────────

describe('POST /api/records', () => {
  it('admin can create a record', async () => {
    const res = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleRecord);
    expect(res.status).toBe(201);
    expect(res.body.data.amount).toBe(1500);
  });

  it('analyst can create a record', async () => {
    const res = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${analystToken}`)
      .send({ ...sampleRecord, amount: 200, type: 'expense', category: 'Groceries' });
    expect(res.status).toBe(201);
  });

  it('viewer CANNOT create a record', async () => {
    const res = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${viewerToken}`)
      .send(sampleRecord);
    expect(res.status).toBe(403);
  });

  it('rejects negative amount', async () => {
    const res = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...sampleRecord, amount: -100 });
    expect(res.status).toBe(422);
  });

  it('rejects invalid type', async () => {
    const res = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...sampleRecord, type: 'transfer' });
    expect(res.status).toBe(422);
  });

  it('rejects invalid date format', async () => {
    const res = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...sampleRecord, date: '01-06-2024' });
    expect(res.status).toBe(422);
  });
});

// ─── read ────────────────────────────────────────────────────────────────────

describe('GET /api/records', () => {
  it('viewer can list records', async () => {
    const res = await request(app)
      .get('/api/records')
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.pagination).toBeDefined();
  });

  it('supports type filter', async () => {
    const res = await request(app)
      .get('/api/records?type=income')
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(res.status).toBe(200);
    res.body.data.forEach((r) => expect(r.type).toBe('income'));
  });

  it('supports pagination', async () => {
    const res = await request(app)
      .get('/api/records?page=1&limit=1')
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeLessThanOrEqual(1);
  });

  it('returns 401 without token', async () => {
    const res = await request(app).get('/api/records');
    expect(res.status).toBe(401);
  });
});

// ─── update ──────────────────────────────────────────────────────────────────

describe('PATCH /api/records/:id', () => {
  let recordId;

  beforeAll(async () => {
    const res = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...sampleRecord, amount: 999 });
    recordId = res.body.data.id;
  });

  it('analyst can update a record', async () => {
    const res = await request(app)
      .patch(`/api/records/${recordId}`)
      .set('Authorization', `Bearer ${analystToken}`)
      .send({ amount: 1200 });
    expect(res.status).toBe(200);
    expect(res.body.data.amount).toBe(1200);
  });

  it('viewer CANNOT update a record', async () => {
    const res = await request(app)
      .patch(`/api/records/${recordId}`)
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({ amount: 500 });
    expect(res.status).toBe(403);
  });

  it('returns 404 for non-existent record', async () => {
    const { v4: uuidv4 } = require('uuid');
    const res = await request(app)
      .patch(`/api/records/${uuidv4()}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ amount: 100 });
    expect(res.status).toBe(404);
  });
});

// ─── delete ──────────────────────────────────────────────────────────────────

describe('DELETE /api/records/:id', () => {
  let recordId;

  beforeAll(async () => {
    const res = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...sampleRecord, amount: 777 });
    recordId = res.body.data.id;
  });

  it('analyst CANNOT delete a record', async () => {
    const res = await request(app)
      .delete(`/api/records/${recordId}`)
      .set('Authorization', `Bearer ${analystToken}`);
    expect(res.status).toBe(403);
  });

  it('admin can soft-delete a record', async () => {
    const res = await request(app)
      .delete(`/api/records/${recordId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
  });

  it('soft-deleted record is not returned in list', async () => {
    const res = await request(app)
      .get('/api/records')
      .set('Authorization', `Bearer ${viewerToken}`);
    const ids = res.body.data.map((r) => r.id);
    expect(ids).not.toContain(recordId);
  });
});
