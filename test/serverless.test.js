'use strict';
const { test, describe, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { setup, closeAll } = require('./helpers');

afterEach(closeAll);

describe('serverless deployment', () => {
  test('mock gateway keeps its state in Postgres, so captures work across function instances', async () => {
    const t = await setup({ persistGateway: true });
    const order = await t.placeOrder([{ productId: t.ids.freshBananaId, quantity: 6 }, { productId: t.ids.readyBananaId, quantity: 1 }], 'ONLINE');
    const [freshItem, readyItem] = order.items;
    await t.shop.post(t.decisionUrl(order, readyItem), { decision: 'FULL', estimatedPreparationMinutes: 5 });
    await t.shop.post(t.decisionUrl(order, freshItem), t.partialBody);
    t.gateway.memory.intents.clear(); // a different instance would have no memory of the authorization
    const res = await t.customer.post(t.acceptUrl(order, freshItem));
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.equal(res.body.order.payment.capturedAmount, 59000);
    const intent = await t.db.one('SELECT authorized, captured, status FROM mock_gateway_intents');
    assert.deepEqual(intent, { authorized: 84000, captured: 59000, status: 'CAPTURED' });
  });

  test('concurrent duplicate requests apply once', async () => {
    const t = await setup();
    const order = await t.placeOrder([{ productId: t.ids.freshBananaId, quantity: 6 }]);
    const item = order.items[0];

    const decisions = await Promise.all(Array.from({ length: 5 }, () => t.shop.post(t.decisionUrl(order, item), t.partialBody)));
    assert.equal(decisions.filter((r) => r.status === 200).length, 1, decisions.map((r) => r.status).join(','));
    assert.ok(decisions.filter((r) => r.status !== 200).every((r) => r.status === 409));
    assert.equal(await t.stockOf(t.ids.freshBananaId), 16);

    const sameKey = await Promise.all(Array.from({ length: 5 }, () => t.customer.post(t.acceptUrl(order, item), {}, 'same-key-concurrent')));
    assert.ok(sameKey.every((r) => r.status === 200), sameKey.map((r) => r.status).join(','));
    const accepted = (await t.eventsOf(item.id)).filter((e) => e.action === 'CUSTOMER_ACCEPTED_OFFER');
    assert.equal(accepted.length, 1);
    assert.equal((await t.notificationsOf(t.ids.shopkeeperId)).filter((n) => n.type === 'OFFER_ACCEPTED').length, 1);
  });

  test('Netlify function handler serves the API under both path prefixes', async () => {
    const saved = { DATABASE_URL: process.env.DATABASE_URL, NETLIFY_DATABASE_URL: process.env.NETLIFY_DATABASE_URL, PGLITE_DIR: process.env.PGLITE_DIR };
    process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || '';
    delete process.env.NETLIFY_DATABASE_URL;
    delete process.env.PGLITE_DIR;
    try {
      const { getRuntime } = require('../src/runtime');
      const { migrate } = require('../src/db');
      const { seed } = require('../src/db/seed');
      const { db } = await getRuntime();
      if (process.env.TEST_DATABASE_URL) await db.exec('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
      await migrate(db);
      await seed(db);
      const { handler } = require('../netlify/functions/api');
      const call = (path, { method = 'GET', body, token } = {}) => handler({
        httpMethod: method,
        path,
        headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
        multiValueHeaders: {},
        queryStringParameters: {},
        body: body ? JSON.stringify(body) : null,
        isBase64Encoded: false,
      }, {});

      const login = await call('/api/auth/login', { method: 'POST', body: { email: 'shop@example.com', password: 'chips123' } });
      assert.equal(login.statusCode, 200, login.body);
      const { token } = JSON.parse(login.body);
      const me = await call('/.netlify/functions/api/auth/me', { token });
      assert.equal(me.statusCode, 200, me.body);
      assert.equal(JSON.parse(me.body).user.role, 'SHOPKEEPER');

      const { handler: expire } = require('../netlify/functions/expire-offers');
      const swept = await expire({}, {});
      assert.equal(swept.statusCode, 200);
      await db.close();
    } finally {
      for (const [k, v] of Object.entries(saved)) if (v === undefined) delete process.env[k]; else process.env[k] = v;
    }
  });
});
