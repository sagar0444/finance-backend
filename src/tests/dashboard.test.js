const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../app');

let mongod;
let adminToken, analystToken, viewerToken;

const registerAndLogin = async (name, email, role) => {
  const res = await request(app).post('/api/auth/register').send({
    name, email, password: 'password123', role,
  });
  return res.body.data.token;
};

const seedTransactions = async (token) => {
  await request(app).post('/api/transactions').set('Authorization', `Bearer ${token}`)
    .send({ amount: 5000, type: 'income', category: 'salary', date: '2024-06-01' });
  await request(app).post('/api/transactions').set('Authorization', `Bearer ${token}`)
    .send({ amount: 1200, type: 'expense', category: 'food', date: '2024-06-10' });
  await request(app).post('/api/transactions').set('Authorization', `Bearer ${token}`)
    .send({ amount: 800, type: 'expense', category: 'transport', date: '2024-06-15' });
};

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  process.env.JWT_SECRET = 'test_secret';

  adminToken = await registerAndLogin('Admin', 'admin@dash.com', 'admin');
  analystToken = await registerAndLogin('Analyst', 'analyst@dash.com', 'analyst');
  viewerToken = await registerAndLogin('Viewer', 'viewer@dash.com', 'viewer');

  await seedTransactions(adminToken);
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  await mongod.stop();
});

describe('GET /api/dashboard/summary', () => {
  it('analyst can access summary', async () => {
    const res = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${analystToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.data.summary.totalIncome).toBe(5000);
    expect(res.body.data.summary.totalExpenses).toBe(2000);
    expect(res.body.data.summary.netBalance).toBe(3000);
  });

  it('viewer cannot access summary', async () => {
    const res = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(res.statusCode).toBe(403);
  });
});

describe('GET /api/dashboard/category-breakdown', () => {
  it('returns category totals', async () => {
    const res = await request(app)
      .get('/api/dashboard/category-breakdown')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body.data.breakdown)).toBe(true);
    expect(res.body.data.breakdown.length).toBeGreaterThan(0);
  });
});

describe('GET /api/dashboard/monthly-trends', () => {
  it('returns 12 months of trends', async () => {
    const res = await request(app)
      .get('/api/dashboard/monthly-trends?year=2024')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.data.trends.length).toBe(12);
    expect(res.body.data.year).toBe(2024);
  });
});

describe('GET /api/dashboard/recent', () => {
  it('viewer can access recent activity', async () => {
    const res = await request(app)
      .get('/api/dashboard/recent')
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body.data.recent)).toBe(true);
  });
});
