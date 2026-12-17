'use strict';
const crypto = require('crypto');
const { PreparationStatus: S, CANCELLED_STATUSES, UNDECIDED_STATUSES } = require('../domain/preparationStatus');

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
 * Must run inside the caller's transaction.
 */
function createPaymentService(db, clock, gateway) {
  const now = () => clock.now().toISOString();
  const ledger = db.prepare(`INSERT INTO payment_transactions (payment_id, type, amount_paise, gateway_txn_id, idempotency_key, created_at)
    VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(idempotency_key) DO NOTHING`);
  const getPayment = db.prepare('SELECT * FROM payments WHERE order_id = ?');
  const updatePayment = db.prepare(`UPDATE payments SET status = @status, gateway_ref = @gateway_ref,
    amount_authorized_paise = @amount_authorized_paise, amount_captured_paise = @amount_captured_paise,
    amount_refunded_paise = @amount_refunded_paise, cod_amount_due_paise = @cod_amount_due_paise, updated_at = @updated_at
    WHERE id = @id`);

  function openPayment(order) {
    const at = now();
    const base = { order_id: order.id, method: order.payment_method, created_at: at, updated_at: at };
    if (order.payment_method === 'COD') {
      const info = db.prepare(`INSERT INTO payments (order_id, method, status, cod_amount_due_paise, created_at, updated_at)
        VALUES (@order_id, @method, 'PENDING_COLLECTION', @due, @created_at, @updated_at)`).run({ ...base, due: order.original_total_paise });
      ledger.run(info.lastInsertRowid, 'COD_ADJUST', order.original_total_paise, null, `cod:${order.id}:open`, at);
      return;
    }
    const chargeNow = gateway.captureAtCheckout === true;
    const key = `${chargeNow ? 'charge' : 'authorize'}:order:${order.id}`;
    const result = chargeNow
      ? gateway.charge({ amount: order.original_total_paise, idempotencyKey: key })
      : gateway.authorize({ amount: order.original_total_paise, idempotencyKey: key });
    const info = db.prepare(`INSERT INTO payments (order_id, method, status, gateway_ref, amount_authorized_paise, amount_captured_paise, created_at, updated_at)
      VALUES (@order_id, @method, @status, @ref, @auth, @cap, @created_at, @updated_at)`).run({
      ...base,
      status: chargeNow ? 'CAPTURED' : 'AUTHORIZED',
      ref: result.ref,
      auth: order.original_total_paise,
      cap: chargeNow ? order.original_total_paise : 0,
    });
    ledger.run(info.lastInsertRowid, chargeNow ? 'CHARGE' : 'AUTHORIZE', order.original_total_paise, result.txnId, key, at);
  }

  function reconcile(orderId) {
    const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderId);
    const payable = items.reduce((sum, i) => sum + itemPayable(i), 0);
    const allDecided = items.every((i) => !UNDECIDED_STATUSES.includes(i.preparation_status));
    const allDelivered = items.every((i) => i.preparation_status === S.DELIVERED || CANCELLED_STATUSES.includes(i.preparation_status));
    const status = deriveOrderStatus(items);
    db.prepare('UPDATE orders SET payable_total_paise = ?, status = ?, updated_at = ? WHERE id = ?').run(payable, status, now(), orderId);

    const p = getPayment.get(orderId);
    if (!p) return;
    const next = { ...p, updated_at: now() };

    if (p.method === 'COD') {
      if (p.cod_amount_due_paise !== payable) {
        next.cod_amount_due_paise = payable;
        ledger.run(p.id, 'COD_ADJUST', payable, null, `cod:${orderId}:${crypto.randomUUID()}`, now());
      }
      if (payable === 0 && allDecided) next.status = 'CANCELLED';
      else if (allDelivered && payable > 0) next.status = 'COLLECTED';
      else next.status = 'PENDING_COLLECTION';
    } else if (p.status === 'AUTHORIZED' && allDecided) {
      if (payable > p.amount_authorized_paise) throw new Error('payable amount exceeds authorization');
      if (payable > 0) {
        const key = `capture:payment:${p.id}`;
        const r = gateway.capture({ ref: p.gateway_ref, amount: payable, idempotencyKey: key });
        ledger.run(p.id, 'CAPTURE', payable, r.txnId, key, now());
        next.status = 'CAPTURED';
        next.amount_captured_paise = payable;
      } else {
        const key = `void:payment:${p.id}`;
        const r = gateway.void({ ref: p.gateway_ref, idempotencyKey: key });
        ledger.run(p.id, 'VOID', 0, r.txnId, key, now());
        next.status = 'VOIDED';
      }
    } else if (p.status === 'CAPTURED' || p.status === 'PARTIALLY_REFUNDED') {
      const net = p.amount_captured_paise - p.amount_refunded_paise;
      if (net > payable) {
        const amount = net - payable;
        // Keyed by the target net amount, so re-running reconciliation never refunds twice.
        const key = `refund:payment:${p.id}:to:${payable}`;
        const r = gateway.refund({ ref: p.gateway_ref, amount, idempotencyKey: key });
        ledger.run(p.id, 'REFUND', amount, r.txnId, key, now());
        next.amount_refunded_paise = p.amount_refunded_paise + amount;
        next.status = payable === 0 ? 'REFUNDED' : 'PARTIALLY_REFUNDED';
      }
    }
    updatePayment.run(next);
  }

  function view(orderId) {
    const p = getPayment.get(orderId);
    if (!p) return null;
    return {
      method: p.method,
      status: p.status,
      authorizedAmount: p.amount_authorized_paise,
      capturedAmount: p.amount_captured_paise,
      refundedAmount: p.amount_refunded_paise,
      codAmountDue: p.cod_amount_due_paise,
      transactions: db.prepare('SELECT type, amount_paise AS amount, created_at AS createdAt FROM payment_transactions WHERE payment_id = ? ORDER BY id').all(p.id),
    };
  }

  return { openPayment, reconcile, view };
}

module.exports = { createPaymentService, itemPayable, deriveOrderStatus };
