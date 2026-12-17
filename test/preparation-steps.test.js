'use strict';
const { test, describe, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { setup, closeAll } = require('./helpers');

afterEach(closeAll);

const stepUrl = (o, i) => `/api/shop/orders/${o.id}/items/${i.id}/step`;

describe('kitchen steps (drive the customer preparation animation)', () => {
  test('100 g fresh banana chips at ₹50 are on the menu', async () => {
    const t = await setup();
    const p = (await t.customer.get('/api/products')).body.products.find((x) => x.sku === 'FRESH-BANANA-100');
    assert.equal(p.name, 'Fresh Banana Chips');
    assert.equal(p.unitLabel, '100 g pack');
    assert.equal(p.price, 5000);
    assert.equal(p.preparationType, 'FRESH');
  });

  test('steps only move forward, only while preparing, and only by the shop', async () => {
    const t = await setup();
    const order = await t.placeOrder([{ productId: t.ids.freshBanana100Id, quantity: 2 }]);
    const item = order.items[0];

    let r = await t.shop.post(stepUrl(order, item), { step: 'FRYING' });
    assert.equal(r.status, 409);
    assert.equal(r.body.error.code, 'STEP_NOT_ALLOWED', 'no steps before preparation starts');

    await t.shop.post(t.decisionUrl(order, item), { decision: 'FULL', estimatedPreparationMinutes: 15 });
    r = await t.shop.post(t.statusUrl(order, item), { status: 'PREPARING' });
    const started = r.body.order.items[0];
    assert.equal(started.preparationStep, 'SLICING', 'preparation starts at slicing');
    assert.equal(started.preparationStartedAt, t.clock.now().toISOString());

    assert.equal((await t.customer.post(stepUrl(order, item), { step: 'FRYING' })).status, 403);
    assert.equal((await t.shop.post(stepUrl(order, item), { step: 'BOILING' })).status, 400);

    t.clock.advanceMinutes(4);
    r = await t.shop.post(stepUrl(order, item), { step: 'FRYING' });
    assert.equal(r.status, 200);
    assert.equal(r.body.order.items[0].preparationStep, 'FRYING');
    assert.equal(r.body.order.items[0].preparationStepAt, t.clock.now().toISOString());

    r = await t.shop.post(stepUrl(order, item), { step: 'FRYING' });
    assert.equal(r.body.unchanged, true, 'repeating the current step is a no-op');
    r = await t.shop.post(stepUrl(order, item), { step: 'SLICING' });
    assert.equal(r.status, 409);
    assert.equal(r.body.error.code, 'STEP_BACKWARDS');

    await t.shop.post(stepUrl(order, item), { step: 'SEASONING' });
    r = await t.shop.post(t.statusUrl(order, item), { status: 'READY_FOR_PACKING' });
    assert.equal(r.status, 200);
    assert.equal((await t.shop.post(stepUrl(order, item), { step: 'SEASONING' })).status, 409, 'no steps after preparing');

    const actions = (await t.eventsOf(item.id)).map((e) => e.action);
    assert.deepEqual(actions.filter((a) => a.startsWith('STEP_')), ['STEP_FRYING', 'STEP_SEASONING'], 'each real step is audited once');
  });

  test('shop may skip straight to ready for packing', async () => {
    const t = await setup();
    const order = await t.placeOrder([{ productId: t.ids.freshBanana100Id, quantity: 1 }]);
    const item = order.items[0];
    await t.shop.post(t.decisionUrl(order, item), { decision: 'FULL', estimatedPreparationMinutes: 15 });
    await t.shop.post(t.statusUrl(order, item), { status: 'PREPARING' });
    const r = await t.shop.post(t.statusUrl(order, item), { status: 'READY_FOR_PACKING' });
    assert.equal(r.status, 200);
  });
});
