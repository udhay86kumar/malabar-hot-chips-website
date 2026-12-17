'use strict';
const { PreparationStatus: S, FULFILMENT_STATUSES, PREPARATION_STEPS, canTransition } = require('../domain/preparationStatus');
const { badRequest, notFound, conflict, forbidden } = require('../domain/errors');
const { validateShopDecision, validateNewOrder, optionalText } = require('../domain/validation');
const { iso } = require('./time');

const rupees = (paise) => `₹${(paise / 100).toFixed(2)}`;

// Whitelisted columns a transition may set (column names are interpolated into SQL).
const SETTABLE = new Set([
  'accepted_quantity', 'unavailable_quantity', 'revised_price', 'estimated_preparation_minutes', 'shop_note',
  'shop_decided_at', 'offer_expires_at', 'customer_approved_at', 'decline_reason',
  'preparation_step', 'preparation_started_at', 'preparation_step_at',
]);

/**
 * Order and order-item preparation workflow. Mutating methods take a transaction handle `t`
 * (see db.tx) so stock, status, audit, payment and notification rows commit together.
 * Read methods take any query handle `q` (the db or a transaction).
 */
function createOrderService({ clock, config, audit, stock, payments, notifications }) {
  // ---------- loading & authorization ----------

  /** Locks and returns the item only if `user` may act on it; otherwise 404 so other users' orders are not disclosed. */
  async function loadItemForUpdate(t, user, orderId, itemId) {
    const item = await t.one(`SELECT oi.*, o.shop_id, o.customer_id, o.order_code
      FROM order_items oi JOIN orders o ON o.id = oi.order_id
      WHERE oi.id = $1 AND oi.order_id = $2 FOR UPDATE OF oi`, [itemId, orderId]);
    if (!item || !canSeeOrder(user, item)) throw notFound('Order item');
    return item;
  }

  function canSeeOrder(user, order) {
    if (user.role === 'CUSTOMER') return order.customer_id === user.id;
    if (user.role === 'SHOPKEEPER') return order.shop_id === user.shop_id;
    return false;
  }

  function requireRole(user, role) {
    if (user.role !== role) throw forbidden();
  }

  // ---------- state transitions ----------

  /** Compare-and-set transition: fails if another request changed the item first. */
  async function transition(t, item, to, { actor, action, set = {}, details }) {
    const from = item.preparation_status;
    if (!canTransition(from, to)) {
      throw conflict('INVALID_STATUS_TRANSITION', `Cannot move item from ${from} to ${to}`, { from, to });
    }
    const cols = Object.keys(set);
    for (const c of cols) if (!SETTABLE.has(c)) throw new Error(`column ${c} is not settable`);
    const params = [to, item.id, from, item.version, ...cols.map((c) => set[c])];
    const assignments = cols.map((c, i) => `, ${c} = $${i + 5}`).join('');
    const res = await t.run(`UPDATE order_items SET preparation_status = $1, version = version + 1${assignments}
      WHERE id = $2 AND preparation_status = $3 AND version = $4`, params);
    if (res.rowCount !== 1) throw conflict('CONCURRENT_MODIFICATION', 'This item was updated by someone else. Refresh and try again.');
    await audit.record(t, { item, actor, action, from, to, details });
    Object.assign(item, set, { preparation_status: to, version: item.version + 1 });
    return item;
  }

  // ---------- orders ----------

  async function createOrder(t, customer, body) {
    requireRole(customer, 'CUSTOMER');
    const { items, paymentMethod } = validateNewOrder(body);
    const products = [];
    for (const it of items) {
      const p = await t.one('SELECT * FROM products WHERE id = $1 AND active', [it.productId]);
      if (!p) throw badRequest(`Product ${it.productId} is not available`, { field: 'items' });
      products.push({ ...p, quantity: it.quantity });
    }
    const shopId = products[0].shop_id;
    if (products.some((p) => p.shop_id !== shopId)) throw badRequest('All items in an order must come from the same shop');
    const total = products.reduce((s, p) => s + p.price_paise * p.quantity, 0);
    const at = clock.now();

    const { id: orderId } = await t.one(`INSERT INTO orders (order_code, customer_id, shop_id, payment_method, status, original_total_paise, payable_total_paise, created_at, updated_at)
      VALUES ($1, $2, $3, $4, 'PLACED', $5, $5, $6, $6) RETURNING id`,
    [`tmp-${Date.now()}-${Math.random()}`, customer.id, shopId, paymentMethod, total, at]);
    const orderCode = `${config.orderCodePrefix}${config.orderCodeOffset + orderId}`;
    await t.query('UPDATE orders SET order_code = $1 WHERE id = $2', [orderCode, orderId]);

    for (const p of products) {
      const original = p.price_paise * p.quantity;
      const row = await t.one(`INSERT INTO order_items (order_id, product_id, product_name, unit_label, unit_price_paise, quantity,
        requested_quantity, original_price, preparation_type, preparation_status, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8, 'PENDING_SHOP_CONFIRMATION', $9) RETURNING id`,
      [orderId, p.id, p.name, p.unit_label, p.price_paise, p.quantity, original, p.preparation_type, at]);
      await audit.record(t, {
        item: { id: row.id, order_id: orderId },
        actor: customer,
        action: 'ORDER_PLACED',
        to: S.PENDING_SHOP_CONFIRMATION,
        details: { requestedQuantity: p.quantity, originalPrice: original, preparationType: p.preparation_type },
      });
    }

    const order = await t.one('SELECT * FROM orders WHERE id = $1', [orderId]);
    await payments.openPayment(t, order);
    await notifications.notifyShop(t, shopId, {
      type: 'ORDER_PLACED',
      title: `New order ${orderCode}`,
      body: products.map((p) => `${p.quantity} × ${p.name} (${p.preparation_type === 'FRESH' ? 'fresh' : 'ready-made'})`).join(', '),
      orderId,
    });
    return getOrder(t, customer, orderId);
  }

  function itemView(i) {
    return {
      id: i.id,
      productId: i.product_id,
      productName: i.product_name,
      imageUrl: i.image_url || null,
      unitLabel: i.unit_label,
      unitPrice: i.unit_price_paise,
      preparationType: i.preparation_type,
      preparationStatus: i.preparation_status,
      requestedQuantity: i.requested_quantity,
      acceptedQuantity: i.accepted_quantity,
      unavailableQuantity: i.unavailable_quantity,
      originalPrice: i.original_price,
      revisedPrice: i.revised_price,
      estimatedPreparationMinutes: i.estimated_preparation_minutes,
      shopDecidedAt: iso(i.shop_decided_at),
      offerExpiresAt: iso(i.offer_expires_at),
      customerApprovedAt: iso(i.customer_approved_at),
      preparationStep: i.preparation_step || null,
      preparationStartedAt: iso(i.preparation_started_at),
      preparationStepAt: iso(i.preparation_step_at),
      shopNote: i.shop_note,
      declineReason: i.decline_reason,
      version: i.version,
    };
  }

  async function orderView(q, o, { withEvents = true } = {}) {
    const items = await q.query(`SELECT oi.*, p.image_url FROM order_items oi JOIN products p ON p.id = oi.product_id
      WHERE oi.order_id = $1 ORDER BY oi.id`, [o.id]);
    return {
      id: o.id,
      orderCode: o.order_code,
      status: o.status,
      paymentMethod: o.payment_method,
      originalTotal: o.original_total_paise,
      payableTotal: o.payable_total_paise,
      createdAt: iso(o.created_at),
      updatedAt: iso(o.updated_at),
      customer: { id: o.customer_id, name: o.customer_name },
      items: items.map(itemView),
      payment: await payments.view(q, o.id),
      events: withEvents ? await audit.listForOrder(q, o.id) : undefined,
    };
  }

  const ORDER_SELECT = 'SELECT o.*, u.name AS customer_name FROM orders o JOIN users u ON u.id = o.customer_id';

  async function getOrder(q, user, orderId) {
    const o = await q.one(`${ORDER_SELECT} WHERE o.id = $1`, [orderId]);
    if (!o || !canSeeOrder(user, o)) throw notFound('Order');
    return orderView(q, o);
  }

  async function listOrders(q, user) {
    const rows = user.role === 'CUSTOMER'
      ? await q.query(`${ORDER_SELECT} WHERE o.customer_id = $1 ORDER BY o.id DESC LIMIT 100`, [user.id])
      : await q.query(`${ORDER_SELECT} WHERE o.shop_id = $1 ORDER BY o.id DESC LIMIT 100`, [user.shop_id]);
    const out = [];
    for (const o of rows) out.push(await orderView(q, o, { withEvents: false }));
    return out;
  }

  // ---------- shopkeeper decision: FULL / PARTIAL / REJECT ----------

  async function shopDecision(t, shopkeeper, orderId, itemId, body) {
    requireRole(shopkeeper, 'SHOPKEEPER');
    const item = await loadItemForUpdate(t, shopkeeper, orderId, itemId);
    if (item.preparation_status !== S.PENDING_SHOP_CONFIRMATION) {
      throw conflict('ITEM_ALREADY_DECIDED', `This item has already been handled (${item.preparation_status})`, {
        preparationStatus: item.preparation_status,
      });
    }
    const v = validateShopDecision(body, item);
    const at = clock.now();

    if (v.decision === 'FULL') {
      await stock.reserve(t, item, item.requested_quantity);
      await transition(t, item, S.SHOP_ACCEPTED, {
        actor: shopkeeper,
        action: 'SHOP_ACCEPTED_FULL',
        set: {
          accepted_quantity: item.requested_quantity,
          unavailable_quantity: 0,
          revised_price: item.original_price,
          estimated_preparation_minutes: v.estimatedPreparationMinutes,
          shop_note: v.note,
          shop_decided_at: at,
        },
        details: { acceptedQuantity: item.requested_quantity, estimatedPreparationMinutes: v.estimatedPreparationMinutes, note: v.note },
      });
      await notifications.notify(t, item.customer_id, {
        type: 'ITEM_CONFIRMED',
        title: `Order ${item.order_code} confirmed`,
        body: `The shop accepted ${item.requested_quantity} × ${item.product_name}. Estimated preparation time: ${v.estimatedPreparationMinutes} min.`,
        orderId, itemId,
      });
    } else if (v.decision === 'PARTIAL') {
      // Reserve the offered quantity now so it is still there if the customer accepts.
      await stock.reserve(t, item, v.acceptedQuantity);
      await transition(t, item, S.PARTIALLY_ACCEPTED, {
        actor: shopkeeper,
        action: 'SHOP_PARTIAL_OFFER',
        set: {
          accepted_quantity: v.acceptedQuantity,
          unavailable_quantity: v.unavailableQuantity,
          revised_price: v.revisedPrice,
          estimated_preparation_minutes: v.estimatedPreparationMinutes,
          shop_note: v.note,
          shop_decided_at: at,
        },
        details: {
          requestedQuantity: item.requested_quantity,
          acceptedQuantity: v.acceptedQuantity,
          unavailableQuantity: v.unavailableQuantity,
          originalPrice: item.original_price,
          revisedPrice: v.revisedPrice,
          estimatedPreparationMinutes: v.estimatedPreparationMinutes,
          note: v.note,
        },
      });
      const expiresAt = new Date(at.getTime() + config.offerTtlMinutes * 60_000);
      await transition(t, item, S.AWAITING_CUSTOMER_APPROVAL, {
        actor: null,
        action: 'OFFER_SENT_TO_CUSTOMER',
        set: { offer_expires_at: expiresAt },
        details: { offerExpiresAt: expiresAt.toISOString() },
      });
      await notifications.notify(t, item.customer_id, {
        type: 'PARTIAL_OFFER',
        title: `Action needed: partial offer for order ${item.order_code}`,
        body: `The shop can prepare only ${v.acceptedQuantity} of the ${item.requested_quantity} × ${item.product_name} you ordered `
          + `(${v.unavailableQuantity} unavailable). Revised price: ${rupees(v.revisedPrice)} (was ${rupees(item.original_price)}). `
          + `Estimated preparation: ${v.estimatedPreparationMinutes} min after you accept. Please accept or decline within ${config.offerTtlMinutes} minutes. Nothing is prepared or charged until you accept.`,
        orderId, itemId,
      });
    } else {
      await transition(t, item, S.REJECTED_BY_SHOP, {
        actor: shopkeeper,
        action: 'SHOP_REJECTED',
        set: { accepted_quantity: 0, unavailable_quantity: item.requested_quantity, revised_price: 0, shop_note: v.note, shop_decided_at: at },
        details: { reason: v.note },
      });
      await notifications.notify(t, item.customer_id, {
        type: 'ITEM_REJECTED',
        title: `Item unavailable in order ${item.order_code}`,
        body: `Sorry, the shop cannot prepare ${item.product_name} right now.${v.note ? ` Reason: ${v.note}` : ''} You will not be charged for it.`,
        orderId, itemId,
      });
    }
    await payments.reconcile(t, orderId);
    return getOrder(t, shopkeeper, orderId);
  }

  // ---------- customer approval / decline ----------

  function assertOpenOffer(item) {
    if (item.preparation_status !== S.AWAITING_CUSTOMER_APPROVAL) {
      throw conflict(item.preparation_status === S.OFFER_EXPIRED ? 'OFFER_EXPIRED' : 'OFFER_NOT_OPEN',
        `There is no open offer for this item (${item.preparation_status})`, { preparationStatus: item.preparation_status });
    }
    if (new Date(item.offer_expires_at).getTime() <= clock.now().getTime()) {
      throw conflict('OFFER_EXPIRED', 'This offer has expired');
    }
  }

  async function acceptOffer(t, customer, orderId, itemId) {
    requireRole(customer, 'CUSTOMER');
    const item = await loadItemForUpdate(t, customer, orderId, itemId);
    if (item.preparation_status === S.CUSTOMER_ACCEPTED) return { order: await getOrder(t, customer, orderId), unchanged: true };
    assertOpenOffer(item);
    await transition(t, item, S.CUSTOMER_ACCEPTED, {
      actor: customer,
      action: 'CUSTOMER_ACCEPTED_OFFER',
      set: { customer_approved_at: clock.now() },
      details: { acceptedQuantity: item.accepted_quantity, revisedPrice: item.revised_price },
    });
    await payments.reconcile(t, orderId);
    await notifications.notifyShop(t, item.shop_id, {
      type: 'OFFER_ACCEPTED',
      title: `Customer accepted offer for ${item.order_code}`,
      body: `Prepare ${item.accepted_quantity} × ${item.product_name} for ${rupees(item.revised_price)}. You can start preparation now.`,
      orderId, itemId,
    });
    return { order: await getOrder(t, customer, orderId), unchanged: false };
  }

  async function declineOffer(t, customer, orderId, itemId, body = {}) {
    requireRole(customer, 'CUSTOMER');
    const reason = optionalText(body && body.reason, 'reason');
    const item = await loadItemForUpdate(t, customer, orderId, itemId);
    if (item.preparation_status === S.CUSTOMER_DECLINED) return { order: await getOrder(t, customer, orderId), unchanged: true };
    assertOpenOffer(item);
    await transition(t, item, S.CUSTOMER_DECLINED, {
      actor: customer,
      action: 'CUSTOMER_DECLINED_OFFER',
      set: { decline_reason: reason },
      details: { reason },
    });
    await stock.release(t, item);
    await payments.reconcile(t, orderId);
    await notifications.notifyShop(t, item.shop_id, {
      type: 'OFFER_DECLINED',
      title: `Customer declined offer for ${item.order_code}`,
      body: `Do not prepare ${item.product_name}. The reserved ${item.accepted_quantity} have been released.${reason ? ` Reason: ${reason}` : ''}`,
      orderId, itemId,
    });
    return { order: await getOrder(t, customer, orderId), unchanged: false };
  }

  // ---------- fulfilment status updates ----------

  const CUSTOMER_STATUS_MESSAGES = {
    [S.PREPARING]: (i) => ({ type: 'PREPARATION_STARTED', title: `Preparing your ${i.product_name}`, body: `The shop has started preparing ${i.accepted_quantity} × ${i.product_name} (order ${i.order_code}). Estimated time: ${i.estimated_preparation_minutes} min.` }),
    [S.READY_FOR_PACKING]: (i) => ({ type: 'ITEM_READY', title: `${i.product_name} is ready`, body: `${i.accepted_quantity} × ${i.product_name} (order ${i.order_code}) is ready and being packed.` }),
    [S.OUT_FOR_DELIVERY]: (i) => ({ type: 'OUT_FOR_DELIVERY', title: `Order ${i.order_code} is on the way`, body: `${i.product_name} is out for delivery.` }),
    [S.DELIVERED]: (i) => ({ type: 'DELIVERED', title: `Order ${i.order_code} delivered`, body: `${i.product_name} has been delivered. Enjoy!` }),
  };

  async function updateStatus(t, shopkeeper, orderId, itemId, body) {
    requireRole(shopkeeper, 'SHOPKEEPER');
    const to = body && body.status;
    if (!FULFILMENT_STATUSES.includes(to)) {
      throw badRequest(`status must be one of ${FULFILMENT_STATUSES.join(', ')}`, { field: 'status' });
    }
    const item = await loadItemForUpdate(t, shopkeeper, orderId, itemId);
    if (item.preparation_status === to) return { order: await getOrder(t, shopkeeper, orderId), unchanged: true };

    if (to === S.PREPARING) {
      // Never start preparation before agreement: full acceptance, or an explicitly approved partial offer.
      const agreed = item.preparation_status === S.SHOP_ACCEPTED
        || (item.preparation_status === S.CUSTOMER_ACCEPTED && item.customer_approved_at);
      if (!agreed) {
        throw conflict('CUSTOMER_APPROVAL_REQUIRED', `Preparation cannot start while the item is ${item.preparation_status}`, {
          preparationStatus: item.preparation_status,
        });
      }
    }
    const at = clock.now();
    const set = to === S.PREPARING ? { preparation_step: 'SLICING', preparation_started_at: at, preparation_step_at: at } : {};
    await transition(t, item, to, { actor: shopkeeper, action: `STATUS_${to}`, set });
    if (to === S.PREPARING) await stock.deduct(t, item);
    await payments.reconcile(t, orderId);
    const msg = CUSTOMER_STATUS_MESSAGES[to];
    if (msg) await notifications.notify(t, item.customer_id, { ...msg(item), orderId, itemId });
    return { order: await getOrder(t, shopkeeper, orderId), unchanged: false };
  }

  // ---------- kitchen steps inside PREPARING ----------

  /** Records the shopkeeper moving to the next kitchen step. Forward-only; repeating the current step is a no-op. */
  async function updateStep(t, shopkeeper, orderId, itemId, body) {
    requireRole(shopkeeper, 'SHOPKEEPER');
    const step = body && body.step;
    if (!PREPARATION_STEPS.includes(step)) {
      throw badRequest(`step must be one of ${PREPARATION_STEPS.join(', ')}`, { field: 'step' });
    }
    const item = await loadItemForUpdate(t, shopkeeper, orderId, itemId);
    if (item.preparation_status !== S.PREPARING) {
      throw conflict('STEP_NOT_ALLOWED', `Kitchen steps can only be recorded while preparing (item is ${item.preparation_status})`, {
        preparationStatus: item.preparation_status,
      });
    }
    const from = item.preparation_step || 'SLICING';
    if (step === from) return { order: await getOrder(t, shopkeeper, orderId), unchanged: true };
    if (PREPARATION_STEPS.indexOf(step) < PREPARATION_STEPS.indexOf(from)) {
      throw conflict('STEP_BACKWARDS', `Cannot go back from ${from} to ${step}`, { from, to: step });
    }
    const res = await t.run(`UPDATE order_items SET preparation_step = $1, preparation_step_at = $2, version = version + 1
      WHERE id = $3 AND version = $4 AND preparation_status = 'PREPARING'`, [step, clock.now(), item.id, item.version]);
    if (res.rowCount !== 1) throw conflict('CONCURRENT_MODIFICATION', 'This item was updated by someone else. Refresh and try again.');
    await audit.record(t, {
      item, actor: shopkeeper, action: `STEP_${step}`, from: S.PREPARING, to: S.PREPARING, details: { fromStep: from, toStep: step },
    });
    return { order: await getOrder(t, shopkeeper, orderId), unchanged: false };
  }

  // ---------- offer expiry ----------

  /** Expires every open offer past its deadline. Run in its own transaction. Returns the number expired. */
  async function expireDueOffers(t) {
    const due = await t.query(`SELECT oi.*, o.shop_id, o.customer_id, o.order_code FROM order_items oi JOIN orders o ON o.id = oi.order_id
      WHERE oi.preparation_status = $1 AND oi.offer_expires_at <= $2
      ORDER BY oi.id LIMIT 200 FOR UPDATE OF oi SKIP LOCKED`, [S.AWAITING_CUSTOMER_APPROVAL, clock.now()]);
    for (const item of due) {
      await transition(t, item, S.OFFER_EXPIRED, { actor: null, action: 'OFFER_EXPIRED', details: { offerExpiresAt: iso(item.offer_expires_at) } });
      await stock.release(t, item);
      await payments.reconcile(t, item.order_id);
      const message = {
        type: 'OFFER_EXPIRED',
        title: `Offer expired for ${item.order_code}`,
        body: `The partial offer for ${item.product_name} expired without a response. It will not be prepared or charged.`,
        orderId: item.order_id,
        itemId: item.id,
      };
      await notifications.notify(t, item.customer_id, message);
      await notifications.notifyShop(t, item.shop_id, message);
    }
    return due.length;
  }

  return { createOrder, getOrder, listOrders, shopDecision, acceptOffer, declineOffer, updateStatus, updateStep, expireDueOffers };
}

module.exports = { createOrderService };
