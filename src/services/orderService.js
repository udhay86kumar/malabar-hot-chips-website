'use strict';
const { PreparationStatus: S, FULFILMENT_STATUSES, canTransition } = require('../domain/preparationStatus');
const { badRequest, notFound, conflict, forbidden } = require('../domain/errors');
const { validateShopDecision, validateNewOrder, optionalText } = require('../domain/validation');

const rupees = (paise) => `₹${(paise / 100).toFixed(2)}`;

/**
 * Order and order-item preparation workflow. Every mutating method must run inside a
 * transaction (see app.js `tx`) so stock, status, audit, payment and notification rows commit together.
 */
function createOrderService({ db, clock, config, audit, stock, payments, notifications }) {
  const now = () => clock.now().toISOString();

  // ---------- loading & authorization ----------

  const itemQuery = db.prepare(`SELECT oi.*, o.shop_id, o.customer_id, o.order_code
    FROM order_items oi JOIN orders o ON o.id = oi.order_id WHERE oi.id = ? AND oi.order_id = ?`);

  /** Returns the item only if `user` may act on it; otherwise 404 so other users' orders are not disclosed. */
  function loadItem(user, orderId, itemId) {
    const item = itemQuery.get(itemId, orderId);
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
  function transition(item, to, { actor, action, set = {}, details }) {
    const from = item.preparation_status;
    if (!canTransition(from, to)) {
      throw conflict('INVALID_STATUS_TRANSITION', `Cannot move item from ${from} to ${to}`, { from, to });
    }
    const cols = Object.keys(set);
    const assignments = cols.map((c) => `${c} = @${c}`).join(', ');
    const res = db.prepare(`UPDATE order_items SET preparation_status = @to, version = version + 1${assignments ? `, ${assignments}` : ''}
      WHERE id = @id AND preparation_status = @from AND version = @version`).run({ ...set, to, id: item.id, from, version: item.version });
    if (res.changes !== 1) throw conflict('CONCURRENT_MODIFICATION', 'This item was updated by someone else. Refresh and try again.');
    audit.record({ item, actor, action, from, to, details });
    Object.assign(item, set, { preparation_status: to, version: item.version + 1 });
    return item;
  }

  // ---------- orders ----------

  function createOrder(customer, body) {
    requireRole(customer, 'CUSTOMER');
    const { items, paymentMethod } = validateNewOrder(body);
    const products = items.map((it) => {
      const p = db.prepare('SELECT * FROM products WHERE id = ? AND active = 1').get(it.productId);
      if (!p) throw badRequest(`Product ${it.productId} is not available`, { field: 'items' });
      return { ...p, quantity: it.quantity };
    });
    const shopId = products[0].shop_id;
    if (products.some((p) => p.shop_id !== shopId)) throw badRequest('All items in an order must come from the same shop');
    const total = products.reduce((s, p) => s + p.price_paise * p.quantity, 0);
    const at = now();

    const info = db.prepare(`INSERT INTO orders (order_code, customer_id, shop_id, payment_method, status, original_total_paise, payable_total_paise, created_at, updated_at)
      VALUES (?, ?, ?, ?, 'PLACED', ?, ?, ?, ?)`).run(`tmp-${at}-${Math.random()}`, customer.id, shopId, paymentMethod, total, total, at, at);
    const orderId = Number(info.lastInsertRowid);
    const orderCode = `${config.orderCodePrefix}${config.orderCodeOffset + orderId}`;
    db.prepare('UPDATE orders SET order_code = ? WHERE id = ?').run(orderCode, orderId);

    const insertItem = db.prepare(`INSERT INTO order_items (order_id, product_id, product_name, unit_label, unit_price_paise, quantity,
      requested_quantity, original_price, preparation_type, preparation_status, created_at)
      VALUES (@orderId, @productId, @name, @unit, @price, @qty, @qty, @original, @prepType, 'PENDING_SHOP_CONFIRMATION', @at)`);
    for (const p of products) {
      const r = insertItem.run({
        orderId, productId: p.id, name: p.name, unit: p.unit_label, price: p.price_paise, qty: p.quantity,
        original: p.price_paise * p.quantity, prepType: p.preparation_type, at,
      });
      audit.record({
        item: { id: Number(r.lastInsertRowid), order_id: orderId },
        actor: customer,
        action: 'ORDER_PLACED',
        to: S.PENDING_SHOP_CONFIRMATION,
        details: { requestedQuantity: p.quantity, originalPrice: p.price_paise * p.quantity, preparationType: p.preparation_type },
      });
    }

    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
    payments.openPayment(order);
    notifications.notifyShop(shopId, {
      type: 'ORDER_PLACED',
      title: `New order ${orderCode}`,
      body: products.map((p) => `${p.quantity} × ${p.name} (${p.preparation_type === 'FRESH' ? 'fresh' : 'ready-made'})`).join(', '),
      orderId,
    });
    return getOrder(customer, orderId);
  }

  function itemView(i) {
    return {
      id: i.id,
      productId: i.product_id,
      productName: i.product_name,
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
      shopDecidedAt: i.shop_decided_at,
      offerExpiresAt: i.offer_expires_at,
      customerApprovedAt: i.customer_approved_at,
      shopNote: i.shop_note,
      declineReason: i.decline_reason,
      version: i.version,
    };
  }

  function orderView(o, { withEvents = true } = {}) {
    return {
      id: o.id,
      orderCode: o.order_code,
      status: o.status,
      paymentMethod: o.payment_method,
      originalTotal: o.original_total_paise,
      payableTotal: o.payable_total_paise,
      createdAt: o.created_at,
      updatedAt: o.updated_at,
      customer: { id: o.customer_id, name: o.customer_name },
      items: db.prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY id').all(o.id).map(itemView),
      payment: payments.view(o.id),
      events: withEvents ? audit.listForOrder(o.id) : undefined,
    };
  }

  const orderQuery = db.prepare(`SELECT o.*, u.name AS customer_name FROM orders o JOIN users u ON u.id = o.customer_id WHERE o.id = ?`);

  function getOrder(user, orderId) {
    const o = orderQuery.get(orderId);
    if (!o || !canSeeOrder(user, o)) throw notFound('Order');
    return orderView(o);
  }

  function listOrders(user) {
    const rows = user.role === 'CUSTOMER'
      ? db.prepare(`SELECT o.*, u.name AS customer_name FROM orders o JOIN users u ON u.id = o.customer_id WHERE o.customer_id = ? ORDER BY o.id DESC`).all(user.id)
      : db.prepare(`SELECT o.*, u.name AS customer_name FROM orders o JOIN users u ON u.id = o.customer_id WHERE o.shop_id = ? ORDER BY o.id DESC`).all(user.shop_id);
    return rows.map((o) => orderView(o, { withEvents: false }));
  }

  // ---------- shopkeeper decision: FULL / PARTIAL / REJECT ----------

  function shopDecision(shopkeeper, orderId, itemId, body) {
    requireRole(shopkeeper, 'SHOPKEEPER');
    const item = loadItem(shopkeeper, orderId, itemId);
    if (item.preparation_status !== S.PENDING_SHOP_CONFIRMATION) {
      throw conflict('ITEM_ALREADY_DECIDED', `This item has already been handled (${item.preparation_status})`, {
        preparationStatus: item.preparation_status,
      });
    }
    const v = validateShopDecision(body, item);
    const at = now();

    if (v.decision === 'FULL') {
      stock.reserve(item, item.requested_quantity);
      transition(item, S.SHOP_ACCEPTED, {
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
      notifications.notify(item.customer_id, {
        type: 'ITEM_CONFIRMED',
        title: `Order ${item.order_code} confirmed`,
        body: `The shop accepted ${item.requested_quantity} × ${item.product_name}. Estimated preparation time: ${v.estimatedPreparationMinutes} min.`,
        orderId, itemId,
      });
    } else if (v.decision === 'PARTIAL') {
      // Reserve the offered quantity now so it is still there if the customer accepts.
      stock.reserve(item, v.acceptedQuantity);
      transition(item, S.PARTIALLY_ACCEPTED, {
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
      const expiresAt = new Date(clock.now().getTime() + config.offerTtlMinutes * 60_000).toISOString();
      transition(item, S.AWAITING_CUSTOMER_APPROVAL, {
        actor: null,
        action: 'OFFER_SENT_TO_CUSTOMER',
        set: { offer_expires_at: expiresAt },
        details: { offerExpiresAt: expiresAt },
      });
      notifications.notify(item.customer_id, {
        type: 'PARTIAL_OFFER',
        title: `Action needed: partial offer for order ${item.order_code}`,
        body: `The shop can prepare only ${v.acceptedQuantity} of the ${item.requested_quantity} × ${item.product_name} you ordered `
          + `(${v.unavailableQuantity} unavailable). Revised price: ${rupees(v.revisedPrice)} (was ${rupees(item.original_price)}). `
          + `Estimated preparation: ${v.estimatedPreparationMinutes} min after you accept. Please accept or decline within ${config.offerTtlMinutes} minutes. Nothing is prepared or charged until you accept.`,
        orderId, itemId,
      });
    } else {
      transition(item, S.REJECTED_BY_SHOP, {
        actor: shopkeeper,
        action: 'SHOP_REJECTED',
        set: { accepted_quantity: 0, unavailable_quantity: item.requested_quantity, revised_price: 0, shop_note: v.note, shop_decided_at: at },
        details: { reason: v.note },
      });
      notifications.notify(item.customer_id, {
        type: 'ITEM_REJECTED',
        title: `Item unavailable in order ${item.order_code}`,
        body: `Sorry, the shop cannot prepare ${item.product_name} right now.${v.note ? ` Reason: ${v.note}` : ''} You will not be charged for it.`,
        orderId, itemId,
      });
    }
    payments.reconcile(orderId);
    return getOrder(shopkeeper, orderId);
  }

  // ---------- customer approval / decline ----------

  function assertOfferOpen(item) {
    if (item.preparation_status === S.AWAITING_CUSTOMER_APPROVAL && item.offer_expires_at <= now()) {
      throw conflict('OFFER_EXPIRED', 'This offer has expired');
    }
  }

  function acceptOffer(customer, orderId, itemId) {
    requireRole(customer, 'CUSTOMER');
    const item = loadItem(customer, orderId, itemId);
    if (item.preparation_status === S.CUSTOMER_ACCEPTED) return { order: getOrder(customer, orderId), unchanged: true };
    if (item.preparation_status !== S.AWAITING_CUSTOMER_APPROVAL) {
      throw conflict(item.preparation_status === S.OFFER_EXPIRED ? 'OFFER_EXPIRED' : 'OFFER_NOT_OPEN',
        `There is no open offer for this item (${item.preparation_status})`, { preparationStatus: item.preparation_status });
    }
    assertOfferOpen(item);
    const at = now();
    transition(item, S.CUSTOMER_ACCEPTED, {
      actor: customer,
      action: 'CUSTOMER_ACCEPTED_OFFER',
      set: { customer_approved_at: at },
      details: { acceptedQuantity: item.accepted_quantity, revisedPrice: item.revised_price },
    });
    payments.reconcile(orderId);
    notifications.notifyShop(item.shop_id, {
      type: 'OFFER_ACCEPTED',
      title: `Customer accepted offer for ${item.order_code}`,
      body: `Prepare ${item.accepted_quantity} × ${item.product_name} for ${rupees(item.revised_price)}. You can start preparation now.`,
      orderId, itemId,
    });
    return { order: getOrder(customer, orderId), unchanged: false };
  }

  function declineOffer(customer, orderId, itemId, body = {}) {
    requireRole(customer, 'CUSTOMER');
    const reason = optionalText(body && body.reason, 'reason');
    const item = loadItem(customer, orderId, itemId);
    if (item.preparation_status === S.CUSTOMER_DECLINED) return { order: getOrder(customer, orderId), unchanged: true };
    if (item.preparation_status !== S.AWAITING_CUSTOMER_APPROVAL) {
      throw conflict(item.preparation_status === S.OFFER_EXPIRED ? 'OFFER_EXPIRED' : 'OFFER_NOT_OPEN',
        `There is no open offer for this item (${item.preparation_status})`, { preparationStatus: item.preparation_status });
    }
    assertOfferOpen(item);
    transition(item, S.CUSTOMER_DECLINED, {
      actor: customer,
      action: 'CUSTOMER_DECLINED_OFFER',
      set: { decline_reason: reason },
      details: { reason },
    });
    stock.release(item);
    payments.reconcile(orderId);
    notifications.notifyShop(item.shop_id, {
      type: 'OFFER_DECLINED',
      title: `Customer declined offer for ${item.order_code}`,
      body: `Do not prepare ${item.product_name}. The reserved ${item.accepted_quantity} have been released.${reason ? ` Reason: ${reason}` : ''}`,
      orderId, itemId,
    });
    return { order: getOrder(customer, orderId), unchanged: false };
  }

  // ---------- fulfilment status updates ----------

  const CUSTOMER_STATUS_MESSAGES = {
    [S.PREPARING]: (i) => ({ type: 'PREPARATION_STARTED', title: `Preparing your ${i.product_name}`, body: `The shop has started preparing ${i.accepted_quantity} × ${i.product_name} (order ${i.order_code}). Estimated time: ${i.estimated_preparation_minutes} min.` }),
    [S.READY_FOR_PACKING]: (i) => ({ type: 'ITEM_READY', title: `${i.product_name} is ready`, body: `${i.accepted_quantity} × ${i.product_name} (order ${i.order_code}) is ready and being packed.` }),
    [S.OUT_FOR_DELIVERY]: (i) => ({ type: 'OUT_FOR_DELIVERY', title: `Order ${i.order_code} is on the way`, body: `${i.product_name} is out for delivery.` }),
    [S.DELIVERED]: (i) => ({ type: 'DELIVERED', title: `Order ${i.order_code} delivered`, body: `${i.product_name} has been delivered. Enjoy!` }),
  };

  function updateStatus(shopkeeper, orderId, itemId, body) {
    requireRole(shopkeeper, 'SHOPKEEPER');
    const to = body && body.status;
    if (!FULFILMENT_STATUSES.includes(to)) {
      throw badRequest(`status must be one of ${FULFILMENT_STATUSES.join(', ')}`, { field: 'status' });
    }
    const item = loadItem(shopkeeper, orderId, itemId);
    if (item.preparation_status === to) return { order: getOrder(shopkeeper, orderId), unchanged: true };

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
    transition(item, to, { actor: shopkeeper, action: `STATUS_${to}` });
    if (to === S.PREPARING) stock.deduct(item);
    payments.reconcile(orderId);
    const msg = CUSTOMER_STATUS_MESSAGES[to];
    if (msg) notifications.notify(item.customer_id, { ...msg(item), orderId, itemId });
    return { order: getOrder(shopkeeper, orderId), unchanged: false };
  }

  // ---------- offer expiry ----------

  /** Expires every open offer past its deadline. Run in its own transaction. Returns the number expired. */
  function expireDueOffers() {
    const due = db.prepare(`SELECT oi.*, o.shop_id, o.customer_id, o.order_code FROM order_items oi JOIN orders o ON o.id = oi.order_id
      WHERE oi.preparation_status = ? AND oi.offer_expires_at <= ?`).all(S.AWAITING_CUSTOMER_APPROVAL, now());
    for (const item of due) {
      transition(item, S.OFFER_EXPIRED, { actor: null, action: 'OFFER_EXPIRED', details: { offerExpiresAt: item.offer_expires_at } });
      stock.release(item);
      payments.reconcile(item.order_id);
      const message = {
        type: 'OFFER_EXPIRED',
        title: `Offer expired for ${item.order_code}`,
        body: `The partial offer for ${item.product_name} expired without a response. It will not be prepared or charged.`,
        orderId: item.order_id,
        itemId: item.id,
      };
      notifications.notify(item.customer_id, message);
      notifications.notifyShop(item.shop_id, message);
    }
    return due.length;
  }

  return { createOrder, getOrder, listOrders, shopDecision, acceptOffer, declineOffer, updateStatus, expireDueOffers };
}

module.exports = { createOrderService };
