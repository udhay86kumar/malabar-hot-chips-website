'use strict';
const crypto = require('crypto');
const express = require('express');
const { AppError, badRequest } = require('../domain/errors');
const { verifyPassword, authenticate, requireRole } = require('../middleware/auth');

function intParam(value, name) {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0 || n > 2147483647) throw badRequest(`Invalid ${name}`);
  return n;
}

/** Express 5 forwards rejected promises from async handlers to the error middleware. */
function createApiRouter({ db, sweep, orders, notifications, runIdempotent }) {
  const router = express.Router();

  router.get('/health', async (_req, res) => {
    await db.one('SELECT 1 AS ok');
    res.json({ ok: true });
  });

  // ----- auth -----
  router.post('/auth/login', async (req, res) => {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string') throw badRequest('email and password are required');
    const user = await db.one('SELECT * FROM users WHERE lower(email) = lower($1)', [email.trim()]);
    if (!user || !verifyPassword(password, user.password_hash)) throw new AppError(401, 'INVALID_CREDENTIALS', 'Incorrect email or password');
    const token = crypto.randomBytes(32).toString('hex');
    await db.query('INSERT INTO auth_tokens (token, user_id) VALUES ($1, $2)', [token, user.id]);
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role, shopId: user.shop_id } });
  });

  // ----- catalogue (public: the homepage shows it to signed-out visitors) -----
  router.get('/products', async (_req, res) => {
    const rows = await db.query('SELECT * FROM products WHERE active ORDER BY id');
    res.json({
      products: rows.map((p) => ({
        id: p.id, sku: p.sku, name: p.name, unitLabel: p.unit_label, price: p.price_paise,
        preparationType: p.preparation_type, availableQuantity: p.available_quantity, imageUrl: p.image_url,
      })),
    });
  });

  router.use(authenticate(db));

  router.get('/auth/me', (req, res) => {
    const u = req.user;
    res.json({ user: { id: u.id, name: u.name, email: u.email, role: u.role, shopId: u.shop_id } });
  });
  router.post('/auth/logout', async (req, res) => {
    await db.query('DELETE FROM auth_tokens WHERE token = $1', [req.token]);
    res.status(204).end();
  });

  // ----- orders (customer + shopkeeper, scoped to the caller) -----
  router.get('/orders', async (req, res) => {
    await sweep();
    res.json({ orders: await orders.listOrders(db, req.user) });
  });
  router.get('/orders/:orderId', async (req, res) => {
    await sweep();
    res.json({ order: await orders.getOrder(db, req.user, intParam(req.params.orderId, 'order id')) });
  });
  router.post('/orders', requireRole('CUSTOMER'), async (req, res) => {
    await runIdempotent(req, res, async (t) => ({ status: 201, body: { order: await orders.createOrder(t, req.user, req.body) } }));
  });

  // ----- customer: respond to a partial offer -----
  const itemIds = (req) => [intParam(req.params.orderId, 'order id'), intParam(req.params.itemId, 'item id')];

  router.post('/orders/:orderId/items/:itemId/offer/accept', requireRole('CUSTOMER'), async (req, res) => {
    await sweep();
    const [orderId, itemId] = itemIds(req);
    await runIdempotent(req, res, async (t) => ({ body: await orders.acceptOffer(t, req.user, orderId, itemId) }));
  });
  router.post('/orders/:orderId/items/:itemId/offer/decline', requireRole('CUSTOMER'), async (req, res) => {
    await sweep();
    const [orderId, itemId] = itemIds(req);
    await runIdempotent(req, res, async (t) => ({ body: await orders.declineOffer(t, req.user, orderId, itemId, req.body) }));
  });

  // ----- shopkeeper -----
  router.post('/shop/orders/:orderId/items/:itemId/decision', requireRole('SHOPKEEPER'), async (req, res) => {
    const [orderId, itemId] = itemIds(req);
    await runIdempotent(req, res, async (t) => ({ body: { order: await orders.shopDecision(t, req.user, orderId, itemId, req.body) } }));
  });
  router.post('/shop/orders/:orderId/items/:itemId/status', requireRole('SHOPKEEPER'), async (req, res) => {
    await sweep();
    const [orderId, itemId] = itemIds(req);
    await runIdempotent(req, res, async (t) => ({ body: await orders.updateStatus(t, req.user, orderId, itemId, req.body) }));
  });

  router.post('/shop/orders/:orderId/items/:itemId/step', requireRole('SHOPKEEPER'), async (req, res) => {
    const [orderId, itemId] = itemIds(req);
    await runIdempotent(req, res, async (t) => ({ body: await orders.updateStep(t, req.user, orderId, itemId, req.body) }));
  });

  // ----- notifications -----
  router.get('/notifications', async (req, res) => {
    await sweep();
    res.json({ notifications: await notifications.listForUser(db, req.user.id, { unreadOnly: req.query.unread === 'true' }) });
  });
  router.post('/notifications/:id/read', async (req, res) => {
    const changed = await notifications.markRead(db, req.user.id, intParam(req.params.id, 'notification id'));
    if (!changed) throw new AppError(404, 'NOT_FOUND', 'Notification not found');
    res.status(204).end();
  });

  return router;
}

module.exports = { createApiRouter };
