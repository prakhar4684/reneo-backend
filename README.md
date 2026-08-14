# Reneo Backend

Backend API for a commerce platform built with Node.js, TypeScript, Express, Supabase and PostgreSQL.

The system supports sellers managing their own stores and products, while customers can place orders using server-side price and inventory validation.

---

## Tech Stack

- Node.js
- TypeScript
- Express.js
- Supabase
- PostgreSQL
- Supabase Auth
- Jest
- Supertest

---

## Features

- Supabase authentication
- SELLER and CUSTOMER roles
- Seller-owned stores
- Seller product management
- Product CRUD APIs
- Product search
- Product pagination
- Category filtering
- Inventory management
- Customer order creation
- Server-side price resolution
- Server-side inventory validation
- Idempotent order creation
- Transaction-safe inventory handling
- PostgreSQL constraints
- Row Level Security
- Order creation events
- Automated API tests
- Concurrent order protection
- Consistent HTTP error responses

---

## Architecture

The application follows a layered backend architecture.

```text
                    Client
                      |
                      v
                Express Server
                      |
          +-----------+-----------+
          |                       |
          v                       v
      Middleware              Routes
          |                       |
          |                       v
          |                 Controllers
          |                       |
          +-----------------------+
                                  |
                                  v
                              Supabase
                                  |
                    +-------------+-------------+
                    |                           |
                    v                           v
                Supabase Auth              PostgreSQL
                                                |
                    +-----------+---------------+-------------+
                    |           |               |             |
                    v           v               v             v
                profiles     stores         products      inventory
                                                |
                                                v
                                             orders
                                                |
                                                v
                                          order_items