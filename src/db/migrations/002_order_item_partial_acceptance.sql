-- Partial-acceptance workflow for fresh/hot chips: item-level preparation tracking,
-- audit trail, stock reservations, idempotency keys and notifications.

ALTER TABLE order_items ADD COLUMN requested_quantity INTEGER CHECK (requested_quantity > 0);
ALTER TABLE order_items ADD COLUMN accepted_quantity INTEGER CHECK (accepted_quantity >= 0);
ALTER TABLE order_items ADD COLUMN unavailable_quantity INTEGER CHECK (unavailable_quantity >= 0);
-- Prices are line totals in paise. original_price = requested_quantity * unit_price.
ALTER TABLE order_items ADD COLUMN original_price INTEGER CHECK (original_price >= 0);
-- revised_price = line total for accepted_quantity agreed with the customer.
ALTER TABLE order_items ADD COLUMN revised_price INTEGER CHECK (revised_price >= 0);
ALTER TABLE order_items ADD COLUMN preparation_type TEXT CHECK (preparation_type IN ('FRESH','READY_MADE'));
ALTER TABLE order_items ADD COLUMN preparation_status TEXT NOT NULL DEFAULT 'PENDING_SHOP_CONFIRMATION'
  CHECK (preparation_status IN (
    'PENDING_SHOP_CONFIRMATION','SHOP_ACCEPTED','PARTIALLY_ACCEPTED','AWAITING_CUSTOMER_APPROVAL',
    'CUSTOMER_ACCEPTED','PREPARING','READY_FOR_PACKING','PACKED','OUT_FOR_DELIVERY','DELIVERED',
    'CUSTOMER_DECLINED','REJECTED_BY_SHOP','OFFER_EXPIRED'));
ALTER TABLE order_items ADD COLUMN estimated_preparation_minutes INTEGER CHECK (estimated_preparation_minutes BETWEEN 1 AND 240);
ALTER TABLE order_items ADD COLUMN customer_approved_at TEXT;
ALTER TABLE order_items ADD COLUMN shop_decided_at TEXT;
ALTER TABLE order_items ADD COLUMN offer_expires_at TEXT;
ALTER TABLE order_items ADD COLUMN shop_note TEXT;
ALTER TABLE order_items ADD COLUMN decline_reason TEXT;
ALTER TABLE order_items ADD COLUMN version INTEGER NOT NULL DEFAULT 0;

-- Backfill existing rows.
UPDATE order_items SET
  requested_quantity = quantity,
  original_price     = quantity * unit_price_paise,
  preparation_type   = (SELECT p.preparation_type FROM products p WHERE p.id = order_items.product_id)
WHERE requested_quantity IS NULL;

CREATE INDEX idx_order_items_prep_status ON order_items(preparation_status);

-- Defence in depth: quantity / price invariants enforced by the database as well as the API.
CREATE TRIGGER trg_order_items_quantity_invariants
BEFORE UPDATE OF accepted_quantity, unavailable_quantity, revised_price ON order_items
WHEN NEW.accepted_quantity IS NOT NULL AND (
       NEW.accepted_quantity + COALESCE(NEW.unavailable_quantity, 0) <> NEW.requested_quantity
    OR NEW.accepted_quantity > NEW.requested_quantity
    OR (NEW.revised_price IS NOT NULL AND NEW.revised_price > NEW.accepted_quantity * NEW.unit_price_paise))
BEGIN
  SELECT RAISE(ABORT, 'order_items quantity/price invariant violated');
END;

-- Never silently swap fresh chips for ready-made ones (or any other product).
CREATE TRIGGER trg_order_items_immutable_product
BEFORE UPDATE OF product_id, preparation_type, unit_price_paise, requested_quantity ON order_items
WHEN NEW.product_id <> OLD.product_id
  OR NEW.unit_price_paise <> OLD.unit_price_paise
  OR (OLD.preparation_type IS NOT NULL AND NEW.preparation_type IS NOT OLD.preparation_type)
  OR (OLD.requested_quantity IS NOT NULL AND NEW.requested_quantity IS NOT OLD.requested_quantity)
BEGIN
  SELECT RAISE(ABORT, 'order item product/preparation type/requested quantity are immutable');
END;

-- Append-only audit trail of shopkeeper, customer and system decisions.
CREATE TABLE order_item_events (
  id               INTEGER PRIMARY KEY,
  order_id         INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  order_item_id    INTEGER NOT NULL REFERENCES order_items(id) ON DELETE CASCADE,
  actor_user_id    INTEGER REFERENCES users(id),
  actor_role       TEXT NOT NULL CHECK (actor_role IN ('CUSTOMER','SHOPKEEPER','SYSTEM')),
  action           TEXT NOT NULL,
  from_status      TEXT,
  to_status        TEXT,
  details_json     TEXT,
  created_at       TEXT NOT NULL
);
CREATE INDEX idx_order_item_events_item ON order_item_events(order_item_id);

CREATE TRIGGER trg_order_item_events_no_update BEFORE UPDATE ON order_item_events
BEGIN SELECT RAISE(ABORT, 'audit trail is append-only'); END;
CREATE TRIGGER trg_order_item_events_no_delete BEFORE DELETE ON order_item_events
WHEN EXISTS (SELECT 1 FROM order_items WHERE id = OLD.order_item_id)
BEGIN SELECT RAISE(ABORT, 'audit trail is append-only'); END;

-- One reservation per order item: UNIQUE prevents duplicate reservations/deductions.
CREATE TABLE stock_reservations (
  id             INTEGER PRIMARY KEY,
  order_item_id  INTEGER NOT NULL UNIQUE REFERENCES order_items(id) ON DELETE CASCADE,
  product_id     INTEGER NOT NULL REFERENCES products(id),
  quantity       INTEGER NOT NULL CHECK (quantity > 0),
  status         TEXT NOT NULL CHECK (status IN ('RESERVED','DEDUCTED','RELEASED')),
  created_at     TEXT NOT NULL,
  updated_at     TEXT NOT NULL
);

CREATE TABLE idempotency_keys (
  user_id        INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  idem_key       TEXT NOT NULL,
  method         TEXT NOT NULL,
  path           TEXT NOT NULL,
  request_hash   TEXT NOT NULL,
  status_code    INTEGER NOT NULL,
  response_body  TEXT NOT NULL,
  created_at     TEXT NOT NULL,
  PRIMARY KEY (user_id, idem_key)
);

CREATE TABLE notifications (
  id             INTEGER PRIMARY KEY,
  user_id        INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type           TEXT NOT NULL,
  title          TEXT NOT NULL,
  body           TEXT NOT NULL,
  order_id       INTEGER REFERENCES orders(id) ON DELETE CASCADE,
  order_item_id  INTEGER REFERENCES order_items(id) ON DELETE CASCADE,
  read_at        TEXT,
  created_at     TEXT NOT NULL
);
CREATE INDEX idx_notifications_user ON notifications(user_id, read_at);
