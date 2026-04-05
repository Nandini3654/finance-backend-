// tests/users.test.js
const request = require('supertest');
const path    = require('path');

process.env.DB_PATH  = path.join(__dirname, 'users_test.db');
process.env.NODE_ENV = 'test';

const app = require('../src/app');

async function loginAs(email, password, role) {
  const name = email.split('@')[0];
  await request(app).post('/api/auth/register').send({ name, email, password, role });
  const res = await request(app).post('/api/auth/login').send({ email, password });
  return res.body.data;
}

let adminToken, analystToken, viewerToken;
let viewerUserId;

beforeAll(async () => {
  const admin   = await loginAs('usr_admin@test.com',   'pass1234', 'admin');
  const analyst = await loginAs('usr_analyst@test.com', 'pass1234', 'analyst');
  const viewer  = await loginAs('usr_viewer@test.com',  'pass1234', 'viewer');

  adminToken   = admin.token;
  analystToken = analyst.token;
  viewerToken  = viewer.token;
  viewerUserId = viewer.user.id;
});

afterAll(() => {
  const { getDB } = require('../src/config/database');
  getDB().close();
  const fs = require('fs');
  const dbPath = path.join(__dirname, 'users_test.db');
  if (fs.existsSync(dbPath)) fs.unlinkSync(dbPath);
});

describe('GET /api/users', () => {
  it('admin can list users', async () => {
    const res = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('analyst CANNOT list users', async () => {
    const res = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${analystToken}`);
    expect(res.status).toBe(403);
  });

  it('viewer CANNOT list users', async () => {
    const res = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(res.status).toBe(403);
  });
});

describe('PATCH /api/users/:id', () => {
  it('admin can update user role', async () => {
    const res = await request(app)
      .patch(`/api/users/${viewerUserId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'analyst' });
    expect(res.status).toBe(200);
    expect(res.body.data.role).toBe('analyst');
  });

  it('admin can deactivate a user', async () => {
    const res = await request(app)
      .patch(`/api/users/${viewerUserId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'inactive' });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('inactive');
  });

  it('returns 404 for non-existent user', async () => {
    const { v4: uuidv4 } = require('uuid');
    const res = await request(app)
      .patch(`/api/users/${uuidv4()}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'viewer' });
    expect(res.status).toBe(404);
  });
});

describe('DELETE /api/users/:id', () => {
  it('admin can delete a user', async () => {
    const newUser = await loginAs('todelete@test.com', 'pass1234', 'viewer');
    const res = await request(app)
      .delete(`/api/users/${newUser.user.id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
  });

  it('admin CANNOT delete themselves', async () => {
    // get admin's own id from /me
    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${adminToken}`);
    const adminId = me.body.data.id;

    const res = await request(app)
      .delete(`/api/users/${adminId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(400);
  });
});
