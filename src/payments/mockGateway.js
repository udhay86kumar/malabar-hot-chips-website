'use strict';
const crypto = require('crypto');

/** Keeps mock gateway state in memory (tests, single long-running process). */
class MemoryStore {
  constructor() {
    this.intents = new Map();
    this.results = new Map();
  }
  async getIntent(ref) { return this.intents.get(ref); }
  async saveIntent(intent) { this.intents.set(intent.ref, { ...intent }); }
  async getResult(key) { return this.results.get(key); }
  async saveResult(key, result) { this.results.set(key, result); }
}

/** Keeps mock gateway state in Postgres, inside the caller's transaction (serverless functions share no memory). */
class DbStore {
  constructor(db) { this.db = db; }
  async getIntent(ref) { return this.db.one('SELECT ref, authorized, captured, refunded, status FROM mock_gateway_intents WHERE ref = $1 FOR UPDATE', [ref]); }
  async saveIntent(i) {
    await this.db.query(`INSERT INTO mock_gateway_intents (ref, authorized, captured, refunded, status) VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (ref) DO UPDATE SET captured = EXCLUDED.captured, refunded = EXCLUDED.refunded, status = EXCLUDED.status`,
    [i.ref, i.authorized, i.captured, i.refunded, i.status]);
  }
  async getResult(key) { return (await this.db.one('SELECT result FROM mock_gateway_results WHERE idem_key = $1', [key]))?.result; }
  async saveResult(key, result) { await this.db.query('INSERT INTO mock_gateway_results (idem_key, result) VALUES ($1, $2)', [key, JSON.stringify(result)]); }
}

/**
 * Mock payment gateway with the shape of a real card/UPI gateway adapter
 * (authorize -> capture/void, or charge -> refund). Every call takes an idempotency key:
 * repeating a key returns the original result instead of moving money twice.
 *
 * To integrate a real provider (Razorpay, Stripe, ...), implement these five async methods
 * against its SDK and pass the adapter to createApp({ gateway }). `db` is the caller's
 * transaction handle; a real adapter can ignore it.
 */
class MockPaymentGateway {
  constructor({ persist = false, captureAtCheckout = false } = {}) {
    this.persist = persist;
    this.captureAtCheckout = captureAtCheckout;
    this.memory = new MemoryStore();
    this.calls = [];
  }

  get intents() { return this.memory.intents; }

  #store(db) { return this.persist ? new DbStore(db) : this.memory; }

  async #once(store, key, fn) {
    if (!key) throw new Error('idempotency key required');
    const previous = await store.getResult(key);
    if (previous) return previous;
    const result = await fn();
    await store.saveResult(key, result);
    return result;
  }

  async #intent(store, ref) {
    const intent = await store.getIntent(ref);
    if (!intent) throw new Error(`unknown payment ${ref}`);
    return { ...intent };
  }

  async authorize({ amount, idempotencyKey, db }) {
    const store = this.#store(db);
    return this.#once(store, idempotencyKey, async () => {
      if (!(amount > 0)) throw new Error('amount must be positive');
      const ref = `pay_${crypto.randomUUID()}`;
      await store.saveIntent({ ref, authorized: amount, captured: 0, refunded: 0, status: 'AUTHORIZED' });
      this.calls.push({ op: 'authorize', ref, amount });
      return { ref, txnId: `txn_${crypto.randomUUID()}` };
    });
  }

  /** Authorize and capture immediately (gateways that do not support delayed capture). */
  async charge({ amount, idempotencyKey, db }) {
    const store = this.#store(db);
    return this.#once(store, idempotencyKey, async () => {
      if (!(amount > 0)) throw new Error('amount must be positive');
      const ref = `pay_${crypto.randomUUID()}`;
      await store.saveIntent({ ref, authorized: amount, captured: amount, refunded: 0, status: 'CAPTURED' });
      this.calls.push({ op: 'charge', ref, amount });
      return { ref, txnId: `txn_${crypto.randomUUID()}` };
    });
  }

  async capture({ ref, amount, idempotencyKey, db }) {
    const store = this.#store(db);
    return this.#once(store, idempotencyKey, async () => {
      const intent = await this.#intent(store, ref);
      if (intent.status !== 'AUTHORIZED') throw new Error(`cannot capture payment in status ${intent.status}`);
      if (!(amount > 0) || amount > intent.authorized) throw new Error('capture amount exceeds authorization');
      await store.saveIntent({ ...intent, captured: amount, status: 'CAPTURED' }); // rest of the hold is released
      this.calls.push({ op: 'capture', ref, amount });
      return { txnId: `txn_${crypto.randomUUID()}` };
    });
  }

  async void({ ref, idempotencyKey, db }) {
    const store = this.#store(db);
    return this.#once(store, idempotencyKey, async () => {
      const intent = await this.#intent(store, ref);
      if (intent.status !== 'AUTHORIZED') throw new Error(`cannot void payment in status ${intent.status}`);
      await store.saveIntent({ ...intent, status: 'VOIDED' });
      this.calls.push({ op: 'void', ref });
      return { txnId: `txn_${crypto.randomUUID()}` };
    });
  }

  async refund({ ref, amount, idempotencyKey, db }) {
    const store = this.#store(db);
    return this.#once(store, idempotencyKey, async () => {
      const intent = await this.#intent(store, ref);
      if (intent.status !== 'CAPTURED') throw new Error(`cannot refund payment in status ${intent.status}`);
      if (!(amount > 0) || intent.refunded + amount > intent.captured) throw new Error('refund exceeds captured amount');
      await store.saveIntent({ ...intent, refunded: intent.refunded + amount });
      this.calls.push({ op: 'refund', ref, amount });
      return { txnId: `txn_${crypto.randomUUID()}` };
    });
  }
}

module.exports = { MockPaymentGateway };
