Reneo Backend API Documentation

Base URL

http://localhost:3000

Protected endpoints require:

Authorization: Bearer <ACCESS_TOKEN>

1. Health Check

GET /

Checks whether the backend server is running.

Authentication: Not required

Response

200 OK

{
  "message": "Reneo Backend is running"
}

2. Authentication APIs

Base path:

/api/auth

Authentication is handled using Supabase Auth.

After successful login, the API returns an access token:

{
  "message": "Login successful",
  "access_token": "<ACCESS_TOKEN>",
  "refresh_token": "<REFRESH_TOKEN>",
  "user": {}
}

Use the access token for protected APIs:

Authorization: Bearer <ACCESS_TOKEN>

Exact authentication endpoint names are defined in
src/routes/auth.routes.ts.

3. Store APIs

Base path:

/api/stores

Stores belong to sellers. A seller can only manage their own store.

Create Store

POST /api/stores

Creates a store for the authenticated seller.

Authorization: SELLER

Request

Authorization: Bearer <SELLER_TOKEN>
Content-Type: application/json

{
  "name": "My Store",
  "description": "My store description"
}

Response

201 Created

{
  "message": "Store created successfully",
  "store": {
    "id": "store-uuid",
    "seller_id": "seller-uuid",
    "name": "My Store",
    "description": "My store description"
  }
}

Get My Store

GET /api/stores

Returns the authenticated seller's store.

Authorization: SELLER

Response

200 OK

{
  "store": {
    "id": "store-uuid",
    "seller_id": "seller-uuid",
    "name": "My Store",
    "description": "My store description"
  }
}

Update Store

PATCH /api/stores/:id

Updates a seller's own store.

Authorization: SELLER

Request Body

{
  "name": "Updated Store",
  "description": "Updated description"
}

Response

200 OK

{
  "message": "Store updated successfully",
  "store": {}
}

Delete Store

DELETE /api/stores/:id

Deletes the authenticated seller's own store.

Authorization: SELLER

Response

200 OK

{
  "message": "Store deleted successfully"
}

4. Product APIs

Base path:

/api/products

Products belong to stores. A seller can only create, update, or delete
products in their own store.

Create Product

POST /api/products

Creates a product and its inventory record.

Authorization: SELLER

Request

Authorization: Bearer <SELLER_TOKEN>
Content-Type: application/json

{
  "store_id": "store-uuid",
  "name": "Test Product",
  "description": "Automated test product",
  "category": "Test",
  "price": 100,
  "quantity": 10
}

Required Fields

store_id

name

category

price

quantity

Response

201 Created

{
  "message": "Product created successfully",
  "product": {
    "id": "product-uuid",
    "store_id": "store-uuid",
    "name": "Test Product",
    "description": "Automated test product",
    "category": "Test",
    "price": 100
  },
  "quantity": 10
}

Errors

400 Bad Request

{
  "message": "store_id, name, category, price and quantity are required"
}

403 Forbidden

{
  "message": "You can only manage your own store"
}

Get Products

GET /api/products

Returns active products.

Authorization: Required

Query Parameters

Parameter    Description              Example

search     Search product by name   phone
category   Filter by category       Electronics
page       Page number              1
limit      Products per page        10

Example

GET /api/products?search=phone&category=Electronics&page=1&limit=10

Response

200 OK

{
  "products": [],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 25,
    "totalPages": 3
  }
}

Get Product By ID

GET /api/products/:id

Returns a single active product.

Authorization: Required

Response

200 OK

{
  "product": {
    "id": "product-uuid",
    "store_id": "store-uuid",
    "name": "Test Product",
    "description": "Automated test product",
    "category": "Test",
    "price": 100,
    "is_active": true,
    "inventory": [
      {
        "quantity": 10
      }
    ],
    "stores": {
      "id": "store-uuid",
      "name": "My Store"
    }
  }
}

Error

404 Not Found

{
  "message": "Product not found"
}

Update Product

PATCH /api/products/:id

Updates a product owned by the authenticated seller.

Authorization: SELLER

Request Body

{
  "name": "Updated Product",
  "description": "Updated description",
  "category": "Updated Category",
  "price": 150
}

Response

200 OK

{
  "message": "Product updated successfully",
  "product": {}
}

Error

404 Not Found

{
  "message": "Product not found or you don't own it"
}

Delete Product

DELETE /api/products/:id

Deletes a product owned by the authenticated seller.

Authorization: SELLER

Response

200 OK

{
  "message": "Product deleted successfully"
}

5. Order APIs

Base path:

/api/orders

Orders are created by customers.

Create Order

POST /api/orders

Creates an order for the authenticated customer.

Authorization: CUSTOMER

Request

Authorization: Bearer <CUSTOMER_TOKEN>
Content-Type: application/json

{
  "idempotency_key": "test-order-123",
  "items": [
    {
      "product_id": "product-uuid",
      "quantity": 1
    }
  ]
}

Important

The client does not provide:

unit_price

subtotal

total_amount

The backend retrieves the current product price from the database and
calculates the order totals.

subtotal = unit_price × quantity

This prevents client-side price manipulation.

Response

201 Created

{
  "message": "Order placed successfully",
  "order": {}
}

6. Order Validation

Before creating an order, the backend validates:

Authentication

Customer role

Product existence

Product availability

Requested quantity

Inventory availability

Product price

Idempotency key

Order total

7. Insufficient Stock

If requested quantity is greater than available inventory:

409 Conflict

{
  "message": "Insufficient stock"
}

8. Idempotency

Order creation uses an idempotency_key.

Example:

{
  "idempotency_key": "order-123",
  "items": [
    {
      "product_id": "product-uuid",
      "quantity": 1
    }
  ]
}

The database enforces uniqueness on:

(customer_id, idempotency_key)

This prevents duplicate orders caused by retries or repeated requests.

9. Concurrent Orders

Inventory updates are protected at the database level.

For example, if:

Available stock = 1

and two customers simultaneously attempt to purchase the last item:

Customer A -> 201 Created
Customer B -> 409 Conflict

Only one request can consume the final inventory unit.

The automated test verifies this using concurrent requests with
Promise.all().

10. Authorization

The application has two roles:

SELLER
CUSTOMER

Seller

A seller can:

create their own store

manage their own store

create products in their own store

update their own products

delete their own products

manage inventory

A seller cannot modify another seller's products.

Customer

A customer can:

view products

place orders

access their own orders

11. Row Level Security

PostgreSQL Row Level Security is enabled for:

profiles
stores
products
inventory
orders
order_items

RLS provides database-level protection in addition to application-level
authorization.

Seller ownership is enforced through the store relationship:

Seller
  |
  v
Store
  |
  v
Product

12. Database Integrity

Important database constraints include:

Products

price >= 0

Inventory

quantity >= 0

Order Items

quantity > 0
unit_price >= 0
subtotal >= 0

Orders

total_amount >= 0

Idempotency

UNIQUE(customer_id, idempotency_key)

Order Items

UNIQUE(order_id, product_id)

13. HTTP Status Codes

Status   Meaning

200    Request successful
201    Resource created
400    Invalid request
401    Authentication required or invalid
403    Permission denied
404    Resource not found
409    Resource/state conflict
500    Internal server error

14. Error Response

Errors generally use:

{
  "message": "Error description"
}

Example:

{
  "message": "Product not found"
}

15. Authentication Header

Protected APIs use:

Authorization: Bearer <ACCESS_TOKEN>

Real access tokens must never be committed to GitHub or public
documentation.

16. Example Customer Order Flow

Customer Login
      |
      v
Receive Access Token
      |
      v
GET /api/products
      |
      v
Select Product
      |
      v
POST /api/orders
      |
      v
Validate Authentication
      |
      v
Validate Product
      |
      v
Check Inventory
      |
      v
Resolve Product Price
      |
      v
Create Order
      |
      v
Create Order Items
      |
      v
Reduce Inventory
      |
      v
201 Order Created

17. Example Seller Flow

Seller Login
      |
      v
Receive Access Token
      |
      v
Create Store
      |
      v
Create Product
      |
      v
Create Inventory
      |
      v
Manage Own Products

Seller ownership is protected by:

Application Authorization
+
PostgreSQL Row Level Security

18. Automated Tests

The project uses Jest and Supertest.

Run:

npm test

Current test scenarios include:

✓ Seller A creates a product
✓ Seller B cannot modify Seller A product
✓ Customer can order available product
✓ Customer cannot order more than available stock
✓ Two simultaneous orders for last stock

The project currently has:

Test Suites: 2 passed
Tests: 10 passed

19. Development Commands

Install dependencies:

npm install

Development server:

npm run dev

Build:

npm run build

Tests:

npm test

Production start:

npm start

20. Project Structure

reneo-backend/
│
├── src/
│   ├── config/
│   │   └── supabase.ts
│   ├── controllers/
│   │   ├── auth.controller.ts
│   │   ├── store.controller.ts
│   │   ├── product.controller.ts
│   │   └── order.controller.ts
│   ├── middleware/
│   │   ├── auth.middleware.ts
│   │   └── role.middleware.ts
│   ├── routes/
│   │   ├── auth.routes.ts
│   │   ├── store.routes.ts
│   │   ├── product.routes.ts
│   │   └── order.routes.ts
│   ├── types/
│   │   └── express.d.ts
│   └── server.ts
│
├── tests/
│   └── order.test.ts
│
├── supabase/
│   └── migrations/
│
├── docs/
│   └── api.md
│
├── .env.example
├── .gitignore
├── jest.config.cjs
├── package.json
├── tsconfig.json
└── README.md

21. Postman Testing

For protected endpoints, obtain an access token through login.

In Postman:

Authorization
→ Bearer Token
→ <ACCESS_TOKEN>

For JSON requests:

Content-Type: application/json

Example:

POST http://localhost:3000/api/orders

Body:

{
  "idempotency_key": "postman-order-001",
  "items": [
    {
      "product_id": "product-uuid",
      "quantity": 1
    }
  ]
}

Expected successful response:

201 Created

22. Security Summary

The backend uses multiple security layers:

Supabase authentication

JWT access tokens

Role-based authorization

Seller ownership validation

PostgreSQL foreign keys

PostgreSQL check constraints

Row Level Security

Server-side price calculation

Atomic inventory handling

Idempotency protection

Concurrent order protection

23. Related Documentation

Main documentation:

README.md

Database migrations:

supabase/migrations/

Automated tests:

tests/

API routes:

src/routes/

Controllers:

src/controllers/

Conclusion

Reneo Backend provides a commerce API with:

Seller and customer authentication

Seller-owned stores

Product management

Inventory management

Customer ordering

Server-side pricing

Idempotent orders

Concurrent inventory protection

PostgreSQL constraints

Row Level Security

Automated integration tests

The API is designed around correctness, security, database consistency,
and maintainability.