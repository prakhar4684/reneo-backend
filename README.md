Reneo Backend

Reneo Backend is a commerce REST API built with Node.js, TypeScript, Express.js, Supabase Auth, and PostgreSQL.

The implementation covers seller/customer authentication and authorization, seller-owned stores and products, inventory, customer orders, server-side price resolution, idempotency, PostgreSQL Row Level Security, concurrent stock protection, automated tests, and an ORDER_CREATED event.

Tech Stack

Node.js

TypeScript

Express.js

Supabase Auth

Supabase PostgreSQL

PostgreSQL Row Level Security (RLS)

Jest

Supertest

dotenv

Architecture

Client
  |
  v
Express REST API
  |
  +--> Authentication / Authorization
  |
  +--> Store API
  |
  +--> Product API
  |
  +--> Order API
          |
          +--> PostgreSQL RPC
          |      |
          |      +--> Order
          |      +--> Order Items
          |      +--> Inventory
          |
          +--> ORDER_CREATED Event
                    |
                    +--> Notification/Event Listener

The order creation path uses the PostgreSQL create_order_atomic RPC for the transactional inventory/order operation. The application emits ORDER_CREATED only after the atomic order operation succeeds.

Project Structure

reneo-backend/
│
├── src/
│   ├── config/
│   │   └── superbase.ts
│   │
│   ├── controllers/
│   │   ├── auth.controller.ts
│   │   ├── store.controller.ts
│   │   ├── product.controller.ts
│   │   └── order.controller.ts
│   │
│   ├── events/
│   │   └── order.events.ts
│   │
│   ├── middleware/
│   │   ├── auth.middleware.ts
│   │   └── role.middleware.ts
│   │
│   ├── routes/
│   │   ├── auth.routes.ts
│   │   ├── store.routes.ts
│   │   ├── product.routes.ts
│   │   └── order.routes.ts
│   │
│   ├── types/
│   │   └── express.d.ts
│   │
│   └── server.ts
│
├── supabase/
│   └── migrations/
│
├── tests/
│   └── order.test.ts
│
├── docs/
│   └── api.md
│
├── .env.example
├── .gitignore
├── jest.config.cjs
├── package.json
├── package-lock.json
├── tsconfig.json
└── README.md

Database Design

The core relational model is:

profiles
   |
   +---- stores
   |       |
   |       +---- products
   |                |
   |                +---- inventory
   |
   +---- orders
            |
            +---- order_items
                       |
                       +---- products

Main Tables

profiles

Stores application-level information associated with authenticated Supabase users.

Roles:

SELLER
CUSTOMER

stores

A store belongs to a seller through seller_id.

The current schema has a unique constraint on seller_id, so one seller owns one store under the current business rule.

products

Products belong to stores.

Important fields include:

store_id

name

description

category

price

is_active

created_at

updated_at

The database prevents negative prices.

inventory

Inventory is stored separately from products.

product_id is the primary key, so each product has one inventory row.

Inventory quantity cannot become negative.

orders

Orders belong to customers.

Important fields:

customer_id

status

total_amount

idempotency_key

timestamps

The database enforces:

UNIQUE(customer_id, idempotency_key)

order_items

Order items connect orders and products.

Each item stores:

order_id

product_id

quantity

unit_price

subtotal

The combination of order_id and product_id is unique.

Database Constraints

Important constraints include:

Primary keys

Foreign keys

ON DELETE CASCADE

ON DELETE RESTRICT

Non-negative product prices

Non-negative inventory quantity

Positive order item quantity

Non-negative unit price

Non-negative subtotal

Unique customer/idempotency key

Unique order/product pair

Money values use:

NUMERIC(12, 2)

This avoids using floating-point values for stored monetary amounts.

Indexes

Indexes are defined for commonly queried and joined columns, including:

stores.seller_id
products.store_id
products.category
products.price
products.is_active
inventory.quantity
orders.customer_id
orders.status
orders.created_at
order_items.order_id
order_items.product_id

Authentication

Supabase Auth is used for authentication.

Protected endpoints use:

Authorization: Bearer <ACCESS_TOKEN>

The authentication middleware:

Reads the Bearer token.

Validates it through Supabase Auth.

Loads the user's profile.

Reads the application role.

Attaches the authenticated user to the Express request.

Invalid or expired authentication returns:

401 Unauthorized

A valid authenticated user without an application profile returns:

403 Forbidden

Authorization

The application has two roles:

SELLER
CUSTOMER

Seller-only operations require the authenticated user to have the SELLER role.

Customer order operations require the authenticated user to have the CUSTOMER role.

Seller ownership is checked using the authenticated user's ID.

A seller cannot modify another seller's store or product.

Row Level Security

RLS is enabled on:

profiles
stores
products
inventory
orders
order_items

The policies protect:

Own profiles

Own seller stores

Products belonging to the seller's store

Active product visibility

Own customer orders

Order items belonging to own orders

RLS provides database-level protection in addition to application-level authorization.

API

Base URL:

http://localhost:3000

Detailed API documentation is available in:

docs/api.md

Health Check

GET /

Expected response:

{
  "message": "Reneo Backend is running"
}

Store APIs

Base path:

/api/stores

POST  /api/stores
GET   /api/stores
PATCH /api/stores/:id
DELETE /api/stores/:id

Seller authorization is required.

Create request:

{
  "name": "My Store",
  "description": "My store description"
}

Product APIs

Base path:

/api/products

POST   /api/products
GET    /api/products
GET    /api/products/:id
PATCH  /api/products/:id
DELETE /api/products/:id

Create Product

{
  "store_id": "store-uuid",
  "name": "Test Product",
  "description": "Product description",
  "category": "Test",
  "price": 100,
  "quantity": 10
}

The backend verifies that the store belongs to the authenticated seller before creating the product.

Product creation also creates its inventory record.

Expected response:

201 Created

Product Listing

The current implementation supports:

search
category
page
limit

Example:

GET /api/products?search=phone&category=Electronics&page=1&limit=10

The page size is bounded to a maximum of 100.

Order API

Base path:

/api/orders

POST /api/orders
GET  /api/orders
GET  /api/orders/:id

Customer authorization is required.

Create Order

POST /api/orders

Request:

{
  "idempotency_key": "order-001",
  "items": [
    {
      "product_id": "product-uuid",
      "quantity": 1
    }
  ]
}

The client does not provide:

unit_price
subtotal
total_amount

The backend resolves the real product price from the database and calculates the order totals.

This protects against client-side price manipulation.

Concurrent Inventory Protection

Concurrency is the most important transactional part of the implementation.

The order creation operation is handled through:

create_order_atomic

The database operation performs the order/inventory work atomically.

The automated concurrency test creates a product with exactly one unit of stock and sends two requests at the same time.

Expected result:

201 Created
409 Conflict

The verified test sends the requests using Promise.all, so they actually race instead of being executed sequentially.

The second request cannot consume stock that has already been consumed by the first successful transaction.

Idempotency

Orders require an idempotency_key.

The database enforces:

UNIQUE(customer_id, idempotency_key)

If the same customer retries an order with the same key, the backend returns the existing order instead of creating another order.

The current implementation treats the customer/key pair as the uniqueness boundary.

A production implementation could additionally persist request fingerprints and define an explicit retention period for idempotency keys.

B3 — ORDER_CREATED Event

When a new order is successfully created, the backend emits:

ORDER_CREATED

The flow is:

POST /api/orders
      |
      v
create_order_atomic
      |
      v
Order successfully created
      |
      v
Load seller IDs
      |
      v
ORDER_CREATED event
      |
      v
Event listener / notification layer

The event payload contains:

{
  "orderId": "order-uuid",
  "customerId": "customer-uuid",
  "sellerIds": [
    "seller-uuid"
  ],
  "totalAmount": 100
}

The current event implementation uses an application-level event emitter.

The listener logs the notification payload for the seller.

Failure behavior

The order is created first through the atomic database operation.

The event is emitted only after successful order creation.

If event-listener processing fails, the error is caught and logged so that a notification failure does not turn an already-created order into a failed order.

For a production system, the in-process listener should be replaced or backed by a durable mechanism such as Supabase Realtime, a webhook/outbox pattern, or a message queue so notification delivery can be retried after process failure.

Search, Pagination and EXPLAIN

The product listing query uses filtering and pagination.

The main query was analyzed using:

EXPLAIN (ANALYZE, BUFFERS)
SELECT
    p.id,
    p.store_id,
    p.name,
    p.description,
    p.category,
    p.price,
    p.is_active,
    p.created_at,
    p.updated_at,
    i.quantity
FROM products p
JOIN inventory i
    ON i.product_id = p.id
WHERE p.is_active = TRUE
  AND p.category = 'Test'
  AND p.price BETWEEN 50 AND 500
  AND i.quantity > 0
ORDER BY p.price ASC
LIMIT 10;

Observed Plan

PostgreSQL selected a plan containing:

Limit
  -> Sort
       Sort Method: top-N heapsort
       -> Hash Join
            -> Seq Scan on products
            -> Seq Scan on inventory

The current dataset is small, so PostgreSQL selected sequential scans for the two tables.

The sort used:

top-N heapsort

because only the first 10 sorted records are required.

Captured Performance

Planning Time:   2.214 ms
Execution Time:  0.180 ms

The captured execution used shared buffer hits and completed quickly on the current dataset.

As the catalogue grows, the query should be re-evaluated with:

EXPLAIN (ANALYZE, BUFFERS)

to verify whether additional or composite indexes improve the plan.

Error Handling

The API uses the following HTTP status categories:

200 OK
201 Created
400 Bad Request
401 Unauthorized
403 Forbidden
404 Not Found
409 Conflict
500 Internal Server Error

Examples:

{
  "message": "Invalid or expired token"
}

{
  "message": "Seller access required"
}

{
  "message": "Insufficient stock"
}

Automated Tests

Run:

npm test

The mandatory scenarios are:

✓ Seller A creates a product
✓ Seller B cannot modify Seller A product
✓ Customer can order available product
✓ Customer cannot order more than available stock
✓ Two simultaneous orders for last stock

Current verified result:

Test Suites: 1 passed, 1 total
Tests:       5 passed, 5 total

The concurrency test uses two requests launched through Promise.all.

Environment Variables

Create a local .env file.

Never commit the real .env.

Use .env.example as the public template.

Example:

PORT=3000

SUPABASE_URL=your_supabase_project_url
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

CUSTOMER_TOKEN=your_customer_access_token
SELLER_TOKEN=your_seller_access_token
SELLER_B_TOKEN=your_seller_b_access_token

STORE_ID=your_store_uuid
PRODUCT_ID=your_product_uuid

Real passwords, access tokens, Supabase keys and other secrets must not be committed to the repository or Git history.

Development Commands

Install dependencies:

npm install

Development server:

npm run dev

Build:

npm run build

Tests:

npm test

Production:

npm start

Security

Security is implemented at multiple layers:

Supabase Authentication
        +
Bearer Access Tokens
        +
Role-Based Authorization
        +
Seller Ownership Checks
        +
PostgreSQL Foreign Keys
        +
Database Constraints
        +
Row Level Security
        +
Server-Side Price Calculation
        +
Idempotency
        +
Atomic Inventory Handling

Assumptions

A seller owns one store under the current schema.

Products belong to stores.

Inventory is stored separately from products.

Customers create orders for themselves.

Sellers can manage only their own stores and products.

Product prices are resolved by the backend.

Order totals are calculated by the backend.

Inventory cannot become negative.

Customer/idempotency-key pairs are unique.

Product page size is limited to 100.

The current B3 listener is application-level and logs the seller notification payload; a durable production notification mechanism can replace it.

Known Limitations

The implementation is focused on the assessment scope.

Potential production improvements include:

Durable event delivery

Supabase Realtime or an outbox/message-queue based notification flow

Redis caching

Background workers

Rate limiting

Structured logging

Distributed tracing

Advanced monitoring

Read replicas

Database partitioning

Dedicated search infrastructure

Horizontal scaling

Notification retry/dead-letter handling

These should be introduced based on measured bottlenecks rather than prematurely adding infrastructure.

Part D

D1. Scaling to 10 Million Users

If Reneo grows to approximately 10 million users, several million products and high order volume, the architecture can evolve into independently scalable components.

                         Clients
                            |
                            v
                     Load Balancer
                            |
                            v
                    API Server Cluster
                  /          |          \
                 /           |           \
                v            v            v
            Product        Order        Auth
              API           API          API
                |            |
                v            v
              Cache       PostgreSQL
                            |
                  +---------+---------+
                  |                   |
                  v                   v
             Read Replicas        Primary DB
                                      |
                                      v
                               Message Queue
                                      |
                             +--------+--------+
                             |                 |
                             v                 v
                          Workers        Notifications

Database

PostgreSQL remains the source of truth for transactional order and inventory state.

Initial scaling priorities:

Query optimization

Correct indexes

Connection pooling

Efficient transactions

Pagination

Slow-query monitoring

Read replicas can be added for read-heavy catalogue traffic.

Partitioning can be considered when measured data volume and query patterns justify it.

Sharding should not be introduced prematurely because it adds significant operational complexity.

Caching

A Redis-style cache can be introduced for frequently accessed catalogue data such as product reads and category information.

Inventory and order state should remain database-authoritative.

Queues and Workers

A message queue can move asynchronous work away from the request path.

Possible asynchronous work:

ORDER_CREATED processing

Seller notifications

Email delivery

Analytics

Webhook delivery

Cleanup jobs

Workers can scale independently according to queue depth.

Monitoring

Important metrics include:

API latency

API error rate

Database CPU

Database connections

Slow queries

Cache hit rate

Queue depth

Worker failures

Order failures

Inventory conflicts

The first bottleneck should be identified through measured metrics rather than assumptions.

D2. What I Would Complete With Two More Days

With two additional days, I would prioritize:

Replace or back the in-process ORDER_CREATED listener with durable delivery.

Add dedicated idempotency tests, including repeated requests and conflicting payloads.

Add more negative authorization tests.

Add request-validation tests.

Rebuild the database from migrations and re-check all RLS policies.

Improve structured logging and error handling.

Add stronger API documentation/OpenAPI coverage if required.

Perform a final security and secrets review.

Record the final 3–5 minute walkthrough.

Perform a clean final build/test and submission review.

The priority would remain correctness, security and reliability before adding unnecessary infrastructure.

D3. AI Assistant Usage

An AI assistant was used for:

Implementation guidance

Debugging

Test design

Documentation

Understanding PostgreSQL and Supabase behavior

Reviewing concurrency scenarios

AI-generated suggestions were reviewed and tested rather than accepted blindly.

The implementation was verified by running the backend and automated tests and by investigating actual API/database behavior.

Important learning areas included:

Supabase authentication

Bearer access tokens

PostgreSQL Row Level Security

Seller ownership checks

Server-side price calculation

Idempotency

Atomic inventory handling

Concurrent requests

Jest and Supertest

Application event handling

The concurrency scenario was especially important because sequential requests cannot prove that the final stock unit is protected from simultaneous purchases.

Final Verification

Run:

npm run build
npm test

Current verified tests:

Test Suites: 1 passed, 1 total
Tests:       5 passed, 5 total

