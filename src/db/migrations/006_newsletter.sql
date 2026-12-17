-- Email signups from the story page footer. Each address is stored once per shop (case-insensitive).
-- Only that shop's shopkeepers can list them.
CREATE TABLE newsletter_signups (
  id          SERIAL PRIMARY KEY,
  shop_id     INTEGER NOT NULL REFERENCES shops(id),
  email       TEXT NOT NULL CHECK (length(email) BETWEEN 3 AND 254),
  source      TEXT NOT NULL DEFAULT 'story',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX newsletter_signups_shop_email ON newsletter_signups (shop_id, lower(email));
