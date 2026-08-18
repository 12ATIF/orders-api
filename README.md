# Order Management REST API

A production-ready REST API for an Order Management System built with **Node.js**, **Express.js**, and **MySQL 8+**.

---

## 1. Project Overview

This API provides full order lifecycle management including:
- **Authentication** with JWT and bcrypt password hashing
- **Product** management with stock tracking
- **Order** creation with atomic transactions, stock validation, and price snapshots
- **Order status** transitions with business rule enforcement
- **Order cancellation** with automatic stock restoration

---

## 2. Architecture

```
Client
  ↓
Middleware   (helmet, cors, rate-limit, body-limit, auth, validate, error)
  ↓
Router       (routing only — no SQL, no business logic)
  ↓
Controller   (req/res handling — no SQL, no business logic)
  ↓
Service      (business logic, transactions, orchestration)
  ↓
Repository   (all SQL queries, parameterized, no HTTP logic)
  ↓
MySQL 8+     (InnoDB, connection pool)
```

---

## 3. Project Structure

```
backend/
├── src/
│   ├── app.js                  # Express app setup
│   ├── server.js               # Entry point
│   ├── config/
│   │   └── database.js         # MySQL connection pool
│   ├── routes/
│   │   ├── index.js            # Root router
│   │   ├── auth.routes.js
│   │   ├── product.routes.js
│   │   └── order.routes.js
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   ├── product.controller.js
│   │   └── order.controller.js
│   ├── services/
│   │   ├── auth.service.js
│   │   ├── product.service.js
│   │   └── order.service.js
│   ├── repositories/
│   │   ├── user.repository.js
│   │   ├── product.repository.js
│   │   └── order.repository.js
│   ├── middlewares/
│   │   ├── auth.middleware.js
│   │   ├── error.middleware.js
│   │   ├── notFound.middleware.js
│   │   └── validate.middleware.js
│   ├── validations/
│   │   ├── auth.validation.js
│   │   ├── product.validation.js
│   │   ├── order.validation.js
│   │   └── param.validation.js
│   └── utils/
│       ├── AppError.js
│       ├── response.js
│       └── orderNumber.js
├── database/
│   ├── schema.sql
│   └── seed.sql
├── .env
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## 4. Installation

```bash
# Clone / navigate to the backend directory
cd backend

# Install dependencies
npm install
```

---

## 5. Environment Setup

```bash
# Copy the example file
cp .env.example .env
```

Edit `.env`:

```env
PORT=3000
NODE_ENV=development

DB_HOST=sakura.proxy.rlwy.net
DB_PORT=15657
DB_NAME=railway
DB_USER=root
DB_PASSWORD=your_db_password

JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRES_IN=7d
```

> ⚠️ **Never commit `.env` to version control.**

---

## 6. Database Setup

### Import Schema

```bash
mysql -h sakura.proxy.rlwy.net -u root -pYOUR_PASSWORD --port 15657 --protocol=TCP railway < database/schema.sql
```

### Import Seed Data

> ⚠️ The seed file contains **placeholder** bcrypt hashes. Run the seeder script below for valid hashes, or register via the API.

```bash
mysql -h sakura.proxy.rlwy.net -u root -pYOUR_PASSWORD --port 15657 --protocol=TCP railway < database/seed.sql
```

---

## 7. Run Project

```bash
# Development (with auto-reload)
npm run dev

# Production
npm start
```

Server will start at: `http://localhost:3000`

Health check: `GET http://localhost:3000/health`

---

## 8. API Endpoints

### Authentication

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/v1/auth/register` | ❌ | Register new user |
| POST | `/api/v1/auth/login` | ❌ | Login, returns JWT |
| GET | `/api/v1/auth/me` | ✅ | Get own profile |

### Products

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/v1/products` | ❌ | List products (pagination + search) |
| GET | `/api/v1/products/:id` | ❌ | Get product detail |
| POST | `/api/v1/products` | ✅ | Create product |
| PUT | `/api/v1/products/:id` | ✅ | Full update product |
| PATCH | `/api/v1/products/:id` | ✅ | Partial update product |
| DELETE | `/api/v1/products/:id` | ✅ | Delete product |

### Orders

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/v1/orders` | ✅ | Get own orders (pagination + status filter) |
| GET | `/api/v1/orders/:id` | ✅ | Get order detail (ownership enforced) |
| POST | `/api/v1/orders` | ✅ | Create order (atomic transaction) |
| PATCH | `/api/v1/orders/:id/status` | ✅ | Update order status |
| DELETE | `/api/v1/orders/:id` | ✅ | Cancel order (restores stock) |

---

## 9. Authentication

```
POST /api/v1/auth/register
→ Hash password (bcrypt, 12 rounds)
→ Store user
→ Return JWT

POST /api/v1/auth/login
→ Fetch user by email
→ Compare bcrypt hash
→ Return JWT

Authorization: Bearer <JWT>
→ Read header
→ Verify JWT signature
→ Check expiration
→ Set req.user
→ next()
```

**JWT Payload** (no sensitive data):
```json
{ "id": 1, "name": "John", "email": "john@example.com" }
```

---

## 10. Authorization

No `role` column exists in the database schema.

> **[ASSUMPTION]** All authenticated users have equal access to product management.
> Authorization is **ownership-based** for orders: users can only view, update, or cancel their own orders.

| Action | Rule |
|--------|------|
| View own orders | `order.user_id === req.user.id` |
| Update own order status | `order.user_id === req.user.id` |
| Cancel own order | `order.user_id === req.user.id` |

- `401` — Not authenticated
- `403` — Authenticated but accessing another user's resource

---

## 11. Business Logic

### Create Order (Atomic Transaction)

```
1.  Validate items array (no duplicate product_ids)
2.  BEGIN TRANSACTION
3.  For each item:
    a. SELECT product FOR UPDATE (row lock)
    b. Validate product exists → 404 if not
    c. Validate stock >= quantity → 400 if insufficient
    d. Snapshot price (order_items.price = products.price at time of order)
    e. Calculate subtotal = price × quantity
4.  Sum all subtotals → total_amount
5.  Generate unique order_number (ORD-YYYYMMDD-XXXXX)
6.  INSERT orders
7.  INSERT order_items (bulk)
8.  Decrement stock for each product
9.  COMMIT
10. On any error → ROLLBACK
```

### Cancel Order

```
1. Verify order ownership
2. Verify status === 'pending' (only pending orders can be cancelled)
3. BEGIN TRANSACTION
4. For each order_item → increment product.stock
5. UPDATE order.status = 'cancelled'
6. COMMIT
7. On error → ROLLBACK
```

### Status Transitions

```
pending    → processing | cancelled
processing → completed  | cancelled
completed  → (terminal)
cancelled  → (terminal)
```

---

## 12. Transactions

All multi-step operations use MySQL InnoDB transactions:

```javascript
const conn = await pool.getConnection();
try {
    await conn.beginTransaction();
    // ... operations
    await conn.commit();
} catch (error) {
    await conn.rollback();
    throw error;
} finally {
    conn.release(); // Always release connection back to pool
}
```

`FOR UPDATE` is used on product rows during order creation to prevent race conditions on stock.

---

## 13. Security

| Feature | Implementation |
|---------|----------------|
| Helmet | HTTP security headers |
| CORS | Configurable origin |
| Rate Limiting | 200 req/15min global, 20 req/15min auth |
| Body Limit | 10kb max |
| Password Hashing | bcrypt, 12 rounds |
| JWT | Signed, expirable, no sensitive payload |
| Parameterized Queries | All SQL uses `?` placeholders |
| Input Validation | express-validator on all inputs |
| Error Handling | Centralized, no stack trace in production |
| No Data Leaks | password/hash never in response |

---

## 14. Error Response Format

```json
{
  "success": false,
  "message": "Human readable message.",
  "error": {
    "code": "MACHINE_READABLE_CODE"
  }
}
```

Success format:
```json
{
  "success": true,
  "message": "Operation successful.",
  "data": {}
}
```

---

## 15. Testing with Postman

### Step 1: Register
```
POST http://localhost:3000/api/v1/auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "Password123"
}
```

### Step 2: Login and Copy Token
```
POST http://localhost:3000/api/v1/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "Password123"
}
```
> Copy the `token` from the response.

### Step 3: Use Token in Headers
```
Authorization: Bearer <your_token_here>
```

### Step 4: Create an Order
```
POST http://localhost:3000/api/v1/orders
Authorization: Bearer <token>
Content-Type: application/json

{
  "items": [
    { "product_id": 1, "quantity": 1 },
    { "product_id": 2, "quantity": 2 }
  ]
}
```

---

## Assumptions

> [ASSUMPTION] All authenticated users have equal write access to products (no admin role in DB schema).

> [ASSUMPTION] Cancel via DELETE `/orders/:id` is only allowed when order status is `pending`.

> [ASSUMPTION] Status transitions: `pending → processing → completed`. Both `pending` and `processing` can move to `cancelled`. Terminal states: `completed`, `cancelled`.

> [ASSUMPTION] `order_items.price` stores a snapshot of `products.price` at the time of order creation, not a dynamic reference.

> [ASSUMPTION] Cancelling an order restores stock for all related `order_items`.

> [ASSUMPTION] Pagination defaults: `page=1`, `limit=10`, maximum `limit=100`.
