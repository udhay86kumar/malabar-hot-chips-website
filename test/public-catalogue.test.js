'use strict';
const { test, describe, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { setup, closeAll } = require('./helpers');

afterEach(closeAll);

describe('public catalogue for the homepage', () => {
  test('signed-out visitors can read products, but nothing else', async () => {
    const t = await setup();
    const r = await t.http.get('/api/products');
    assert.equal(r.status, 200);
    const banana = r.body.products.find((p) => p.sku === 'FRESH-BANANA-250');
    assert.equal(banana.price, 12500, '250 g banana chips are ₹125');
    assert.deepEqual(Object.keys(banana).sort(),
      ['availableQuantity', 'id', 'imageUrl', 'name', 'preparationType', 'price', 'sku', 'unitLabel'], 'only public catalogue fields');

    for (const url of ['/api/orders', '/api/notifications', '/api/auth/me']) {
      assert.equal((await t.http.get(url)).status, 401, `${url} still needs sign-in`);
    }
    assert.equal((await t.http.post('/api/orders').send({ paymentMethod: 'COD', items: [{ productId: banana.id, quantity: 1 }] })).status, 401,
      'placing an order still needs sign-in');
  });
});
