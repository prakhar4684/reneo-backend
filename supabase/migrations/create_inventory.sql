CREATE TABLE inventory (
  product_id UUID PRIMARY KEY
    REFERENCES products(id)
    ON DELETE CASCADE,

  quantity INTEGER NOT NULL DEFAULT 0,

  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT inventory_quantity_non_negative
    CHECK (quantity >= 0)
);

CREATE INDEX idx_inventory_quantity
ON inventory(quantity);