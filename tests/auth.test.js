// tests/auth.test.js
const request = require('supertest');
const path    = require('path');

process.env.DB_PATH = path.join(__dirname, 'test.db');
process.env.NODE_ENV = 'test';

const app = require('../src/app');

// ─── helpers ─────────────────────────────────────────────────────────────────

let adminToken, viewerToken;

async function registerAndLogin(email, password, role = 'viewer') {
  await request(app).post('/api/auth/register').send({
    name: email.split('@')[0],
    email,
    password,
    role,
  });
  const res = await request(app).post('/api/auth/login').send({ email, password });
  return res.body.data?.token;
}

// ─── setup / teardown ────────────────────────────────────────────────────────

beforeAll(async () => {
  adminToken  = await registerAndLogin('auth_admin@test.com',  'pass1234', 'admin');
  viewerToken = await registerAndLogin('auth_viewer@test.com', 'pass1234', 'viewer');
});

afterAll(() => {
  const { getDB } = require('../src/config/database');
  getDB().close();
  const fs = require('fs');
  if (fs.existsSync(path.join(__dirname, 'test.db'))) {
    fs.unlinkSync(path.join(__dirname, 'test.db'));
  }
});

// ─── tests ───────────────────────────────────────────────────────────────────

describe('POST /api/auth/register', () => {
  it('creates a new user and returns a token', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Test User',
      email: 'newuser@test.com',
      password: 'secret123',
    });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeDefined();
    expect(res.body.data.user.role).toBe('viewer');
  });

  it('rejects duplicate email', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Dup', email: 'dup@test.com', password: 'pass1234',
    });
    const res = await request(app).post('/api/auth/register').send({
      name: 'Dup2', email: 'dup@test.com', password: 'pass1234',
    });
    expect(res.status).toBe(409);
  });

  it('rejects missing name', async () => {
    const res = await request(app).post('/api/auth/register').send({
      email: 'noname@test.com', password: 'pass1234',
    });
    expect(res.status).toBe(422);
  });

  it('rejects short password', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Short', email: 'short@test.com', password: '123',
    });
    expect(res.status).toBe(422);
  });
});

describe('POST /api/auth/login', () => {
  it('returns token for valid credentials', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Login User', email: 'login@test.com', password: 'pass1234',
    });
    const res = await request(app).post('/api/auth/login').send({
      email: 'login@test.com', password: 'pass1234',
    });
    expect(res.status).toBe(200);
    expect(res.body.data.token).toBeDefined();
  });

  it('rejects wrong password', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'login@test.com', password: 'wrongpass',
    });
    expect(res.status).toBe(401);
  });

  it('rejects unknown email', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'nobody@test.com', password: 'pass1234',
    });
    expect(res.status).toBe(401);
  });
});

describe('GET /api/auth/me', () => {
  it('returns current user when authenticated', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.email).toBe('auth_viewer@test.com');
  });

  it('returns 401 without token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('returns 401 with invalid token', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer bad.token.here');
    expect(res.status).toBe(401);
  });
});
