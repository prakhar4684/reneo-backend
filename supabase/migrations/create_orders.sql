CREATE TYPE order_status AS ENUM (
  'PENDING',
  'CONFIRMED',
  'CANCELLED'
);

CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  customer_id UUID NOT NULL
    REFERENCES profiles(id)
    ON DELETE RESTRICT,

  status order_status NOT NULL DEFAULT 'PENDING',

  total_amount NUMERIC(12, 2) NOT NULL,

  idempotency_key TEXT,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT orders_total_positive
    CHECK (total_amount >= 0),

  CONSTRAINT orders_idempotency_unique
    UNIQUE (customer_id, idempotency_key)
);

CREATE INDEX idx_orders_customer_id
ON orders(customer_id);

CREATE INDEX idx_orders_status
ON orders(status);

CREATE INDEX idx_orders_created_at
ON orders(created_at);