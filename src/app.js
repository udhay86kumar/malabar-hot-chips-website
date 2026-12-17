'use strict';
const path = require('path');
const express = require('express');
const { openDatabase, migrate } = require('./db');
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
};

const systemClock = { now: () => new Date() };

function createApp({ db = openDatabase(':memory:'), clock = systemClock, gateway = new MockPaymentGateway(), config = {}, channels = [] } = {}) {
  migrate(db);
  const cfg = { ...DEFAULT_CONFIG, ...config };
  const notifications = createNotificationService(db, clock, channels);

  /** Runs fn in an IMMEDIATE transaction (serialises writers) and only then dispatches notifications. */
  function tx(fn) {
    let result;
    try {
      result = db.transaction(fn).immediate();
    } catch (err) {
      notifications.discard();
      throw err;
    }
    notifications.flush();
    return result;
  }

  const audit = createAuditService(db, clock);
  const stock = createStockService(db, clock);
  const payments = createPaymentService(db, clock, gateway);
  const orders = createOrderService({ db, clock, config: cfg, audit, stock, payments, notifications });
  const sweep = () => tx(() => orders.expireDueOffers());
  const runIdempotent = createIdempotency(db, clock, tx);

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '32kb' }));
  app.use('/api', createApiRouter({ db, sweep, orders, notifications, runIdempotent }));
  app.use(express.static(path.join(__dirname, '..', 'public')));

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err instanceof AppError) {
      return res.status(err.status).json({ error: { code: err.code, message: err.message, details: err.details } });
    }
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: { code: 'INVALID_JSON', message: 'Request body is not valid JSON' } });
    }
    if (err.code && String(err.code).startsWith('SQLITE_CONSTRAINT')) {
      return res.status(409).json({ error: { code: 'CONSTRAINT_VIOLATION', message: 'The change conflicts with the current state of the order' } });
    }
    console.error(err);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' } });
  });

  app.locals.services = { db, tx, orders, payments, stock, notifications, gateway, sweep };
  return app;
}

module.exports = { createApp };
