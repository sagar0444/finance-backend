# Finance Data Processing and Access Control Backend

A production-ready REST API backend for a finance dashboard system, built with **Node.js**, **Express**, and **MongoDB**. Supports role-based access control, financial record management, dashboard analytics, JWT authentication, rate limiting, soft deletes, pagination, and automated tests.

---

## Table of Contents

- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Setup & Installation](#setup--installation)
- [Environment Variables](#environment-variables)
- [Running the Server](#running-the-server)
- [Running Tests](#running-tests)
- [Roles & Permissions](#roles--permissions)
- [API Reference](#api-reference)
  - [Auth](#auth-endpoints)
  - [Users](#user-endpoints-admin-only)
  - [Transactions](#transaction-endpoints)
  - [Dashboard](#dashboard-endpoints)
- [Data Models](#data-models)
- [Assumptions & Design Decisions](#assumptions--design-decisions)
- [Optional Enhancements Included](#optional-enhancements-included)

---

## Tech Stack

| Layer        | Technology                  |
|--------------|-----------------------------|
| Runtime      | Node.js                     |
| Framework    | Express.js                  |
| Database     | MongoDB via Mongoose ODM    |
| Auth         | JSON Web Tokens (JWT)       |
| Validation   | express-validator           |
| Testing      | Jest + Supertest            |
| Rate Limiting| express-rate-limit          |

---

## Project Structure

```
finance-backend/
├── src/
│   ├── app.js                  # Express app entry point
│   ├── config/
│   │   └── db.js               # MongoDB connection
│   ├── controllers/
│   │   ├── authController.js   # Register, login, me
│   │   ├── userController.js   # CRUD for users
│   │   ├── transactionController.js
│   │   └── dashboardController.js
│   ├── middleware/
│   │   ├── auth.js             # JWT authentication + role authorization
│   │   ├── errorHandler.js     # Global error handler + 404
│   │   └── validate.js         # express-validator result handler
│   ├── models/
│   │   ├── User.js
│   │   └── Transaction.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── userRoutes.js
│   │   ├── transactionRoutes.js
│   │   └── dashboardRoutes.js
│   └── tests/
│       ├── auth.test.js
│       ├── transactions.test.js
│       └── dashboard.test.js
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## Setup & Installation

### Prerequisites

- Node.js v18 or higher
- MongoDB running locally (or a MongoDB Atlas URI)

### Steps

```bash
# 1. Clone the repository
git clone <your-repo-url>
cd finance-backend

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env
# Edit .env with your actual values

# 4. Start the server
npm run dev
```

---

## Environment Variables

Create a `.env` file from `.env.example`:

```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/finance_db
JWT_SECRET=your_super_secret_key_change_this
JWT_EXPIRES_IN=7d
NODE_ENV=development
```

---

## Running the Server

```bash
# Development (with auto-restart)
npm run dev

# Production
npm start
```

Server runs at: `http://localhost:3000`

Health check: `GET http://localhost:3000/health`

---

## Running Tests

Tests use an in-memory MongoDB instance (no real DB needed).

```bash
npm test
```

Tests cover:
- User registration and login validation
- JWT token authentication
- Role-based access control enforcement
- Transaction CRUD operations
- Soft delete behavior
- Dashboard summary accuracy
- Filter and pagination logic

---

## Roles & Permissions

| Action                        | Viewer | Analyst | Admin |
|-------------------------------|--------|---------|-------|
| Register / Login              | ✅     | ✅      | ✅    |
| View own profile              | ✅     | ✅      | ✅    |
| View transactions             | ✅     | ✅      | ✅    |
| View recent activity          | ✅     | ✅      | ✅    |
| Create transactions           | ❌     | ✅      | ✅    |
| Update transactions           | ❌     | ✅      | ✅    |
| Delete transactions (soft)    | ❌     | ❌      | ✅    |
| View dashboard summary        | ❌     | ✅      | ✅    |
| View category breakdown       | ❌     | ✅      | ✅    |
| View monthly trends           | ❌     | ✅      | ✅    |
| Manage users (CRUD)           | ❌     | ❌      | ✅    |

---

## API Reference

All protected routes require the header:
```
Authorization: Bearer <your_jwt_token>
```

---

### Auth Endpoints

#### Register a new user
```
POST /api/auth/register
```
**Body:**
```json
{
  "name": "Sagar Sharma",
  "email": "sagar@example.com",
  "password": "password123",
  "role": "analyst"
}
```
**Response:** `201 Created`
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "user": { "_id": "...", "name": "Sagar Sharma", "email": "...", "role": "analyst" },
    "token": "<jwt_token>"
  }
}
```

---

#### Login
```
POST /api/auth/login
```
**Body:**
```json
{
  "email": "sagar@example.com",
  "password": "password123"
}
```
**Response:** `200 OK` with token.

---

#### Get current user
```
GET /api/auth/me
```
🔒 Requires authentication.

---

### User Endpoints (Admin Only)

#### List all users
```
GET /api/users?role=analyst&status=active&page=1&limit=10
```

#### Get user by ID
```
GET /api/users/:id
```

#### Update user
```
PUT /api/users/:id
```
**Body (any of):**
```json
{
  "name": "New Name",
  "role": "analyst",
  "status": "inactive"
}
```

#### Delete user
```
DELETE /api/users/:id
```

---

### Transaction Endpoints

#### List transactions (with filters + pagination)
```
GET /api/transactions?type=income&category=salary&startDate=2024-01-01&endDate=2024-12-31&page=1&limit=10
```
🔒 Viewer, Analyst, Admin

#### Get transaction by ID
```
GET /api/transactions/:id
```
🔒 Viewer, Analyst, Admin

#### Create transaction
```
POST /api/transactions
```
🔒 Analyst, Admin

**Body:**
```json
{
  "amount": 5000,
  "type": "income",
  "category": "salary",
  "date": "2024-06-01",
  "notes": "June salary"
}
```

**Valid categories:** `salary`, `freelance`, `investment`, `rental`, `food`, `transport`, `utilities`, `healthcare`, `entertainment`, `education`, `shopping`, `other`

#### Update transaction
```
PUT /api/transactions/:id
```
🔒 Analyst, Admin

#### Delete transaction (soft delete)
```
DELETE /api/transactions/:id
```
🔒 Admin only. Sets `isDeleted: true` — data is preserved in DB.

---

### Dashboard Endpoints

#### Financial Summary
```
GET /api/dashboard/summary?startDate=2024-01-01&endDate=2024-12-31
```
🔒 Analyst, Admin

**Response:**
```json
{
  "success": true,
  "data": {
    "summary": {
      "totalIncome": 50000,
      "totalExpenses": 20000,
      "netBalance": 30000,
      "totalTransactions": 15
    }
  }
}
```

#### Category Breakdown
```
GET /api/dashboard/category-breakdown
```
🔒 Analyst, Admin — Returns totals grouped by category and type.

#### Monthly Trends
```
GET /api/dashboard/monthly-trends?year=2024
```
🔒 Analyst, Admin — Returns income, expense, and net for all 12 months.

**Response:**
```json
{
  "data": {
    "year": 2024,
    "trends": [
      { "month": "Jan", "income": 5000, "expense": 1500, "net": 3500 },
      ...
    ]
  }
}
```

#### Recent Activity
```
GET /api/dashboard/recent?limit=5
```
🔒 Viewer, Analyst, Admin — Returns the latest N transactions.

---

## Data Models

### User
```
name        String   required
email       String   required, unique
password    String   hashed with bcrypt (never returned in responses)
role        Enum     viewer | analyst | admin  (default: viewer)
status      Enum     active | inactive         (default: active)
createdAt   Date
updatedAt   Date
```

### Transaction
```
amount      Number   required, > 0
type        Enum     income | expense
category    Enum     salary | food | transport | ... (12 values)
date        Date     required
notes       String   max 500 chars
createdBy   ObjectId ref: User
isDeleted   Boolean  default: false (soft delete flag)
createdAt   Date
updatedAt   Date
```

---

## Assumptions & Design Decisions

1. **Role assignment on register**: Any role can be assigned at registration time for testing convenience. In production, this would be restricted so only admins can assign elevated roles.

2. **Soft delete for transactions**: Instead of permanent deletion, transactions are flagged `isDeleted: true`. This preserves financial audit history, which is important in real finance systems. Deleted records are automatically excluded from all queries via a Mongoose pre-hook.

3. **Predefined categories**: A fixed enum of categories was chosen to ensure consistent aggregation in dashboard queries. The `other` category handles edge cases.

4. **JWT expiry**: Tokens expire in 7 days by default. This is configurable via `JWT_EXPIRES_IN` in `.env`.

5. **Rate limiting**: 100 requests per 15 minutes per IP is applied to all `/api/*` routes to protect against abuse.

6. **Analyst write access**: Analysts can create and update transactions (not delete). This reflects a real-world scenario where analysts input data but only admins have destructive permissions.

7. **Viewer dashboard access**: Viewers can only see recent activity, not aggregated summaries — to limit sensitive financial intelligence to higher roles.

8. **In-memory DB for tests**: Tests use `mongodb-memory-server`, meaning no external DB setup is needed to run tests.

---

## Optional Enhancements Included

- ✅ JWT Authentication
- ✅ Pagination for record listing
- ✅ Soft delete for transactions
- ✅ Rate limiting (100 req / 15 min)
- ✅ Unit + integration tests (Jest + Supertest)
- ✅ Comprehensive API documentation (this README)
- ✅ Input validation with descriptive error messages
- ✅ Global error handler with environment-aware stack traces
