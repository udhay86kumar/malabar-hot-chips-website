'use strict';
const crypto = require('crypto');

/**
 * In-memory payment gateway with the same shape as a real card/UPI gateway adapter
 * (authorize -> capture/void, or charge -> refund). Every call takes an idempotency key:
 * repeating a key returns the original result instead of moving money twice.
 *
 * To integrate a real provider (Razorpay, Stripe, ...), implement these five methods
 * against its SDK and pass the adapter to createApp({ gateway }).
 */
class MockPaymentGateway {
  constructor() {
    this.intents = new Map();
    this.results = new Map();
    this.calls = [];
  }

  #once(key, fn) {
    if (!key) throw new Error('idempotency key required');
    if (this.results.has(key)) return this.results.get(key);
    const result = fn();
    this.results.set(key, result);
    return result;
  }

  #intent(ref) {
    const intent = this.intents.get(ref);
    if (!intent) throw new Error(`unknown payment ${ref}`);
    return intent;
  }

  authorize({ amount, idempotencyKey }) {
    return this.#once(idempotencyKey, () => {
      if (!(amount > 0)) throw new Error('amount must be positive');
      const ref = `pay_${crypto.randomUUID()}`;
      this.intents.set(ref, { ref, authorized: amount, captured: 0, refunded: 0, status: 'AUTHORIZED' });
      this.calls.push({ op: 'authorize', ref, amount });
      return { ref, txnId: `txn_${crypto.randomUUID()}` };
    });
  }

  /** Authorize and capture immediately (gateways that do not support delayed capture). */
  charge({ amount, idempotencyKey }) {
    return this.#once(idempotencyKey, () => {
      if (!(amount > 0)) throw new Error('amount must be positive');
      const ref = `pay_${crypto.randomUUID()}`;
      this.intents.set(ref, { ref, authorized: amount, captured: amount, refunded: 0, status: 'CAPTURED' });
      this.calls.push({ op: 'charge', ref, amount });
      return { ref, txnId: `txn_${crypto.randomUUID()}` };
    });
  }

  capture({ ref, amount, idempotencyKey }) {
    return this.#once(idempotencyKey, () => {
      const intent = this.#intent(ref);
      if (intent.status !== 'AUTHORIZED') throw new Error(`cannot capture payment in status ${intent.status}`);
      if (!(amount > 0) || amount > intent.authorized) throw new Error('capture amount exceeds authorization');
      intent.captured = amount;
      intent.status = 'CAPTURED'; // remainder of the authorization is released
      this.calls.push({ op: 'capture', ref, amount });
      return { txnId: `txn_${crypto.randomUUID()}` };
    });
  }

  void({ ref, idempotencyKey }) {
    return this.#once(idempotencyKey, () => {
      const intent = this.#intent(ref);
      if (intent.status !== 'AUTHORIZED') throw new Error(`cannot void payment in status ${intent.status}`);
      intent.status = 'VOIDED';
      this.calls.push({ op: 'void', ref });
      return { txnId: `txn_${crypto.randomUUID()}` };
    });
  }

  refund({ ref, amount, idempotencyKey }) {
    return this.#once(idempotencyKey, () => {
      const intent = this.#intent(ref);
      if (intent.status !== 'CAPTURED') throw new Error(`cannot refund payment in status ${intent.status}`);
      if (!(amount > 0) || intent.refunded + amount > intent.captured) throw new Error('refund exceeds captured amount');
      intent.refunded += amount;
      this.calls.push({ op: 'refund', ref, amount });
      return { txnId: `txn_${crypto.randomUUID()}` };
    });
  }
}

module.exports = { MockPaymentGateway };
