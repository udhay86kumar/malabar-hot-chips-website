-- Base storefront schema: shops, users, catalogue, orders, payments.
CREATE TABLE shops (
  id          SERIAL PRIMARY KEY,
  name        TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE users (
  id             SERIAL PRIMARY KEY,
  name           TEXT NOT NULL,
  email          TEXT NOT NULL,
  password_hash  TEXT NOT NULL,
  role           TEXT NOT NULL CHECK (role IN ('CUSTOMER','SHOPKEEPER')),
  shop_id        INTEGER REFERENCES shops(id),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (role <> 'SHOPKEEPER' OR shop_id IS NOT NULL)
);
CREATE UNIQUE INDEX users_email_lower ON users (lower(email));

CREATE TABLE auth_tokens (
  token       TEXT PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE products (
  id                  SERIAL PRIMARY KEY,
  shop_id             INTEGER NOT NULL REFERENCES shops(id),
  sku                 TEXT NOT NULL UNIQUE,
  name                TEXT NOT NULL,
  unit_label          TEXT NOT NULL DEFAULT 'pack',
  price_paise         INTEGER NOT NULL CHECK (price_paise > 0),
  preparation_type    TEXT NOT NULL CHECK (preparation_type IN ('FRESH','READY_MADE')),
  -- For FRESH items this is today's fresh-batch capacity; for READY_MADE, shelf stock.
  available_quantity  INTEGER NOT NULL DEFAULT 0 CHECK (available_quantity >= 0),
  active              BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE orders (
  id                   SERIAL PRIMARY KEY,
  order_code           TEXT NOT NULL UNIQUE,
  customer_id          INTEGER NOT NULL REFERENCES users(id),
  shop_id              INTEGER NOT NULL REFERENCES shops(id),
  payment_method       TEXT NOT NULL CHECK (payment_method IN ('COD','ONLINE')),
  status               TEXT NOT NULL DEFAULT 'PLACED',
  original_total_paise INTEGER NOT NULL CHECK (original_total_paise >= 0),
  payable_total_paise  INTEGER NOT NULL CHECK (payable_total_paise >= 0),
  created_at           TIMESTAMPTZ NOT NULL,
  updated_at           TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_orders_customer ON orders(customer_id);
CREATE INDEX idx_orders_shop ON orders(shop_id);

CREATE TABLE order_items (
  id                SERIAL PRIMARY KEY,
  order_id          INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id        INTEGER NOT NULL REFERENCES products(id),
  product_name      TEXT NOT NULL,
  unit_label        TEXT NOT NULL,
  unit_price_paise  INTEGER NOT NULL CHECK (unit_price_paise > 0),
  quantity          INTEGER NOT NULL CHECK (quantity > 0),
  created_at        TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_order_items_order ON order_items(order_id);

CREATE TABLE payments (
  id                       SERIAL PRIMARY KEY,
  order_id                 INTEGER NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
  method                   TEXT NOT NULL CHECK (method IN ('COD','ONLINE')),
  status                   TEXT NOT NULL,
  gateway_ref              TEXT,
  amount_authorized_paise  INTEGER NOT NULL DEFAULT 0 CHECK (amount_authorized_paise >= 0),
  amount_captured_paise    INTEGER NOT NULL DEFAULT 0 CHECK (amount_captured_paise >= 0),
  amount_refunded_paise    INTEGER NOT NULL DEFAULT 0 CHECK (amount_refunded_paise >= 0),
  cod_amount_due_paise     INTEGER NOT NULL DEFAULT 0 CHECK (cod_amount_due_paise >= 0),
  created_at               TIMESTAMPTZ NOT NULL,
  updated_at               TIMESTAMPTZ NOT NULL,
  CHECK (amount_captured_paise <= amount_authorized_paise),
  CHECK (amount_refunded_paise <= amount_captured_paise)
);

-- Ledger of every gateway / COD adjustment. idempotency_key makes each money movement happen once.
CREATE TABLE payment_transactions (
  id               SERIAL PRIMARY KEY,
  payment_id       INTEGER NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
  type             TEXT NOT NULL CHECK (type IN ('AUTHORIZE','CHARGE','CAPTURE','VOID','REFUND','COD_ADJUST')),
  amount_paise     INTEGER NOT NULL CHECK (amount_paise >= 0),
  gateway_txn_id   TEXT,
  idempotency_key  TEXT NOT NULL UNIQUE,
  created_at       TIMESTAMPTZ NOT NULL
);
