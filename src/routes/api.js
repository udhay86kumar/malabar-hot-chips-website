'use strict';
const crypto = require('crypto');
const express = require('express');
const { AppError, badRequest } = require('../domain/errors');
const { verifyPassword, authenticate, requireRole } = require('../middleware/auth');

function intParam(value, name) {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) throw badRequest(`Invalid ${name}`);
  return n;
}

function createApiRouter({ db, sweep, orders, notifications, runIdempotent }) {
  const router = express.Router();
  const wrap = (fn) => (req, res, next) => {
    try {
      fn(req, res, next);
    } catch (err) {
      next(err);
    }
  };

  // ----- auth -----
  router.post('/auth/login', wrap((req, res) => {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string') throw badRequest('email and password are required');
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.trim());
    if (!user || !verifyPassword(password, user.password_hash)) throw new AppError(401, 'INVALID_CREDENTIALS', 'Incorrect email or password');
    const token = crypto.randomBytes(32).toString('hex');
    db.prepare('INSERT INTO auth_tokens (token, user_id) VALUES (?, ?)').run(token, user.id);
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role, shopId: user.shop_id } });
  }));

  router.use(authenticate(db));

  router.get('/auth/me', (req, res) => {
    const u = req.user;
    res.json({ user: { id: u.id, name: u.name, email: u.email, role: u.role, shopId: u.shop_id } });
  });
  router.post('/auth/logout', wrap((req, res) => {
    db.prepare('DELETE FROM auth_tokens WHERE token = ?').run(req.token);
    res.status(204).end();
  }));

  // ----- catalogue -----
  router.get('/products', wrap((_req, res) => {
    const rows = db.prepare('SELECT * FROM products WHERE active = 1 ORDER BY id').all();
    res.json({
      products: rows.map((p) => ({
        id: p.id, sku: p.sku, name: p.name, unitLabel: p.unit_label, price: p.price_paise,
        preparationType: p.preparation_type, availableQuantity: p.available_quantity,
      })),
    });
  }));

  // ----- orders (customer + shopkeeper, scoped to the caller) -----
  router.get('/orders', wrap((req, res) => {
    sweep();
    res.json({ orders: orders.listOrders(req.user) });
  }));
  router.get('/orders/:orderId', wrap((req, res) => {
    sweep();
    res.json({ order: orders.getOrder(req.user, intParam(req.params.orderId, 'order id')) });
  }));
  router.post('/orders', requireRole('CUSTOMER'), wrap((req, res) => {
    runIdempotent(req, res, () => ({ status: 201, body: { order: orders.createOrder(req.user, req.body) } }));
  }));

  // ----- customer: respond to a partial offer -----
  const itemIds = (req) => [intParam(req.params.orderId, 'order id'), intParam(req.params.itemId, 'item id')];

  router.post('/orders/:orderId/items/:itemId/offer/accept', requireRole('CUSTOMER'), wrap((req, res) => {
    sweep();
    const [orderId, itemId] = itemIds(req);
    runIdempotent(req, res, () => ({ body: orders.acceptOffer(req.user, orderId, itemId) }));
  }));
  router.post('/orders/:orderId/items/:itemId/offer/decline', requireRole('CUSTOMER'), wrap((req, res) => {
    sweep();
    const [orderId, itemId] = itemIds(req);
    runIdempotent(req, res, () => ({ body: orders.declineOffer(req.user, orderId, itemId, req.body) }));
  }));

  // ----- shopkeeper -----
  router.post('/shop/orders/:orderId/items/:itemId/decision', requireRole('SHOPKEEPER'), wrap((req, res) => {
    const [orderId, itemId] = itemIds(req);
    runIdempotent(req, res, () => ({ body: { order: orders.shopDecision(req.user, orderId, itemId, req.body) } }));
  }));
  router.post('/shop/orders/:orderId/items/:itemId/status', requireRole('SHOPKEEPER'), wrap((req, res) => {
    sweep();
    const [orderId, itemId] = itemIds(req);
    runIdempotent(req, res, () => ({ body: orders.updateStatus(req.user, orderId, itemId, req.body) }));
  }));

  // ----- notifications -----
  router.get('/notifications', wrap((req, res) => {
    sweep();
    res.json({ notifications: notifications.listForUser(req.user.id, { unreadOnly: req.query.unread === 'true' }) });
  }));
  router.post('/notifications/:id/read', wrap((req, res) => {
    const changed = notifications.markRead(req.user.id, intParam(req.params.id, 'notification id'));
    if (!changed) throw new AppError(404, 'NOT_FOUND', 'Notification not found');
    res.status(204).end();
  }));

  return router;
}

module.exports = { createApiRouter };
