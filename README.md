# Finance Data Processing and Access Control Backend

A clean, production-minded REST API for a finance dashboard system — featuring JWT authentication, role-based access control, financial record management, and aggregated dashboard analytics.

---

## Tech Stack

| Concern        | Choice                                                   |
|----------------|----------------------------------------------------------|
| Runtime        | Node.js                                                  |
| Framework      | Express.js                                               |
| Database       | SQLite via `better-sqlite3`                              |
| Auth           | JWT (`jsonwebtoken`) + `bcryptjs` for password hashing   |
| Validation     | `express-validator`                                      |
| Rate limiting  | `express-rate-limit`                                     |
| Testing        | Jest + Supertest                                         |

**Why SQLite?**  
Zero-config, self-contained, and more than sufficient for a dashboard backend at this scale. The same model layer would work with PostgreSQL by swapping the driver — the rest of the code stays untouched.

---

## Project Structure

```
finance-backend/
├── src/
│   ├── app.js                     # Express entry point
│   ├── config/
│   │   └── database.js            # DB init & connection
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── userController.js
│   │   ├── recordController.js
│   │   └── dashboardController.js
│   ├── middleware/
│   │   ├── auth.js                # authenticate + authorize
│   │   ├── validate.js            # express-validator wrapper
│   │   └── errorHandler.js        # central error handler
│   ├── models/
│   │   ├── userModel.js
│   │   └── recordModel.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── userRoutes.js
│   │   ├── recordRoutes.js
│   │   └── dashboardRoutes.js
│   ├── services/
│   │   └── dashboardService.js    # aggregation logic
│   └── utils/
│       └── seed.js                # demo data seeder
└── tests/
    ├── auth.test.js
    ├── records.test.js
    ├── dashboard.test.js
    └── users.test.js
```

---

## Quick Start

```bash
# 1. Clone and install
git clone <repo-url>
cd finance-backend
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env — at minimum change JWT_SECRET

# 3. Seed demo data (creates finance.db automatically)
npm run seed

# 4. Start the server
npm start        # production
npm run dev      # development with auto-reload (nodemon)
```

The server starts on `http://localhost:3000` by default.

---

## Demo Credentials (after seeding)

| Role     | Email               | Password    |
|----------|---------------------|-------------|
| Admin    | admin@demo.com      | admin123    |
| Analyst  | analyst@demo.com    | analyst123  |
| Viewer   | viewer@demo.com     | viewer123   |

---

## API Reference

All protected endpoints require:
```
Authorization: Bearer <token>
```

### Authentication

| Method | Endpoint           | Auth | Description              |
|--------|--------------------|------|--------------------------|
| POST   | /api/auth/register | —    | Register a new user      |
| POST   | /api/auth/login    | —    | Login, receive JWT token |
| GET    | /api/auth/me       | Any  | Get current user info    |

**POST /api/auth/register**
```json
{
  "name": "Alice",
  "email": "alice@example.com",
  "password": "secret123",
  "role": "viewer"           // optional: viewer | analyst | admin
}
```
Response `201`:
```json
{
  "success": true,
  "data": {
    "user": { "id": "...", "name": "Alice", "email": "...", "role": "viewer", "status": "active" },
    "token": "<jwt>"
  }
}
```

**POST /api/auth/login**
```json
{ "email": "alice@example.com", "password": "secret123" }
```

---

### Users  *(Admin only)*

| Method | Endpoint        | Description                         |
|--------|-----------------|-------------------------------------|
| GET    | /api/users      | List all users (`?status=active`)   |
| GET    | /api/users/:id  | Get a single user                   |
| PATCH  | /api/users/:id  | Update name / role / status         |
| DELETE | /api/users/:id  | Permanently delete a user           |

**PATCH /api/users/:id** — accepts any subset of:
```json
{ "name": "Bob", "role": "analyst", "status": "inactive" }
```

---

### Financial Records

| Method | Endpoint          | Roles allowed         | Description                     |
|--------|-------------------|-----------------------|---------------------------------|
| GET    | /api/records      | viewer, analyst, admin | List records (filterable)      |
| GET    | /api/records/:id  | viewer, analyst, admin | Get a single record            |
| POST   | /api/records      | analyst, admin        | Create a record                 |
| PATCH  | /api/records/:id  | analyst, admin        | Update a record                 |
| DELETE | /api/records/:id  | admin                 | Soft-delete a record            |

**POST /api/records**
```json
{
  "amount": 1500.00,
  "type": "income",
  "category": "Salary",
  "date": "2024-06-01",
  "notes": "June salary"
}
```

**GET /api/records — Query parameters**

| Param    | Example              | Description             |
|----------|----------------------|-------------------------|
| type     | `?type=expense`      | Filter by income/expense|
| category | `?category=Rent`     | Filter by category      |
| dateFrom | `?dateFrom=2024-01-01` | Start date (inclusive)|
| dateTo   | `?dateTo=2024-06-30` | End date (inclusive)    |
| page     | `?page=2`            | Pagination page         |
| limit    | `?limit=10`          | Items per page (max 100)|

Response includes a `pagination` object:
```json
{
  "success": true,
  "data": [...],
  "pagination": { "total": 42, "page": 1, "limit": 20, "pages": 3 }
}
```

---

### Dashboard  *(Analyst, Admin)*

| Method | Endpoint                         | Description               |
|--------|----------------------------------|---------------------------|
| GET    | /api/dashboard/summary           | Income, expense, balance, category breakdown, recent activity |
| GET    | /api/dashboard/trends/monthly    | 12-month income/expense trend (`?year=2024`) |
| GET    | /api/dashboard/trends/weekly     | Last 26 weeks of activity |

**GET /api/dashboard/summary** — optional filters: `dateFrom`, `dateTo`, `category`, `type`

Sample response:
```json
{
  "success": true,
  "data": {
    "totalIncome": 12500.00,
    "totalExpense": 4300.00,
    "netBalance": 8200.00,
    "categoryBreakdown": [
      { "category": "Salary", "type": "income", "total": 9000, "count": 3 },
      { "category": "Rent",   "type": "expense","total": 1500, "count": 3 }
    ],
    "recentActivity": [...]
  }
}
```

**GET /api/dashboard/trends/monthly?year=2024**
```json
{
  "success": true,
  "data": {
    "year": 2024,
    "trends": [
      { "month": "2024-01", "income": 3000, "expense": 500, "net": 2500 },
      ...12 entries
    ]
  }
}
```

---

## Role-Based Access Control

| Action                       | Viewer | Analyst | Admin |
|------------------------------|:------:|:-------:|:-----:|
| View records                 | ✅     | ✅      | ✅    |
| Create / update records      | ❌     | ✅      | ✅    |
| Delete records (soft)        | ❌     | ❌      | ✅    |
| View dashboard & trends      | ❌     | ✅      | ✅    |
| Manage users                 | ❌     | ❌      | ✅    |

Access control is enforced at the middleware level using the `authorize(...roles)` middleware, applied per-route before any business logic executes.

---

## Running Tests

```bash
npm test                  # run all test suites
npm run test:coverage     # run with coverage report
```

Tests use isolated in-memory SQLite files that are deleted after each suite. Each suite covers: happy paths, permission boundaries, validation errors, and edge cases (404s, duplicate emails, self-deletion guard, etc.).

---

## Error Handling

All errors return a consistent shape:
```json
{ "success": false, "error": "Human-readable message." }
```

Validation failures (422) include a `details` array:
```json
{
  "success": false,
  "error": "Validation failed.",
  "details": [
    { "field": "amount", "message": "Amount must be a positive number." }
  ]
}
```

HTTP status codes used:
- `200` OK, `201` Created
- `400` Bad request (e.g. deleting own account)
- `401` Unauthenticated
- `403` Forbidden (wrong role)
- `404` Not found
- `409` Conflict (duplicate email)
- `422` Validation error
- `429` Rate limit exceeded
- `500` Internal server error

---

## Design Decisions & Assumptions

1. **Soft delete on records** — deleted records are hidden from all queries but remain in the DB, preserving data integrity for audit purposes.

2. **Role assignment at registration** — for simplicity, the `role` field can be supplied on registration. In a real system, the first admin would be seeded, and role assignment would be admin-only.

3. **Dashboard access for analysts, not viewers** — viewers are assumed to be read-only consumers of raw data (e.g. exporters). Aggregated insights are analyst-level work.

4. **No soft-delete on users** — users are hard-deleted. Alternatively, the admin can set `status: inactive` which immediately blocks the user's JWT at the `authenticate` middleware level without deleting their data.

5. **Passwords never returned** — the `password` field is stripped from every user object before it leaves the model layer.

6. **Rate limiting** — 200 requests per 15-minute window per IP, applied globally. Could be tightened on auth endpoints.

7. **JWT payload** — contains only `{ id, role }`. Role is re-verified against the DB on every request so a role change takes immediate effect without waiting for token expiry.

---

## Optional Enhancements Included

- ✅ JWT authentication
- ✅ Pagination with metadata
- ✅ Soft delete for records
- ✅ Rate limiting
- ✅ Integration tests (Jest + Supertest)
- ✅ Input validation with structured error responses
- ✅ Seed script for demo data
