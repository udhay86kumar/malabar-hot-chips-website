-- Partial-acceptance workflow for fresh/hot chips: item-level preparation tracking,
-- audit trail, stock reservations, idempotency keys and notifications.

ALTER TABLE order_items
  ADD COLUMN requested_quantity INTEGER CHECK (requested_quantity > 0),
  ADD COLUMN accepted_quantity INTEGER CHECK (accepted_quantity >= 0),
  ADD COLUMN unavailable_quantity INTEGER CHECK (unavailable_quantity >= 0),
  -- Prices are line totals in paise. original_price = requested_quantity * unit_price.
  ADD COLUMN original_price INTEGER CHECK (original_price >= 0),
  -- revised_price = line total for accepted_quantity agreed with the customer.
  ADD COLUMN revised_price INTEGER CHECK (revised_price >= 0),
  ADD COLUMN preparation_type TEXT CHECK (preparation_type IN ('FRESH','READY_MADE')),
  ADD COLUMN preparation_status TEXT NOT NULL DEFAULT 'PENDING_SHOP_CONFIRMATION'
    CHECK (preparation_status IN (
      'PENDING_SHOP_CONFIRMATION','SHOP_ACCEPTED','PARTIALLY_ACCEPTED','AWAITING_CUSTOMER_APPROVAL',
      'CUSTOMER_ACCEPTED','PREPARING','READY_FOR_PACKING','PACKED','OUT_FOR_DELIVERY','DELIVERED',
      'CUSTOMER_DECLINED','REJECTED_BY_SHOP','OFFER_EXPIRED')),
  ADD COLUMN estimated_preparation_minutes INTEGER CHECK (estimated_preparation_minutes BETWEEN 1 AND 240),
  ADD COLUMN customer_approved_at TIMESTAMPTZ,
  ADD COLUMN shop_decided_at TIMESTAMPTZ,
  ADD COLUMN offer_expires_at TIMESTAMPTZ,
  ADD COLUMN shop_note TEXT,
  ADD COLUMN decline_reason TEXT,
  ADD COLUMN version INTEGER NOT NULL DEFAULT 0;

-- Backfill existing rows.
UPDATE order_items oi SET
  requested_quantity = oi.quantity,
  original_price     = oi.quantity * oi.unit_price_paise,
  preparation_type   = p.preparation_type
FROM products p
WHERE p.id = oi.product_id AND oi.requested_quantity IS NULL;

CREATE INDEX idx_order_items_prep_status ON order_items(preparation_status);
CREATE INDEX idx_order_items_offer_expiry ON order_items(offer_expires_at) WHERE preparation_status = 'AWAITING_CUSTOMER_APPROVAL';

-- Defence in depth: quantity / price invariants enforced by the database as well as the API.
CREATE FUNCTION order_items_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.product_id <> OLD.product_id
     OR NEW.unit_price_paise <> OLD.unit_price_paise
     OR (OLD.preparation_type IS NOT NULL AND NEW.preparation_type IS DISTINCT FROM OLD.preparation_type)
     OR (OLD.requested_quantity IS NOT NULL AND NEW.requested_quantity IS DISTINCT FROM OLD.requested_quantity) THEN
    -- Never silently swap fresh chips for ready-made ones (or any other product).
    RAISE EXCEPTION 'order item product/preparation type/requested quantity are immutable' USING ERRCODE = 'check_violation';
  END IF;
  IF NEW.accepted_quantity IS NOT NULL AND (
        NEW.accepted_quantity + COALESCE(NEW.unavailable_quantity, 0) <> NEW.requested_quantity
     OR NEW.accepted_quantity > NEW.requested_quantity
     OR (NEW.revised_price IS NOT NULL AND NEW.revised_price > NEW.accepted_quantity * NEW.unit_price_paise)) THEN
    RAISE EXCEPTION 'order_items quantity/price invariant violated' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER trg_order_items_guard BEFORE UPDATE ON order_items
FOR EACH ROW EXECUTE FUNCTION order_items_guard();

-- Append-only audit trail of shopkeeper, customer and system decisions.
CREATE TABLE order_item_events (
  id               SERIAL PRIMARY KEY,
  order_id         INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  order_item_id    INTEGER NOT NULL REFERENCES order_items(id) ON DELETE CASCADE,
  actor_user_id    INTEGER REFERENCES users(id),
  actor_role       TEXT NOT NULL CHECK (actor_role IN ('CUSTOMER','SHOPKEEPER','SYSTEM')),
  action           TEXT NOT NULL,
  from_status      TEXT,
  to_status        TEXT,
  details          JSONB,
  created_at       TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_order_item_events_item ON order_item_events(order_item_id);
CREATE INDEX idx_order_item_events_order ON order_item_events(order_id);

CREATE FUNCTION order_item_events_append_only() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  -- Allow cascaded deletes of whole orders, but never edits or ad-hoc deletes of history.
  IF TG_OP = 'DELETE' AND NOT EXISTS (SELECT 1 FROM order_items WHERE id = OLD.order_item_id) THEN
    RETURN OLD;
  END IF;
  RAISE EXCEPTION 'audit trail is append-only' USING ERRCODE = 'check_violation';
END $$;

CREATE TRIGGER trg_order_item_events_append_only BEFORE UPDATE OR DELETE ON order_item_events
FOR EACH ROW EXECUTE FUNCTION order_item_events_append_only();

-- One reservation per order item: UNIQUE prevents duplicate reservations/deductions.
CREATE TABLE stock_reservations (
  id             SERIAL PRIMARY KEY,
  order_item_id  INTEGER NOT NULL UNIQUE REFERENCES order_items(id) ON DELETE CASCADE,
  product_id     INTEGER NOT NULL REFERENCES products(id),
  quantity       INTEGER NOT NULL CHECK (quantity > 0),
  status         TEXT NOT NULL CHECK (status IN ('RESERVED','DEDUCTED','RELEASED')),
  created_at     TIMESTAMPTZ NOT NULL,
  updated_at     TIMESTAMPTZ NOT NULL
);

CREATE TABLE idempotency_keys (
  user_id        INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  idem_key       TEXT NOT NULL,
  method         TEXT NOT NULL,
  path           TEXT NOT NULL,
  request_hash   TEXT NOT NULL,
  status_code    INTEGER NOT NULL,
  response_body  JSONB NOT NULL,
  created_at     TIMESTAMPTZ NOT NULL,
  PRIMARY KEY (user_id, idem_key)
);

CREATE TABLE notifications (
  id             SERIAL PRIMARY KEY,
  user_id        INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type           TEXT NOT NULL,
  title          TEXT NOT NULL,
  body           TEXT NOT NULL,
  order_id       INTEGER REFERENCES orders(id) ON DELETE CASCADE,
  order_item_id  INTEGER REFERENCES order_items(id) ON DELETE CASCADE,
  read_at        TIMESTAMPTZ,
  created_at     TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_notifications_user ON notifications(user_id, read_at);
