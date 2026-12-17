'use strict';
const crypto = require('crypto');
const request = require('supertest');
const { createApp } = require('../src/app');
const { openDatabase, migrate } = require('../src/db');
const { seed, DEMO_PASSWORD } = require('../src/db/seed');
const { MockPaymentGateway } = require('../src/payments/mockGateway');

function testClock(start = '2026-12-17T10:00:00.000Z') {
  let t = new Date(start).getTime();
  return { now: () => new Date(t), advanceMinutes: (m) => { t += m * 60_000; } };
}

/** Opens a fresh database: TEST_DATABASE_URL (real Postgres, schema reset per test) or in-memory PGlite. */
async function freshDatabase() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) return openDatabase({ url: '' });
  const db = await openDatabase({ url, poolMax: 5 });
  await db.exec('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
  return db;
}

const open = new Set();
async function closeAll() {
  for (const db of open) await db.close();
  open.clear();
}

async function setup({ captureAtCheckout = false, persistGateway = false, config = {} } = {}) {
  const db = await freshDatabase();
  open.add(db);
  await migrate(db);
  const clock = testClock();
  const gateway = new MockPaymentGateway({ persist: persistGateway, captureAtCheckout });
  const app = createApp({ db, clock, gateway, config });
  const ids = await seed(db);
  const http = request(app);

  const tokens = {};
  for (const [name, email] of Object.entries({
    customer: 'customer@example.com', customer2: 'customer2@example.com', shop: 'shop@example.com', otherShop: 'othershop@example.com',
  })) {
    const res = await http.post('/api/auth/login').send({ email, password: DEMO_PASSWORD });
    tokens[name] = res.body.token;
  }

  const as = (who) => ({
    get: (url) => http.get(url).set('Authorization', `Bearer ${tokens[who]}`),
    post: (url, body = {}, key = crypto.randomUUID()) => {
      const r = http.post(url).set('Authorization', `Bearer ${tokens[who]}`);
      if (key) r.set('Idempotency-Key', key);
      return r.send(body);
    },
  });

  const customer = as('customer');
  const shop = as('shop');

  async function placeOrder(items, paymentMethod = 'COD', who = customer) {
    const res = await who.post('/api/orders', { paymentMethod, items });
    if (res.status !== 201) throw new Error(`order failed: ${JSON.stringify(res.body)}`);
    return res.body.order;
  }

  const decisionUrl = (o, i) => `/api/shop/orders/${o.id}/items/${i.id}/decision`;
  const statusUrl = (o, i) => `/api/shop/orders/${o.id}/items/${i.id}/status`;
  const acceptUrl = (o, i) => `/api/orders/${o.id}/items/${i.id}/offer/accept`;
  const declineUrl = (o, i) => `/api/orders/${o.id}/items/${i.id}/offer/decline`;

  const stockOf = async (productId) => (await db.one('SELECT available_quantity FROM products WHERE id = $1', [productId])).available_quantity;
  const notificationsOf = (userId) => db.query('SELECT * FROM notifications WHERE user_id = $1 ORDER BY id', [userId]);
  const eventsOf = (itemId) => db.query('SELECT * FROM order_item_events WHERE order_item_id = $1 ORDER BY id', [itemId]);

  // BC1024 scenario: 6 packs requested, shop can make 4 for ₹480 in 15 minutes.
  const partialBody = { decision: 'PARTIAL', acceptedQuantity: 4, unavailableQuantity: 2, revisedPrice: 48000, estimatedPreparationMinutes: 15, note: 'Only 4 packs of fresh bananas left today' };

  return {
    db, clock, gateway, app, ids, http, tokens, as, customer, shop, placeOrder,
    decisionUrl, statusUrl, acceptUrl, declineUrl, stockOf, notificationsOf, eventsOf, partialBody,
  };
}

module.exports = { setup, closeAll };
