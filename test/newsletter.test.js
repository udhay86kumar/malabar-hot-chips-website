'use strict';
const { test, describe, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { setup, closeAll } = require('./helpers');

afterEach(closeAll);

describe('newsletter signup from the story page', () => {
  test('stores a valid email once, rejects bad ones, and only the shop can list them', async () => {
    const t = await setup();
    const ok = await t.http.post('/api/newsletter').send({ email: '  Asha@Example.com ' });
    assert.equal(ok.status, 200);
    assert.deepEqual(ok.body, { ok: true });

    const again = await t.http.post('/api/newsletter').send({ email: 'asha@example.com' });
    assert.equal(again.status, 200, 'a repeat signup gets the same answer');

    for (const email of ['', 'not-an-email', 'a@b', `${'x'.repeat(250)}@example.com`, 42]) {
      assert.equal((await t.http.post('/api/newsletter').send({ email })).status, 400, `rejects ${JSON.stringify(email)}`);
    }

    const bot = await t.http.post('/api/newsletter').send({ email: 'bot@example.com', website: 'http://spam.example' });
    assert.equal(bot.status, 200, 'the honeypot looks like success');

    const rows = await t.db.query('SELECT email FROM newsletter_signups');
    assert.deepEqual(rows.map((r) => r.email), ['Asha@Example.com'], 'stored once, trimmed; the bot is not stored');

    assert.equal((await t.http.get('/api/shop/newsletter')).status, 401, 'listing needs sign-in');
    assert.equal((await t.customer.get('/api/shop/newsletter')).status, 403, 'customers cannot list signups');
    const list = await t.shop.get('/api/shop/newsletter');
    assert.equal(list.status, 200);
    assert.deepEqual(list.body.signups.map((s) => s.email), ['Asha@Example.com']);
    const other = await t.as('otherShop').get('/api/shop/newsletter');
    assert.deepEqual(other.body.signups, [], "another shop does not see Malabar Hot Chips' signups");
  });
});
