# Malabar Hot Chips

Storefront for fresh and ready-made chips, with a shopkeeper **partial-acceptance workflow** for fresh/hot chips orders.

Stack: Node.js (>= 20), Express, SQLite (better-sqlite3), vanilla HTML/CSS/JS (no build step), `node:test` + supertest.

```bash
npm install
npm start          # http://localhost:3000. Creates data/app.sqlite, runs migrations, seeds demo order BC1024
npm test
npm run migrate    # apply migrations only
```

Demo logins (password `chips123`): `customer@example.com` (customer) and `shop@example.com` (shopkeeper).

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

- **Stock:** on a FULL or PARTIAL decision the accepted quantity is reserved. The reservation is released on decline or expiry and becomes `DEDUCTED` when preparation starts. Each item has exactly one reservation (`UNIQUE(order_item_id)`), and updates are guarded by status. Every mutation runs in a `BEGIN IMMEDIATE` transaction with a compare-and-set on `order_items.version`.
- **Payments** (`src/services/paymentService.js`). While a decision is pending, the item counts at its original price. A partial offer only becomes payable once the customer approves it.
  - COD: `cod_amount_due` follows the approved total.
  - Online, authorize mode (default): the order total is authorized at checkout. Once every item is decided, exactly the approved amount is captured and the rest of the hold is released. If nothing is approved, the authorization is voided.
  - Online, charge-at-checkout mode (`gateway.captureAtCheckout = true`): any excess is refunded once, keyed by the target amount.
  - Every gateway call carries an idempotency key and is recorded in `payment_transactions`.
- **Gateway:** `src/payments/mockGateway.js`. Replace it with a real adapter that has the same five methods (`authorize`, `charge`, `capture`, `void`, `refund`). For a real network gateway, move the calls into an outbox processed after commit.
- **Notifications:** stored in `notifications` (in-app) and fanned out after commit to any `channels` passed to `createApp` (SMS, push, email adapters).
- **Audit:** `order_item_events` is append-only (enforced by triggers) and records every shopkeeper, customer and system decision.

## Layout

```
src/app.js                     app factory (DI: db, clock, gateway, channels)
src/server.js                  entry point, seed, expiry sweeper
src/db/migrations/*.sql        001 base schema, 002 partial-acceptance fields/tables
src/domain/                    statuses + transitions, validation, errors
src/services/                  orders/workflow, payments, stock, audit, notifications
src/middleware/                auth (bearer tokens, scrypt), idempotency
src/routes/api.js              REST endpoints
public/                        customer + shopkeeper UI
test/workflow.test.js          automated tests
```
