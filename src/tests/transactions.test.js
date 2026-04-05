const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../app');
const User = require('../models/User');
const Transaction = require('../models/Transaction');

let mongod;
let adminToken, analystToken, viewerToken;

const registerAndLogin = async (name, email, role) => {
  const res = await request(app).post('/api/auth/register').send({
    name, email, password: 'password123', role,
  });
  return res.body.data.token;
};

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  process.env.JWT_SECRET = 'test_secret';

  adminToken = await registerAndLogin('Admin', 'admin@test.com', 'admin');
  analystToken = await registerAndLogin('Analyst', 'analyst@test.com', 'analyst');
  viewerToken = await registerAndLogin('Viewer', 'viewer@test.com', 'viewer');
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  await mongod.stop();
});

afterEach(async () => {
  await Transaction.deleteMany();
});

const sampleTransaction = {
  amount: 5000,
  type: 'income',
  category: 'salary',
  date: '2024-06-01',
  notes: 'Monthly salary',
};

describe('POST /api/transactions', () => {
  it('analyst can create a transaction', async () => {
    const res = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${analystToken}`)
      .send(sampleTransaction);

    expect(res.statusCode).toBe(201);
    expect(res.body.data.transaction.amount).toBe(5000);
  });

  it('admin can create a transaction', async () => {
    const res = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleTransaction);

    expect(res.statusCode).toBe(201);
  });

  it('viewer cannot create a transaction', async () => {
    const res = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${viewerToken}`)
      .send(sampleTransaction);

    expect(res.statusCode).toBe(403);
  });

  it('should fail with invalid amount', async () => {
    const res = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...sampleTransaction, amount: -100 });

    expect(res.statusCode).toBe(400);
  });

  it('should fail with invalid type', async () => {
    const res = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...sampleTransaction, type: 'unknown' });

    expect(res.statusCode).toBe(400);
  });
});

describe('GET /api/transactions', () => {
  beforeEach(async () => {
    await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleTransaction);
  });

  it('viewer can read transactions', async () => {
    const res = await request(app)
      .get('/api/transactions')
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.data.transactions.length).toBeGreaterThan(0);
  });

  it('supports filtering by type', async () => {
    const res = await request(app)
      .get('/api/transactions?type=income')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    res.body.data.transactions.forEach(t => expect(t.type).toBe('income'));
  });

  it('supports filtering by category', async () => {
    const res = await request(app)
      .get('/api/transactions?category=salary')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    res.body.data.transactions.forEach(t => expect(t.category).toBe('salary'));
  });
});

describe('DELETE /api/transactions/:id (soft delete)', () => {
  it('admin can soft delete a transaction', async () => {
    const create = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleTransaction);

    const id = create.body.data.transaction._id;

    const del = await request(app)
      .delete(`/api/transactions/${id}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(del.statusCode).toBe(200);

    // Verify it no longer appears in GET
    const getAll = await request(app)
      .get('/api/transactions')
      .set('Authorization', `Bearer ${adminToken}`);

    const ids = getAll.body.data.transactions.map(t => t._id);
    expect(ids).not.toContain(id);
  });

  it('viewer cannot delete a transaction', async () => {
    const create = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleTransaction);

    const id = create.body.data.transaction._id;

    const del = await request(app)
      .delete(`/api/transactions/${id}`)
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(del.statusCode).toBe(403);
  });
});
