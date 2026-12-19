'use strict';
const { test, describe, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { setup, closeAll } = require('./helpers');

afterEach(closeAll);

const fresh6 = (ids) => [{ productId: ids.freshBananaId, quantity: 6 }];

describe('full acceptance', () => {
  test('shop accepts the full quantity; preparation can start without a customer step', async () => {
    const t = await setup();
    const order = await t.placeOrder(fresh6(t.ids));
    assert.equal(order.orderCode, 'BC1024');
    assert.equal(order.items[0].imageUrl, '/img/products/fresh-banana-chips.svg', 'order items carry the product thumbnail');
    const products = (await t.customer.get('/api/products')).body.products;
    assert.ok(products.every((p) => /^\/img\/(products|home)\/.+\.(svg|webp)$/.test(p.imageUrl)), 'every product has a thumbnail');
    const item = order.items[0];
    assert.equal(item.preparationStatus, 'PENDING_SHOP_CONFIRMATION');
    assert.equal(item.requestedQuantity, 6);
    assert.equal(item.preparationType, 'FRESH');
    assert.equal(item.originalPrice, 75000);

    const res = await t.shop.post(t.decisionUrl(order, item), { decision: 'FULL', estimatedPreparationMinutes: 15 });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    const decided = res.body.order.items[0];
    assert.equal(decided.preparationStatus, 'SHOP_ACCEPTED');
    assert.equal(decided.acceptedQuantity, 6);
    assert.equal(decided.unavailableQuantity, 0);
    assert.equal(decided.revisedPrice, 75000);
    assert.equal(res.body.order.payableTotal, 75000);
    assert.equal((await t.stockOf(t.ids.freshBananaId)), 14, 'full quantity reserved');
    assert.ok((await t.notificationsOf(t.ids.customerId)).some((n) => n.type === 'ITEM_CONFIRMED'));

    const prep = await t.shop.post(t.statusUrl(order, item), { status: 'PREPARING' });
    assert.equal(prep.status, 200);
    assert.equal(prep.body.order.items[0].preparationStatus, 'PREPARING');
    assert.equal((await t.db.one('SELECT status FROM stock_reservations WHERE order_item_id = $1', [item.id])).status, 'DEDUCTED');
  });

  test('full acceptance fails cleanly when fresh-batch capacity is insufficient', async () => {
    const t = await setup();
    const order = await t.placeOrder([{ productId: t.ids.freshJackfruitId, quantity: 12 }]); // capacity 10
    const res = await t.shop.post(t.decisionUrl(order, order.items[0]), { decision: 'FULL', estimatedPreparationMinutes: 15 });
    assert.equal(res.status, 409);
    assert.equal(res.body.error.code, 'INSUFFICIENT_STOCK');
    const after = (await t.customer.get(`/api/orders/${order.id}`)).body.order.items[0];
    assert.equal(after.preparationStatus, 'PENDING_SHOP_CONFIRMATION');
    assert.equal((await t.stockOf(t.ids.freshJackfruitId)), 10);
  });
});

describe('partial acceptance', () => {
  test('creates an offer awaiting customer approval and notifies the customer (BC1024)', async () => {
    const t = await setup();
    const order = await t.placeOrder(fresh6(t.ids));
    const item = order.items[0];
    const res = await t.shop.post(t.decisionUrl(order, item), t.partialBody);
    assert.equal(res.status, 200, JSON.stringify(res.body));
    const offered = res.body.order.items[0];
    assert.equal(offered.preparationStatus, 'AWAITING_CUSTOMER_APPROVAL');
    assert.equal(offered.acceptedQuantity, 4);
    assert.equal(offered.unavailableQuantity, 2);
    assert.equal(offered.originalPrice, 75000);
    assert.equal(offered.revisedPrice, 50000);
    assert.equal(offered.estimatedPreparationMinutes, 15);
    assert.equal(offered.preparationType, 'FRESH', 'fresh item is never swapped for ready-made');
    assert.equal(offered.productId, t.ids.freshBananaId);
    assert.equal(offered.customerApprovedAt, null);
    assert.equal(res.body.order.status, 'AWAITING_CUSTOMER');
    assert.equal(res.body.order.payableTotal, 75000, 'payable only changes after customer approval');

    const statuses = (await t.eventsOf(item.id)).map((e) => e.to_status);
    assert.deepEqual(statuses, ['PENDING_SHOP_CONFIRMATION', 'PARTIALLY_ACCEPTED', 'AWAITING_CUSTOMER_APPROVAL']);
    const offerEvent = (await t.eventsOf(item.id))[1];
    assert.equal(offerEvent.actor_role, 'SHOPKEEPER');
    assert.equal(offerEvent.actor_user_id, t.ids.shopkeeperId);

    const n = (await t.notificationsOf(t.ids.customerId)).find((x) => x.type === 'PARTIAL_OFFER');
    assert.ok(n, 'customer notified');
    assert.match(n.body, /only 4 of the 6/);
    assert.match(n.body, /₹500\.00/);
    assert.match(n.body, /15 min/);
    assert.equal((await t.stockOf(t.ids.freshBananaId)), 16, 'offered quantity reserved once');
  });

  test('preparation cannot start before the customer approves', async () => {
    const t = await setup();
    const order = await t.placeOrder(fresh6(t.ids));
    await t.shop.post(t.decisionUrl(order, order.items[0]), t.partialBody);
    const res = await t.shop.post(t.statusUrl(order, order.items[0]), { status: 'PREPARING' });
    assert.equal(res.status, 409);
    assert.equal(res.body.error.code, 'CUSTOMER_APPROVAL_REQUIRED');
  });

  test('backend validates quantities, prices, preparation time and forbids substitution', async () => {
    const t = await setup();
    const order = await t.placeOrder(fresh6(t.ids));
    const item = order.items[0];
    const bad = [
      [{ acceptedQuantity: 0, unavailableQuantity: 6 }, 'acceptedQuantity'],
      [{ acceptedQuantity: -1, unavailableQuantity: 7 }, 'acceptedQuantity'],
      [{ acceptedQuantity: 6, unavailableQuantity: 0 }, 'acceptedQuantity'],
      [{ acceptedQuantity: 7, unavailableQuantity: -1 }, 'acceptedQuantity'],
      [{ acceptedQuantity: 2.5, unavailableQuantity: 3.5 }, 'acceptedQuantity'],
      [{ acceptedQuantity: '4', unavailableQuantity: 2 }, 'acceptedQuantity'],
      [{ unavailableQuantity: 1 }, 'unavailableQuantity'],
      [{ unavailableQuantity: undefined }, 'unavailableQuantity'],
      [{ revisedPrice: 50001 }, 'revisedPrice'],
      [{ revisedPrice: 0 }, 'revisedPrice'],
      [{ revisedPrice: 480.5 }, 'revisedPrice'],
      [{ estimatedPreparationMinutes: 0 }, 'estimatedPreparationMinutes'],
      [{ estimatedPreparationMinutes: 999 }, 'estimatedPreparationMinutes'],
      [{ estimatedPreparationMinutes: undefined }, 'estimatedPreparationMinutes'],
      [{ note: 'x'.repeat(501) }, 'note'],
      [{ preparationType: 'READY_MADE' }, 'preparationType'],
      [{ productId: t.ids.readyBananaId }, 'productId'],
      [{ decision: 'MAYBE' }, 'decision'],
    ];
    for (const [patch, field] of bad) {
      const res = await t.shop.post(t.decisionUrl(order, item), { ...t.partialBody, ...patch });
      assert.equal(res.status, 400, `${JSON.stringify(patch)} -> ${res.status}`);
      assert.equal(res.body.error.code, 'VALIDATION_ERROR');
      assert.equal(res.body.error.details.field, field, JSON.stringify(patch));
    }
    const after = (await t.shop.get(`/api/orders/${order.id}`)).body.order.items[0];
    assert.equal(after.preparationStatus, 'PENDING_SHOP_CONFIRMATION');
    assert.equal((await t.stockOf(t.ids.freshBananaId)), 20, 'nothing reserved by invalid requests');
  });
});

describe('rejection', () => {
  test('shop rejects the item; customer is notified and not charged', async () => {
    const t = await setup();
    const order = await t.placeOrder(fresh6(t.ids), 'ONLINE');
    const res = await t.shop.post(t.decisionUrl(order, order.items[0]), { decision: 'REJECT', reason: 'Fryer under maintenance' });
    assert.equal(res.status, 200);
    const o = res.body.order;
    assert.equal(o.items[0].preparationStatus, 'REJECTED_BY_SHOP');
    assert.equal(o.status, 'CANCELLED');
    assert.equal(o.payableTotal, 0);
    assert.equal(o.payment.status, 'VOIDED');
    assert.equal(o.payment.capturedAmount, 0);
    assert.equal((await t.stockOf(t.ids.freshBananaId)), 20);
    const n = (await t.notificationsOf(t.ids.customerId)).find((x) => x.type === 'ITEM_REJECTED');
    assert.match(n.body, /Fryer under maintenance/);
    const status = await t.shop.post(t.statusUrl(order, order.items[0]), { status: 'PREPARING' });
    assert.equal(status.status, 409);
  });
});

describe('customer approval', () => {
  test('customer accepts; shop notified; COD amount updated; preparation proceeds to delivery', async () => {
    const t = await setup();
    const order = await t.placeOrder(fresh6(t.ids), 'COD');
    const item = order.items[0];
    await t.shop.post(t.decisionUrl(order, item), t.partialBody);

    const res = await t.customer.post(t.acceptUrl(order, item));
    assert.equal(res.status, 200, JSON.stringify(res.body));
    const o = res.body.order;
    assert.equal(o.items[0].preparationStatus, 'CUSTOMER_ACCEPTED');
    assert.ok(o.items[0].customerApprovedAt);
    assert.equal(o.payableTotal, 50000);
    assert.equal(o.payment.codAmountDue, 50000);
    assert.ok((await t.notificationsOf(t.ids.shopkeeperId)).some((n) => n.type === 'OFFER_ACCEPTED'));
    assert.equal((await t.eventsOf(item.id)).at(-1).actor_role, 'CUSTOMER');

    for (const status of ['PREPARING', 'READY_FOR_PACKING', 'PACKED', 'OUT_FOR_DELIVERY', 'DELIVERED']) {
      const r = await t.shop.post(t.statusUrl(order, item), { status });
      assert.equal(r.status, 200, `${status}: ${JSON.stringify(r.body)}`);
      assert.equal(r.body.order.items[0].preparationStatus, status);
    }
    const types = (await t.notificationsOf(t.ids.customerId)).map((n) => n.type);
    assert.ok(types.includes('PREPARATION_STARTED'));
    assert.ok(types.includes('ITEM_READY'));
    const final = (await t.customer.get(`/api/orders/${order.id}`)).body.order;
    assert.equal(final.status, 'DELIVERED');
    assert.equal(final.payment.status, 'COLLECTED');
    assert.equal(final.payment.codAmountDue, 50000);
    assert.equal((await t.stockOf(t.ids.freshBananaId)), 16);
  });

  test('status steps cannot be skipped', async () => {
    const t = await setup();
    const order = await t.placeOrder(fresh6(t.ids));
    await t.shop.post(t.decisionUrl(order, order.items[0]), { decision: 'FULL', estimatedPreparationMinutes: 15 });
    const r = await t.shop.post(t.statusUrl(order, order.items[0]), { status: 'PACKED' });
    assert.equal(r.status, 409);
    assert.equal(r.body.error.code, 'INVALID_STATUS_TRANSITION');
    const r2 = await t.shop.post(t.statusUrl(order, order.items[0]), { status: 'CUSTOMER_ACCEPTED' });
    assert.equal(r2.status, 400, 'shop cannot accept on behalf of the customer');
  });
});

describe('customer decline and expiry', () => {
  test('customer declines; stock released; shop notified; item never prepared', async () => {
    const t = await setup();
    const order = await t.placeOrder(fresh6(t.ids), 'COD');
    const item = order.items[0];
    await t.shop.post(t.decisionUrl(order, item), t.partialBody);
    assert.equal((await t.stockOf(t.ids.freshBananaId)), 16);

    const res = await t.customer.post(t.declineUrl(order, item), { reason: 'Need all 6 for a party' });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    const o = res.body.order;
    assert.equal(o.items[0].preparationStatus, 'CUSTOMER_DECLINED');
    assert.equal(o.items[0].declineReason, 'Need all 6 for a party');
    assert.equal(o.status, 'CANCELLED');
    assert.equal(o.payableTotal, 0);
    assert.equal(o.payment.status, 'CANCELLED');
    assert.equal((await t.stockOf(t.ids.freshBananaId)), 20);
    const n = (await t.notificationsOf(t.ids.shopkeeperId)).find((x) => x.type === 'OFFER_DECLINED');
    assert.match(n.body, /Need all 6/);

    const prep = await t.shop.post(t.statusUrl(order, item), { status: 'PREPARING' });
    assert.equal(prep.status, 409);
    const accept = await t.customer.post(t.acceptUrl(order, item));
    assert.equal(accept.status, 409);
    assert.equal(accept.body.error.code, 'OFFER_NOT_OPEN');
  });

  test('unanswered offers expire; never auto-accepted', async () => {
    const t = await setup({ config: { offerTtlMinutes: 30 } });
    const order = await t.placeOrder(fresh6(t.ids), 'ONLINE');
    const item = order.items[0];
    await t.shop.post(t.decisionUrl(order, item), t.partialBody);
    t.clock.advanceMinutes(31);

    const res = await t.customer.post(t.acceptUrl(order, item));
    assert.equal(res.status, 409);
    assert.equal(res.body.error.code, 'OFFER_EXPIRED');
    const o = (await t.customer.get(`/api/orders/${order.id}`)).body.order;
    assert.equal(o.items[0].preparationStatus, 'OFFER_EXPIRED');
    assert.equal(o.items[0].customerApprovedAt, null);
    assert.equal(o.payment.status, 'VOIDED');
    assert.equal((await t.stockOf(t.ids.freshBananaId)), 20);
    assert.ok((await t.notificationsOf(t.ids.shopkeeperId)).some((n) => n.type === 'OFFER_EXPIRED'));
    assert.equal((await t.eventsOf(item.id)).at(-1).actor_role, 'SYSTEM');
  });
});

describe('duplicate requests and idempotency', () => {
  test('same Idempotency-Key replays the stored response without side effects', async () => {
    const t = await setup();
    const order = await t.placeOrder(fresh6(t.ids));
    const item = order.items[0];
    await t.shop.post(t.decisionUrl(order, item), t.partialBody);

    const first = await t.customer.post(t.acceptUrl(order, item), {}, 'accept-key-0001');
    const second = await t.customer.post(t.acceptUrl(order, item), {}, 'accept-key-0001');
    assert.equal(first.status, 200);
    assert.equal(second.status, 200);
    assert.equal(second.headers['idempotent-replayed'], 'true');
    assert.deepEqual(second.body, first.body);
    assert.equal((await t.eventsOf(item.id)).filter((e) => e.action === 'CUSTOMER_ACCEPTED_OFFER').length, 1);
    assert.equal((await t.notificationsOf(t.ids.shopkeeperId)).filter((n) => n.type === 'OFFER_ACCEPTED').length, 1);

    const reused = await t.customer.post(t.declineUrl(order, item), {}, 'accept-key-0001');
    assert.equal(reused.status, 422);
    assert.equal(reused.body.error.code, 'IDEMPOTENCY_KEY_REUSED');

    const newKey = await t.customer.post(t.acceptUrl(order, item));
    assert.equal(newKey.status, 200);
    assert.equal(newKey.body.unchanged, true);
    assert.equal((await t.eventsOf(item.id)).filter((e) => e.action === 'CUSTOMER_ACCEPTED_OFFER').length, 1);
  });

  test('missing Idempotency-Key is rejected', async () => {
    const t = await setup();
    const order = await t.placeOrder(fresh6(t.ids));
    const res = await t.shop.post(t.decisionUrl(order, order.items[0]), t.partialBody, null);
    assert.equal(res.status, 400);
    assert.match(res.body.error.message, /Idempotency-Key/);
  });

  test('duplicate shop decisions and status updates never double-reserve or double-deduct stock', async () => {
    const t = await setup();
    const order = await t.placeOrder(fresh6(t.ids));
    const item = order.items[0];
    const a = await t.shop.post(t.decisionUrl(order, item), { decision: 'FULL', estimatedPreparationMinutes: 15 }, 'decide-0001');
    const b = await t.shop.post(t.decisionUrl(order, item), { decision: 'FULL', estimatedPreparationMinutes: 15 }, 'decide-0001');
    const c = await t.shop.post(t.decisionUrl(order, item), t.partialBody);
    assert.equal(a.status, 200);
    assert.equal(b.headers['idempotent-replayed'], 'true');
    assert.equal(c.status, 409);
    assert.equal(c.body.error.code, 'ITEM_ALREADY_DECIDED');
    assert.equal((await t.stockOf(t.ids.freshBananaId)), 14);
    assert.equal((await t.db.one('SELECT COUNT(*)::int AS n FROM stock_reservations')).n, 1);

    const p1 = await t.shop.post(t.statusUrl(order, item), { status: 'PREPARING' });
    const p2 = await t.shop.post(t.statusUrl(order, item), { status: 'PREPARING' });
    assert.equal(p1.status, 200);
    assert.equal(p2.status, 200);
    assert.equal(p2.body.unchanged, true);
    assert.equal((await t.stockOf(t.ids.freshBananaId)), 14);
    assert.equal((await t.notificationsOf(t.ids.customerId)).filter((n) => n.type === 'PREPARATION_STARTED').length, 1);
  });

  test('retrying order placement with the same key creates one order and one authorization', async () => {
    const t = await setup();
    const body = { paymentMethod: 'ONLINE', items: fresh6(t.ids) };
    const r1 = await t.customer.post('/api/orders', body, 'checkout-0001');
    const r2 = await t.customer.post('/api/orders', body, 'checkout-0001');
    assert.equal(r1.status, 201);
    assert.equal(r2.status, 201);
    assert.equal(r2.body.order.id, r1.body.order.id);
    assert.equal((await t.db.one('SELECT COUNT(*)::int AS n FROM orders')).n, 1);
    assert.equal(t.gateway.calls.filter((c) => c.op === 'authorize').length, 1);
  });
});

describe('access control', () => {
  test('customers see only their own orders; shopkeepers only their shop', async () => {
    const t = await setup();
    const order = await t.placeOrder(fresh6(t.ids));
    const item = order.items[0];
    const other = t.as('customer2');
    const otherShop = t.as('otherShop');

    assert.equal((await other.get(`/api/orders/${order.id}`)).status, 404);
    assert.equal((await other.get('/api/orders')).body.orders.length, 0);
    assert.equal((await otherShop.get(`/api/orders/${order.id}`)).status, 404);
    assert.equal((await otherShop.post(t.decisionUrl(order, item), t.partialBody)).status, 404);
    assert.equal((await t.customer.post(t.decisionUrl(order, item), t.partialBody)).status, 403);

    await t.shop.post(t.decisionUrl(order, item), t.partialBody);
    assert.equal((await other.post(t.acceptUrl(order, item))).status, 404);
    assert.equal((await t.shop.post(t.acceptUrl(order, item))).status, 403, 'shop cannot accept on behalf of the customer');
    assert.equal((await t.http.get('/api/orders')).status, 401);
    const still = (await t.customer.get(`/api/orders/${order.id}`)).body.order.items[0];
    assert.equal(still.preparationStatus, 'AWAITING_CUSTOMER_APPROVAL');
  });
});

describe('payment consistency', () => {
  test('online (authorize then capture): captures only the approved amount for a mixed cart', async () => {
    const t = await setup();
    const order = await t.placeOrder([{ productId: t.ids.freshBananaId, quantity: 6 }, { productId: t.ids.readyBananaId, quantity: 1 }], 'ONLINE');
    assert.equal(order.originalTotal, 87500);
    assert.equal(order.payment.status, 'AUTHORIZED');
    assert.equal(order.payment.authorizedAmount, 87500);
    const [freshItem, readyItem] = order.items;

    await t.shop.post(t.decisionUrl(order, readyItem), { decision: 'FULL', estimatedPreparationMinutes: 5 });
    await t.shop.post(t.decisionUrl(order, freshItem), t.partialBody);
    let o = (await t.customer.get(`/api/orders/${order.id}`)).body.order;
    assert.equal(o.payment.capturedAmount, 0, 'nothing captured while an offer is pending');

    // Mixed cart: the ready-made item progresses independently of the pending fresh offer.
    const r = await t.shop.post(t.statusUrl(order, readyItem), { status: 'PREPARING' });
    assert.equal(r.status, 200);
    o = r.body.order;
    assert.equal(o.items[0].preparationStatus, 'AWAITING_CUSTOMER_APPROVAL');
    assert.equal(o.items[1].preparationStatus, 'PREPARING');

    o = (await t.customer.post(t.acceptUrl(order, freshItem))).body.order;
    assert.equal(o.payableTotal, 62500);
    assert.equal(o.payment.status, 'CAPTURED');
    assert.equal(o.payment.capturedAmount, 62500);
    const intent = [...t.gateway.intents.values()][0];
    assert.equal(intent.captured, 62500);
    assert.ok(intent.captured <= intent.authorized);

    // Further status changes never move money again.
    await t.shop.post(t.statusUrl(order, freshItem), { status: 'PREPARING' });
    await t.shop.post(t.statusUrl(order, freshItem), { status: 'READY_FOR_PACKING' });
    assert.equal(t.gateway.calls.filter((c) => c.op === 'capture').length, 1);
  });

  test('online (authorize then capture): declining captures only the remaining items', async () => {
    const t = await setup();
    const order = await t.placeOrder([{ productId: t.ids.freshBananaId, quantity: 6 }, { productId: t.ids.readyBananaId, quantity: 1 }], 'ONLINE');
    const [freshItem, readyItem] = order.items;
    await t.shop.post(t.decisionUrl(order, readyItem), { decision: 'FULL', estimatedPreparationMinutes: 5 });
    await t.shop.post(t.decisionUrl(order, freshItem), t.partialBody);
    const o = (await t.customer.post(t.declineUrl(order, freshItem))).body.order;
    assert.equal(o.payableTotal, 12500);
    assert.equal(o.payment.capturedAmount, 12500);
    assert.equal(o.status, 'CONFIRMED');
  });

  test('online (charged at checkout): refunds the difference exactly once', async () => {
    const t = await setup({ captureAtCheckout: true });
    const order = await t.placeOrder(fresh6(t.ids), 'ONLINE');
    assert.equal(order.payment.status, 'CAPTURED');
    assert.equal(order.payment.capturedAmount, 75000);
    const item = order.items[0];
    await t.shop.post(t.decisionUrl(order, item), t.partialBody);
    let o = (await t.customer.get(`/api/orders/${order.id}`)).body.order;
    assert.equal(o.payment.refundedAmount, 0, 'no refund before the customer decides');

    o = (await t.customer.post(t.acceptUrl(order, item))).body.order;
    assert.equal(o.payment.refundedAmount, 25000);
    assert.equal(o.payment.status, 'PARTIALLY_REFUNDED');
    for (const status of ['PREPARING', 'READY_FOR_PACKING', 'PACKED']) await t.shop.post(t.statusUrl(order, item), { status });
    o = (await t.customer.get(`/api/orders/${order.id}`)).body.order;
    assert.equal(o.payment.capturedAmount - o.payment.refundedAmount, o.payableTotal);
    assert.equal(t.gateway.calls.filter((c) => c.op === 'refund').length, 1);
  });

  test('COD: amount due follows approved items only', async () => {
    const t = await setup();
    const order = await t.placeOrder([{ productId: t.ids.freshBananaId, quantity: 6 }, { productId: t.ids.freshJackfruitId, quantity: 2 }], 'COD');
    assert.equal(order.payment.codAmountDue, 100000);
    const [banana, jack] = order.items;
    await t.shop.post(t.decisionUrl(order, banana), t.partialBody);
    await t.shop.post(t.decisionUrl(order, jack), { decision: 'REJECT' });
    let o = (await t.customer.get(`/api/orders/${order.id}`)).body.order;
    assert.equal(o.payment.codAmountDue, 75000, 'pending offer still at original price, rejected item removed');
    o = (await t.customer.post(t.acceptUrl(order, banana))).body.order;
    assert.equal(o.payment.codAmountDue, 50000);
  });
});

describe('database safeguards', () => {
  test('product / preparation type cannot be swapped and audit trail is append-only', async () => {
    const t = await setup();
    const order = await t.placeOrder(fresh6(t.ids));
    const item = order.items[0];
    await assert.rejects(t.db.query('UPDATE order_items SET product_id = $1 WHERE id = $2', [t.ids.readyBananaId, item.id]), /immutable/);
    await assert.rejects(t.db.query("UPDATE order_items SET preparation_type = 'READY_MADE' WHERE id = $1", [item.id]), /immutable/);
    await assert.rejects(t.db.query('UPDATE order_items SET accepted_quantity = 7, unavailable_quantity = 0 WHERE id = $1', [item.id]), /invariant/);
    await assert.rejects(t.db.query("UPDATE order_item_events SET action = 'X'"), /append-only/);
    await assert.rejects(t.db.query('DELETE FROM order_item_events'), /append-only/);
  });
});
