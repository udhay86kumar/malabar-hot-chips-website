'use strict';
const path = require('path');
const express = require('express');
const { AppError } = require('./domain/errors');
const { MockPaymentGateway } = require('./payments/mockGateway');
const { createAuditService } = require('./services/auditService');
const { createNotificationService } = require('./services/notificationService');
const { createStockService } = require('./services/stockService');
const { createPaymentService } = require('./services/paymentService');
const { createOrderService } = require('./services/orderService');
const { createIdempotency } = require('./middleware/idempotency');
const { createApiRouter } = require('./routes/api');

const DEFAULT_CONFIG = {
  offerTtlMinutes: Number(process.env.OFFER_TTL_MINUTES || 30),
  orderCodePrefix: process.env.ORDER_CODE_PREFIX || 'BC',
  orderCodeOffset: 1023, // first order is BC1024
  // Lazy expiry on requests runs at most this often per instance; the scheduled function covers idle periods.
  sweepIntervalMs: 15_000,
};

const systemClock = { now: () => new Date() };

/** Builds the services and the Express app. `db` must already be migrated (see src/db). */
function createApp({ db, clock = systemClock, gateway = new MockPaymentGateway(), config = {}, channels = [], serveStatic = true }) {
  const cfg = { ...DEFAULT_CONFIG, ...config };
  const notifications = createNotificationService(clock, channels);
  const audit = createAuditService(clock);
  const stock = createStockService(clock);
  const payments = createPaymentService(clock, gateway);
  const orders = createOrderService({ clock, config: cfg, audit, stock, payments, notifications });
  const runIdempotent = createIdempotency(db, clock);

  let lastSweep = -Infinity;
  /** Expires overdue offers before requests that read or act on them. */
  async function sweep({ force = false } = {}) {
    const nowMs = clock.now().getTime();
    if (!force && clock === systemClock && nowMs - lastSweep < cfg.sweepIntervalMs) return 0;
    lastSweep = nowMs;
    return db.tx((t) => orders.expireDueOffers(t));
  }

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1); // behind the host's proxy (Render): req.ip and req.protocol come from it
  // Same security headers the Netlify setup sent (netlify.toml), for hosts that run this server directly.
  app.use((_req, res, next) => {
    res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'X-Frame-Options': 'DENY' });
    next();
  });
  app.use(express.json({ limit: '32kb' }));
  const router = createApiRouter({ db, sweep, orders, notifications, runIdempotent });
  // Netlify rewrites /api/* to the function; depending on the runtime the path arrives with either prefix.
  app.use(['/api', '/.netlify/functions/api'], router);
  if (serveStatic) app.use(express.static(path.join(__dirname, '..', 'public')));

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err instanceof AppError) {
      return res.status(err.status).json({ error: { code: err.code, message: err.message, details: err.details } });
    }
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: { code: 'INVALID_JSON', message: 'Request body is not valid JSON' } });
    }
    if (err.code && String(err.code).startsWith('23')) { // Postgres integrity-constraint violation class
      return res.status(409).json({ error: { code: 'CONSTRAINT_VIOLATION', message: 'The change conflicts with the current state of the order' } });
    }
    if (err.code === '40001' || err.code === '40P01') {
      return res.status(409).json({ error: { code: 'CONCURRENT_MODIFICATION', message: 'Please retry the request' } });
    }
    console.error(err);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' } });
  });

  app.locals.services = { db, orders, payments, stock, notifications, gateway, sweep };
  return app;
}

module.exports = { createApp };
