'use strict';
const crypto = require('crypto');
const { PreparationStatus: S, CANCELLED_STATUSES, UNDECIDED_STATUSES } = require('../domain/preparationStatus');
const { iso } = require('./time');

/** Amount owed for one item given its current status (paise). */
function itemPayable(item) {
  if (CANCELLED_STATUSES.includes(item.preparation_status)) return 0;
  // Undecided items are held at the original price. A partial offer only becomes payable once
  // the customer approves it, and it can never be more than the original price.
  if (UNDECIDED_STATUSES.includes(item.preparation_status)) return item.original_price;
  return item.revised_price;
}

function deriveOrderStatus(items) {
  const st = items.map((i) => i.preparation_status);
  const active = st.filter((s) => !CANCELLED_STATUSES.includes(s));
  if (active.length === 0) return 'CANCELLED';
  if (st.includes(S.AWAITING_CUSTOMER_APPROVAL)) return 'AWAITING_CUSTOMER';
  if (st.includes(S.PENDING_SHOP_CONFIRMATION) || st.includes(S.PARTIALLY_ACCEPTED)) return 'PLACED';
  if (active.every((s) => s === S.DELIVERED)) return 'DELIVERED';
  if (active.some((s) => s === S.OUT_FOR_DELIVERY || s === S.DELIVERED)) return 'OUT_FOR_DELIVERY';
  if (active.every((s) => s === S.SHOP_ACCEPTED || s === S.CUSTOMER_ACCEPTED)) return 'CONFIRMED';
  return 'IN_PREPARATION';
}

/**
 * Keeps orders.payable_total and the payment record consistent with item decisions.
 * Invariant: the customer is never charged more than the sum of approved amounts.
 *  - COD: amount due follows the payable total.
 *  - ONLINE (authorize mode): the original total is only authorized at checkout; once every item is
 *    decided we capture exactly the payable amount (the rest of the hold is released) or void.
 *  - ONLINE (charged at checkout): any excess over the payable amount is refunded as soon as it is known.
 * Runs inside the caller's transaction.
 */
function createPaymentService(clock, gateway) {
  const ledger = (t, paymentId, type, amount, txnId, key) => t.query(
    `INSERT INTO payment_transactions (payment_id, type, amount_paise, gateway_txn_id, idempotency_key, created_at)
     VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (idempotency_key) DO NOTHING`,
    [paymentId, type, amount, txnId, key, clock.now()],
  );

  async function openPayment(t, order) {
    const at = clock.now();
    if (order.payment_method === 'COD') {
      const p = await t.one(`INSERT INTO payments (order_id, method, status, cod_amount_due_paise, created_at, updated_at)
        VALUES ($1, 'COD', 'PENDING_COLLECTION', $2, $3, $3) RETURNING id`, [order.id, order.original_total_paise, at]);
      await ledger(t, p.id, 'COD_ADJUST', order.original_total_paise, null, `cod:${order.id}:open`);
      return;
    }
    const chargeNow = gateway.captureAtCheckout === true;
    const key = `${chargeNow ? 'charge' : 'authorize'}:order:${order.id}`;
    const args = { amount: order.original_total_paise, idempotencyKey: key, db: t };
    const result = chargeNow ? await gateway.charge(args) : await gateway.authorize(args);
    const p = await t.one(`INSERT INTO payments (order_id, method, status, gateway_ref, amount_authorized_paise, amount_captured_paise, created_at, updated_at)
      VALUES ($1, 'ONLINE', $2, $3, $4, $5, $6, $6) RETURNING id`,
    [order.id, chargeNow ? 'CAPTURED' : 'AUTHORIZED', result.ref, order.original_total_paise, chargeNow ? order.original_total_paise : 0, at]);
    await ledger(t, p.id, chargeNow ? 'CHARGE' : 'AUTHORIZE', order.original_total_paise, result.txnId, key);
  }

  async function reconcile(t, orderId) {
    const items = await t.query('SELECT * FROM order_items WHERE order_id = $1', [orderId]);
    const payable = items.reduce((sum, i) => sum + itemPayable(i), 0);
    const allDecided = items.every((i) => !UNDECIDED_STATUSES.includes(i.preparation_status));
    const allDelivered = items.every((i) => i.preparation_status === S.DELIVERED || CANCELLED_STATUSES.includes(i.preparation_status));
    await t.query('UPDATE orders SET payable_total_paise = $1, status = $2, updated_at = $3 WHERE id = $4',
      [payable, deriveOrderStatus(items), clock.now(), orderId]);

    const p = await t.one('SELECT * FROM payments WHERE order_id = $1 FOR UPDATE', [orderId]);
    if (!p) return;
    const next = { ...p };

    if (p.method === 'COD') {
      if (p.cod_amount_due_paise !== payable) {
        next.cod_amount_due_paise = payable;
        await ledger(t, p.id, 'COD_ADJUST', payable, null, `cod:${orderId}:${crypto.randomUUID()}`);
      }
      if (payable === 0 && allDecided) next.status = 'CANCELLED';
      else if (allDelivered && payable > 0) next.status = 'COLLECTED';
      else next.status = 'PENDING_COLLECTION';
    } else if (p.status === 'AUTHORIZED' && allDecided) {
      if (payable > p.amount_authorized_paise) throw new Error('payable amount exceeds authorization');
      if (payable > 0) {
        const key = `capture:payment:${p.id}`;
        const r = await gateway.capture({ ref: p.gateway_ref, amount: payable, idempotencyKey: key, db: t });
        await ledger(t, p.id, 'CAPTURE', payable, r.txnId, key);
        next.status = 'CAPTURED';
        next.amount_captured_paise = payable;
      } else {
        const key = `void:payment:${p.id}`;
        const r = await gateway.void({ ref: p.gateway_ref, idempotencyKey: key, db: t });
        await ledger(t, p.id, 'VOID', 0, r.txnId, key);
        next.status = 'VOIDED';
      }
    } else if (p.status === 'CAPTURED' || p.status === 'PARTIALLY_REFUNDED') {
      const net = p.amount_captured_paise - p.amount_refunded_paise;
      if (net > payable) {
        const amount = net - payable;
        // Keyed by the target net amount, so re-running reconciliation never refunds twice.
        const key = `refund:payment:${p.id}:to:${payable}`;
        const r = await gateway.refund({ ref: p.gateway_ref, amount, idempotencyKey: key, db: t });
        await ledger(t, p.id, 'REFUND', amount, r.txnId, key);
        next.amount_refunded_paise = p.amount_refunded_paise + amount;
        next.status = payable === 0 ? 'REFUNDED' : 'PARTIALLY_REFUNDED';
      }
    }
    await t.query(`UPDATE payments SET status = $1, amount_captured_paise = $2, amount_refunded_paise = $3,
      cod_amount_due_paise = $4, updated_at = $5 WHERE id = $6`,
    [next.status, next.amount_captured_paise, next.amount_refunded_paise, next.cod_amount_due_paise, clock.now(), p.id]);
  }

  async function view(q, orderId) {
    const p = await q.one('SELECT * FROM payments WHERE order_id = $1', [orderId]);
    if (!p) return null;
    const txns = await q.query('SELECT type, amount_paise, created_at FROM payment_transactions WHERE payment_id = $1 ORDER BY id', [p.id]);
    return {
      method: p.method,
      status: p.status,
      authorizedAmount: p.amount_authorized_paise,
      capturedAmount: p.amount_captured_paise,
      refundedAmount: p.amount_refunded_paise,
      codAmountDue: p.cod_amount_due_paise,
      transactions: txns.map((x) => ({ type: x.type, amount: x.amount_paise, createdAt: iso(x.created_at) })),
    };
  }

  return { openPayment, reconcile, view };
}

module.exports = { createPaymentService, itemPayable, deriveOrderStatus };
