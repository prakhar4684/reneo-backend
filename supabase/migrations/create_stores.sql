CREATE TABLE stores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  seller_id UUID NOT NULL
    REFERENCES profiles(id)
    ON DELETE CASCADE,

  name TEXT NOT NULL,

  description TEXT,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT stores_seller_unique UNIQUE (seller_id)
);

CREATE INDEX idx_stores_seller_id
ON stores(seller_id);