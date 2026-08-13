CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  store_id UUID NOT NULL
    REFERENCES stores(id)
    ON DELETE CASCADE,

  name TEXT NOT NULL,

  description TEXT,

  category TEXT NOT NULL,

  price NUMERIC(12, 2) NOT NULL,

  is_active BOOLEAN NOT NULL DEFAULT TRUE,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT products_price_positive
    CHECK (price >= 0)
);

CREATE INDEX idx_products_store_id
ON products(store_id);

CREATE INDEX idx_products_category
ON products(category);

CREATE INDEX idx_products_price
ON products(price);

CREATE INDEX idx_products_active
ON products(is_active);