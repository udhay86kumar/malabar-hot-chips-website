-- State for the built-in mock payment gateway when it runs serverless (no shared memory between
-- function invocations). Unused once a real gateway adapter is configured.
CREATE TABLE mock_gateway_intents (
  ref         TEXT PRIMARY KEY,
  authorized  INTEGER NOT NULL,
  captured    INTEGER NOT NULL DEFAULT 0,
  refunded    INTEGER NOT NULL DEFAULT 0,
  status      TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE mock_gateway_results (
  idem_key    TEXT PRIMARY KEY,
  result      JSONB NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
