
CREATE TABLE order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  order_id UUID NOT NULL
    REFERENCES orders(id)
    ON DELETE CASCADE,

  product_id UUID NOT NULL
    REFERENCES products(id)
    ON DELETE RESTRICT,

  quantity INTEGER NOT NULL,

  unit_price NUMERIC(12, 2) NOT NULL,

  subtotal NUMERIC(12, 2) NOT NULL,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT order_items_quantity_positive
    CHECK (quantity > 0),

  CONSTRAINT order_items_unit_price_positive
    CHECK (unit_price >= 0),

  CONSTRAINT order_items_subtotal_positive
    CHECK (subtotal >= 0),

  CONSTRAINT order_items_order_product_unique
    UNIQUE (order_id, product_id)
);

CREATE INDEX idx_order_items_order_id
ON order_items(order_id);

CREATE INDEX idx_order_items_product_id
ON order_items(product_id);