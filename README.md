# Malabar Hot Chips

Storefront for fresh and ready-made chips, with a shopkeeper **partial-acceptance workflow** for fresh/hot chips orders.

Stack: Node.js (>= 20), Express 5, PostgreSQL (Neon in production, embedded [PGlite](https://pglite.dev) for local dev and tests), vanilla HTML/CSS/JS (no build step), `node:test` + supertest. Deployed on **Render** (free plan): the app's own Node server serves the static UI and the API. The earlier Netlify setup is kept below as an alternative.

Live site: https://malabar-hot-chips.onrender.com (once the Render service is created; the old Netlify address is https://malabar-hot-chips.netlify.app)

## Run locally

```bash
npm install
npm start          # http://localhost:3000. Embedded Postgres in ./data/pglite, migrated and seeded with demo order BC1024
npm test           # runs on in-memory PGlite
```

Demo logins (password `chips123`, override with `DEMO_PASSWORD`): `customer@example.com` (customer) and `shop@example.com` (shopkeeper).

To run against a real Postgres instead, set `DATABASE_URL` for `npm start`. For tests, set `TEST_DATABASE_URL` and run `node --test --test-concurrency=1 test/*.test.js`. The test database's `public` schema is wiped for each test.

## Deploy to Render + Neon (current)

`render.yaml` is a Render Blueprint for one free web service: `npm ci && npm run build:ui`, then `node src/server.js`, which applies pending migrations on start and expires unanswered offers every 30 seconds.

1. In Render: **New → Blueprint**, connect GitHub and pick this repository. Render reads `render.yaml`.
2. When asked for `DATABASE_URL`, paste the Neon **pooled** connection string (Neon console → Connect; host contains `-pooler`, ends with `?sslmode=require`). It is stored in Render only, never in the repository.
3. Apply. Every push to `main` then deploys automatically.

`SEED_DEMO_DATA` is `false` because the Neon database already holds the shop, accounts and catalogue; the existing accounts keep their passwords. On a new, empty database set it to `true` once (and `DEMO_PASSWORD`).

Free-plan note: the service sleeps after 15 minutes without traffic, so the next visit takes about a minute while it starts.

## Deploy to Netlify + Neon (earlier setup)

1. **Create a Neon database.** In Neon, create a project and copy its **pooled** connection string (host contains `-pooler`, ends with `?sslmode=require`). Alternatively, install the Netlify DB (Neon) extension on the site, which sets `NETLIFY_DATABASE_URL` for you; the app reads either variable.
2. **Create the Netlify site.** Add new site → Import from Git → pick this repository and branch. `netlify.toml` already sets the build command, publish folder, functions and redirects.
3. **Set environment variables** (Site configuration → Environment variables, scopes *Builds* and *Functions*):
   - `DATABASE_URL`: the Neon connection string (skip if you used Netlify DB).
   - `SEED_DEMO_DATA` = `true` to create the demo shop, accounts and order BC1024 on first deploy. Leave it unset for real use.
   - `DEMO_PASSWORD`: set your own password for the demo accounts, because the site is public.
   - `DB_AUTO_SETUP` = `true` if the build cannot reach the database (e.g. CLI deploys with `--no-build`). The API function then applies migrations, and the seed when enabled, on its first start.
   - Optional: `OFFER_TTL_MINUTES` (default 30).
4. **Deploy.** Every deploy runs `npm run db:setup`, which applies pending migrations (and seeds when enabled). Migrations run once each, under an advisory lock.

What runs where:
- `public/`: static UI served by Netlify's CDN.
- `netlify/functions/api.js`: the Express API via `serverless-http`; `/api/*` is rewritten to it.
- `netlify/functions/expire-offers.js`: scheduled every 5 minutes to expire unanswered offers. Requests also expire overdue offers on the fly.
- The mock payment gateway keeps its state in Postgres (`mock_gateway_*` tables), because function instances share no memory.

Free-tier notes: Netlify's free plan has a monthly credit cap with no top-ups, so going over pauses the sites until the next cycle. Neon's free compute scales to zero when idle, so the first request after a quiet period is slower.

## Workflow

Each **order item** has its own preparation status, so a mixed cart (fresh + ready-made) progresses item by item.

```
PENDING_SHOP_CONFIRMATION
 ├─ FULL    → SHOP_ACCEPTED ───────────────────────────────┐
 ├─ PARTIAL → PARTIALLY_ACCEPTED → AWAITING_CUSTOMER_APPROVAL
 │                                  ├─ accept  → CUSTOMER_ACCEPTED ┤
 │                                  ├─ decline → CUSTOMER_DECLINED  │
 │                                  └─ timeout → OFFER_EXPIRED      │
 └─ REJECT  → REJECTED_BY_SHOP                                     ▼
                     PREPARING → READY_FOR_PACKING → PACKED → OUT_FOR_DELIVERY → DELIVERED
```

`SHOP_ACCEPTED` is an addition to the requested status list. A full acceptance needs no customer step (the customer already agreed to that quantity and price), but it should not be labelled `CUSTOMER_ACCEPTED`.

Rules enforced on the server:
- `PREPARING` can only be reached from `SHOP_ACCEPTED` or `CUSTOMER_ACCEPTED`, so preparation never starts before approval.
- Only the customer who owns the order can accept or decline. A shopkeeper gets 403, other customers get 404.
- Offers expire after `OFFER_TTL_MINUTES` (default 30) and are never accepted automatically.
- A decision cannot change the product or preparation type: the API rejects substitution fields and a DB trigger blocks the change.
- Partial decisions require `0 < acceptedQuantity < requestedQuantity`, `accepted + unavailable = requested`, `0 < revisedPrice <= accepted × unit price`, and a preparation time of 1–240 minutes. A DB trigger enforces the quantity and price invariants as well.

## API

All endpoints except login need `Authorization: Bearer <token>`. Mutating endpoints need an `Idempotency-Key` header (8–128 chars). Retrying with the same key replays the stored response (`Idempotent-Replayed: true`). Reusing a key for a different request returns 422. Money is in **integer paise**; prices are line totals.

| Method & path | Who | Purpose |
|---|---|---|
| `POST /api/auth/login` | anyone | `{email, password}` → `{token, user}` |
| `GET /api/products` | any | Catalogue |
| `POST /api/orders` | customer | `{paymentMethod: COD\|ONLINE, items:[{productId, quantity}]}` |
| `GET /api/orders`, `GET /api/orders/:id` | customer: own orders; shopkeeper: their shop | Orders with items, payment and audit trail |
| `POST /api/shop/orders/:orderId/items/:itemId/decision` | shopkeeper | `{decision:"FULL", estimatedPreparationMinutes, note?}` · `{decision:"PARTIAL", acceptedQuantity, unavailableQuantity, revisedPrice, estimatedPreparationMinutes, note?}` · `{decision:"REJECT", reason?}` |
| `POST /api/orders/:orderId/items/:itemId/offer/accept` | customer | Accept a partial offer |
| `POST /api/orders/:orderId/items/:itemId/offer/decline` | customer | `{reason?}` |
| `POST /api/shop/orders/:orderId/items/:itemId/status` | shopkeeper | `{status: PREPARING\|READY_FOR_PACKING\|PACKED\|OUT_FOR_DELIVERY\|DELIVERED}` |
| `GET /api/notifications`, `POST /api/notifications/:id/read` | any | In-app notifications |

Errors: `{ "error": { "code", "message", "details" } }`. Codes include `VALIDATION_ERROR` (400), `FORBIDDEN` (403), `NOT_FOUND` (404), `INVALID_STATUS_TRANSITION`, `ITEM_ALREADY_DECIDED`, `CUSTOMER_APPROVAL_REQUIRED`, `OFFER_EXPIRED`, `OFFER_NOT_OPEN`, `INSUFFICIENT_STOCK`, `CONCURRENT_MODIFICATION` (409) and `IDEMPOTENCY_KEY_REUSED` (422).

## Stock, payments, notifications

- **Stock:** on a FULL or PARTIAL decision the accepted quantity is reserved. The reservation is released on decline or expiry and becomes `DEDUCTED` when preparation starts. Each item has exactly one reservation (`UNIQUE(order_item_id)`), the stock decrement is conditional, and reservation updates are guarded by status. Every mutation runs in a transaction that locks the item row (`SELECT … FOR UPDATE`) and compare-and-sets `order_items.version`. Requests sharing an idempotency key are serialised with a Postgres advisory lock.
- **Payments** (`src/services/paymentService.js`). While a decision is pending, the item counts at its original price. A partial offer only becomes payable once the customer approves it.
  - COD: `cod_amount_due` follows the approved total.
  - Online, authorize mode (default): the order total is authorized at checkout. Once every item is decided, exactly the approved amount is captured and the rest of the hold is released. If nothing is approved, the authorization is voided.
  - Online, charge-at-checkout mode (`gateway.captureAtCheckout = true`): any excess is refunded once, keyed by the target amount.
  - Every gateway call carries an idempotency key and is recorded in `payment_transactions`.
- **Gateway:** `src/payments/mockGateway.js`. Replace it with a real adapter that has the same five async methods (`authorize`, `charge`, `capture`, `void`, `refund`). For a real network gateway, move the calls into an outbox processed after commit.
- **Notifications:** stored in `notifications` (in-app) and fanned out after commit to any `channels` passed to `createApp` (SMS, push, email adapters).
- **Audit:** `order_item_events` is append-only (enforced by triggers) and records every shopkeeper, customer and system decision.

## Layout

```
src/app.js                     app factory (DI: db, clock, gateway, channels)
src/runtime.js                 shared app + connection pool for functions and the dev server
src/server.js                  local dev server (embedded PGlite unless DATABASE_URL is set)
netlify/functions/             api (REST API) and expire-offers (scheduled)
netlify.toml                   Netlify build, functions, schedule, redirects
render.yaml                    Render Blueprint (current host)
src/db/index.js                Postgres / PGlite adapter + migration runner
src/db/setup.js                deploy-time migrate (+ optional demo seed)
src/db/migrations/*.sql        001 base schema, 002 partial-acceptance fields/tables, 003 mock gateway state
src/domain/                    statuses + transitions, validation, errors
src/services/                  orders/workflow, payments, stock, audit, notifications
src/middleware/                auth (bearer tokens, scrypt), idempotency
src/routes/api.js              REST endpoints
public/                        customer + shopkeeper UI
test/*.test.js                 workflow, payment, idempotency, concurrency and Netlify handler tests
```
