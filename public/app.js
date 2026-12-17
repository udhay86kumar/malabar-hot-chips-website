'use strict';
/* Malabar Hot Chips: customer storefront and shopkeeper dashboard (no build step). */

const state = { token: localStorage.getItem('token'), user: null, view: null, orders: [], products: [], notifications: [], shopTab: 'decide' };
const $ = (sel, root = document) => root.querySelector(sel);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (paise) => `₹${(Number(paise) / 100).toFixed(2)}`;
const time = (iso) => (iso ? new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '');
const newKey = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

const STATUS = {
  PENDING_SHOP_CONFIRMATION: ['Waiting for shop', 'info'],
  SHOP_ACCEPTED: ['Confirmed', 'ok'],
  PARTIALLY_ACCEPTED: ['Partially accepted', 'warn'],
  AWAITING_CUSTOMER_APPROVAL: ['Awaiting customer approval', 'warn'],
  CUSTOMER_ACCEPTED: ['Customer accepted', 'ok'],
  PREPARING: ['Preparing', 'info'],
  READY_FOR_PACKING: ['Ready for packing', 'info'],
  PACKED: ['Packed', 'info'],
  OUT_FOR_DELIVERY: ['Out for delivery', 'info'],
  DELIVERED: ['Delivered', 'ok'],
  CUSTOMER_DECLINED: ['Declined by customer', 'danger'],
  REJECTED_BY_SHOP: ['Rejected by shop', 'danger'],
  OFFER_EXPIRED: ['Offer expired', 'danger'],
};
const NEXT_STEP = {
  SHOP_ACCEPTED: ['PREPARING', 'Start preparing'],
  CUSTOMER_ACCEPTED: ['PREPARING', 'Start preparing'],
  PREPARING: ['READY_FOR_PACKING', 'Mark ready for packing'],
  READY_FOR_PACKING: ['PACKED', 'Mark packed'],
  PACKED: ['OUT_FOR_DELIVERY', 'Send out for delivery'],
  OUT_FOR_DELIVERY: ['DELIVERED', 'Mark delivered'],
};
const statusBadge = (s) => `<span class="badge ${STATUS[s]?.[1] || ''}">${esc(STATUS[s]?.[0] || s)}</span>`;
const prepBadge = (t) => (t === 'FRESH' ? '<span class="badge fresh">Fresh · made to order</span>' : '<span class="badge">Ready-made</span>');

// ---------- API ----------
class ApiError extends Error {
  constructor(status, body) {
    super(body?.error?.message || `Request failed (${status})`);
    this.status = status;
    this.code = body?.error?.code;
    this.details = body?.error?.details;
  }
}

async function api(path, { method = 'GET', body, idempotencyKey } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;
  let res;
  try {
    res = await fetch(`/api${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError(0, { error: { code: 'NETWORK', message: 'Network error. Check your connection and try again.' } });
  }
  if (res.status === 401 && path !== '/auth/login') {
    signOut();
    throw new ApiError(401, { error: { message: 'Your session expired. Please sign in again.' } });
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data);
  return data;
}

/**
 * Sends a mutation with an Idempotency-Key. The key is kept for the button's action until it succeeds,
 * so a retry after a network error can never apply twice.
 */
const pendingKeys = new Map();
async function mutate(actionId, path, body) {
  if (!pendingKeys.has(actionId)) pendingKeys.set(actionId, newKey());
  try {
    const out = await api(path, { method: 'POST', body, idempotencyKey: pendingKeys.get(actionId) });
    pendingKeys.delete(actionId);
    return out;
  } catch (err) {
    if (err.status !== 0) pendingKeys.delete(actionId); // server answered: a new attempt gets a new key
    throw err;
  }
}

async function withBusy(button, fn) {
  const buttons = button.closest('[data-busy-scope]')?.querySelectorAll('button') || [button];
  buttons.forEach((b) => { b.disabled = true; });
  button.setAttribute('aria-busy', 'true');
  try {
    return await fn();
  } finally {
    buttons.forEach((b) => { b.disabled = false; });
    button.removeAttribute('aria-busy');
  }
}

function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => { el.hidden = true; }, 3500);
}

// ---------- session ----------
function signOut() {
  if (state.token) api('/auth/logout', { method: 'POST' }).catch(() => {});
  state.token = null;
  state.user = null;
  localStorage.removeItem('token');
  renderLogin();
}

async function boot() {
  $('#logout').onclick = signOut;
  $('#bell').onclick = toggleNotifications;
  if (!state.token) return renderLogin();
  try {
    state.user = (await api('/auth/me')).user;
    startApp();
  } catch {
    renderLogin();
  }
}

function renderLogin(error) {
  $('#nav').hidden = true;
  $('#session').hidden = true;
  $('#notifications').hidden = true;
  $('#main').innerHTML = `
    <section class="card login">
      <h1>Sign in</h1>
      <form id="login-form" data-busy-scope>
        <label class="field">Email <input name="email" type="email" required autocomplete="username"></label>
        <label class="field" style="margin-top:.5rem">Password <input name="password" type="password" required autocomplete="current-password"></label>
        ${error ? `<p class="form-error">${esc(error)}</p>` : ''}
        <div class="row" style="margin-top:1rem"><button class="btn btn-primary" type="submit">Sign in</button></div>
      </form>
      <p class="hint" style="margin-top:1rem">Demo accounts (password <code>chips123</code>):
        <button class="btn btn-ghost small" data-demo="customer@example.com">Customer</button>
        <button class="btn btn-ghost small" data-demo="shop@example.com">Shopkeeper</button></p>
    </section>`;
  const form = $('#login-form');
  document.querySelectorAll('[data-demo]').forEach((b) => {
    b.onclick = () => { form.email.value = b.dataset.demo; form.password.value = 'chips123'; form.requestSubmit(); };
  });
  form.onsubmit = async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button[type=submit]');
    try {
      const out = await withBusy(btn, () => api('/auth/login', { method: 'POST', body: { email: form.email.value, password: form.password.value } }));
      state.token = out.token;
      state.user = out.user;
      localStorage.setItem('token', out.token);
      startApp();
    } catch (err) {
      renderLogin(err.message);
    }
  };
}

function startApp() {
  $('#session').hidden = false;
  $('#who').textContent = `${state.user.name} · ${state.user.role === 'SHOPKEEPER' ? 'Shopkeeper' : 'Customer'}`;
  const views = state.user.role === 'SHOPKEEPER' ? [['dashboard', 'Order dashboard']] : [['orders', 'My orders'], ['shop', 'Order chips']];
  const nav = $('#nav');
  nav.hidden = false;
  nav.innerHTML = views.map(([id, label]) => `<button data-view="${id}">${esc(label)}</button>`).join('');
  nav.querySelectorAll('button').forEach((b) => { b.onclick = () => show(b.dataset.view); });
  show(views[0][0]);
  clearInterval(startApp.poll);
  startApp.poll = setInterval(() => refresh({ quiet: true }), 10_000);
}

function show(view) {
  state.view = view;
  document.querySelectorAll('#nav button').forEach((b) => b.setAttribute('aria-current', b.dataset.view === view ? 'page' : 'false'));
  $('#main').innerHTML = '<p class="skeleton">Loading…</p>';
  refresh();
}

/** Reloads data. Background refreshes never wipe a form the shopkeeper is filling in. */
async function refresh({ quiet = false } = {}) {
  if (!state.user) return;
  try {
    const [orders, notes] = await Promise.all([
      state.view === 'shop' ? null : api('/orders'),
      api('/notifications'),
      state.view === 'shop' && !quiet ? api('/products').then((r) => { state.products = r.products; }) : null,
    ]);
    if (orders) state.orders = orders.orders;
    state.notifications = notes.notifications;
    renderBell();
    if (quiet && document.querySelector('form.decision[data-dirty], [aria-busy="true"], #decline-form')) return;
    if (quiet && state.view === 'shop') return;
    render();
  } catch (err) {
    if (!quiet) $('#main').innerHTML = `<p class="error">${esc(err.message)}</p>`;
  }
}

function render() {
  if (state.view === 'dashboard') return renderDashboard();
  if (state.view === 'shop') return renderShop();
  return renderCustomerOrders();
}

// ---------- notifications ----------
function renderBell() {
  const unread = state.notifications.filter((n) => !n.readAt).length;
  const c = $('#bell-count');
  c.hidden = unread === 0;
  c.textContent = unread;
  if (!$('#notifications').hidden) renderNotifications();
}

function renderNotifications() {
  const el = $('#notifications');
  el.innerHTML = state.notifications.length
    ? state.notifications.map((n) => `<div class="notice ${n.readAt ? '' : 'unread'}" data-id="${n.id}">
        <strong>${esc(n.title)}</strong><div class="small">${esc(n.body)}</div><div class="hint">${time(n.createdAt)}</div></div>`).join('')
    : '<p class="empty">No notifications yet.</p>';
}

async function toggleNotifications() {
  const el = $('#notifications');
  el.hidden = !el.hidden;
  if (el.hidden) return;
  renderNotifications();
  const unread = state.notifications.filter((n) => !n.readAt);
  await Promise.all(unread.map((n) => api(`/notifications/${n.id}/read`, { method: 'POST' }).catch(() => {})));
  unread.forEach((n) => { n.readAt = new Date().toISOString(); });
  renderBell();
}

// ---------- shared order pieces ----------
function quantities(i) {
  return `<dl class="grid">
    <div class="stat"><dt>Requested</dt><dd>${i.requestedQuantity} × ${esc(i.unitLabel)}</dd></div>
    ${i.acceptedQuantity != null ? `<div class="stat"><dt>Accepted</dt><dd>${i.acceptedQuantity}</dd></div>` : ''}
    ${i.unavailableQuantity ? `<div class="stat"><dt>Unavailable</dt><dd>${i.unavailableQuantity}</dd></div>` : ''}
    <div class="stat"><dt>Price</dt><dd>${i.revisedPrice != null && i.revisedPrice !== i.originalPrice
      ? `<span class="strike">${money(i.originalPrice)}</span>${money(i.revisedPrice)}` : money(i.originalPrice)}</dd></div>
    ${i.estimatedPreparationMinutes ? `<div class="stat"><dt>Preparation</dt><dd>${i.estimatedPreparationMinutes} min</dd></div>` : ''}
  </dl>`;
}

function paymentLine(o) {
  const p = o.payment;
  if (!p) return '';
  if (p.method === 'COD') return `Cash on delivery · due ${money(p.codAmountDue)} <span class="badge">${esc(p.status.replace(/_/g, ' ').toLowerCase())}</span>`;
  const parts = [`Online · authorised ${money(p.authorizedAmount)}`];
  if (p.capturedAmount) parts.push(`charged ${money(p.capturedAmount)}`);
  if (p.refundedAmount) parts.push(`refunded ${money(p.refundedAmount)}`);
  return `${parts.join(' · ')} <span class="badge">${esc(p.status.replace(/_/g, ' ').toLowerCase())}</span>`;
}

function timeline(o) {
  if (!o.events) return '';
  return `<details><summary class="small muted">Decision history</summary><ul class="timeline">${o.events.map((e) => {
    const item = o.items.find((i) => i.id === e.orderItemId);
    return `<li><strong>${esc(e.action.replace(/_/g, ' ').toLowerCase())}</strong> · ${esc(item?.productName || '')} · ${esc(e.actorRole.toLowerCase())} · <span class="muted">${time(e.createdAt)}</span></li>`;
  }).join('')}</ul></details>`;
}

async function loadFullOrder(id) {
  return (await api(`/orders/${id}`)).order;
}

// ---------- customer ----------
function renderCustomerOrders() {
  const main = $('#main');
  if (!state.orders.length) {
    main.innerHTML = '<h1>My orders</h1><p class="empty">No orders yet. <button class="btn" id="go-shop">Order fresh chips</button></p>';
    $('#go-shop').onclick = () => show('shop');
    return;
  }
  main.innerHTML = `<h1>My orders</h1>${state.orders.map((o) => `
    <article class="card">
      <div class="card-head"><h2>Order ${esc(o.orderCode)}</h2><span class="muted small">${time(o.createdAt)}</span></div>
      ${o.items.map((i) => customerItem(o, i)).join('')}
      <div class="card-head" style="margin-top:.5rem"><div><strong>Payable: ${money(o.payableTotal)}</strong>
        ${o.payableTotal !== o.originalTotal ? `<span class="muted small"> (ordered ${money(o.originalTotal)})</span>` : ''}</div>
        <div class="small muted">${paymentLine(o)}</div></div>
      <div data-history="${o.id}"><button class="btn btn-ghost small" data-load-history="${o.id}">Show decision history</button></div>
    </article>`).join('')}`;

  main.querySelectorAll('[data-load-history]').forEach((b) => {
    b.onclick = () => withBusy(b, async () => {
      const full = await loadFullOrder(b.dataset.loadHistory);
      b.parentElement.innerHTML = timeline(full).replace('<details>', '<details open>');
    }).catch((err) => toast(err.message));
  });
  main.querySelectorAll('[data-accept]').forEach((b) => { b.onclick = () => respond(b, 'accept'); });
  main.querySelectorAll('[data-decline]').forEach((b) => { b.onclick = () => showDecline(b); });
}

function customerItem(o, i) {
  const offer = i.preparationStatus === 'AWAITING_CUSTOMER_APPROVAL';
  return `<section class="item">
    <div class="item-head"><div class="row"><h3 style="margin:0">${esc(i.productName)}</h3>${prepBadge(i.preparationType)}</div>${statusBadge(i.preparationStatus)}</div>
    ${offer ? offerCard(o, i) : quantities(i)}
    ${i.preparationStatus === 'CUSTOMER_DECLINED' ? '<p class="small muted">You declined this offer. It will not be prepared or charged.</p>' : ''}
    ${i.preparationStatus === 'OFFER_EXPIRED' ? '<p class="small muted">The offer expired without a response. It will not be prepared or charged.</p>' : ''}
    ${i.preparationStatus === 'REJECTED_BY_SHOP' ? `<p class="small muted">The shop couldn't prepare this item${i.shopNote ? `: ${esc(i.shopNote)}` : ''}. You won't be charged for it.</p>` : ''}
  </section>`;
}

function offerCard(o, i) {
  return `<div class="offer" data-busy-scope>
    <h3>The shop can prepare only part of your order</h3>
    <p>They can make <strong>${i.acceptedQuantity}</strong> of the <strong>${i.requestedQuantity}</strong> ${esc(i.productName)} you asked for.
       <strong>${i.unavailableQuantity}</strong> are unavailable. Your item stays fresh chips. Nothing is swapped.</p>
    <dl class="grid">
      <div class="stat"><dt>Accepted quantity</dt><dd>${i.acceptedQuantity}</dd></div>
      <div class="stat"><dt>Unavailable</dt><dd>${i.unavailableQuantity}</dd></div>
      <div class="stat"><dt>Revised price</dt><dd><span class="strike">${money(i.originalPrice)}</span>${money(i.revisedPrice)}</dd></div>
      <div class="stat"><dt>Ready in about</dt><dd>${i.estimatedPreparationMinutes} min after you accept</dd></div>
    </dl>
    ${i.shopNote ? `<p class="note">“${esc(i.shopNote)}”</p>` : ''}
    <p class="small muted">Preparation starts only after you accept. Respond by ${time(i.offerExpiresAt)}. Otherwise the offer expires and you will not be charged for this item.
      ${o.paymentMethod === 'ONLINE' ? 'You will never be charged more than the approved amount.' : 'Your cash-on-delivery amount will be updated.'}</p>
    <div class="row" data-actions>
      <button class="btn btn-primary" data-accept="${o.id}:${i.id}">Accept offer · ${money(i.revisedPrice)}</button>
      <button class="btn btn-danger" data-decline="${o.id}:${i.id}">Decline offer</button>
    </div>
    <div data-error></div>
  </div>`;
}

function showDecline(button) {
  const [orderId, itemId] = button.dataset.decline.split(':');
  const box = button.closest('.offer');
  box.querySelector('[data-actions]').innerHTML = `
    <form id="decline-form" style="width:100%">
      <label class="field">Reason (optional) <textarea name="reason" maxlength="500" rows="2"></textarea></label>
      <div class="row" style="margin-top:.5rem">
        <button class="btn btn-danger" type="submit">Confirm decline</button>
        <button class="btn btn-ghost" type="button" data-cancel>Keep offer open</button>
      </div>
    </form>`;
  const form = $('#decline-form', box);
  form.querySelector('[data-cancel]').onclick = () => render();
  form.onsubmit = (e) => {
    e.preventDefault();
    respond(form.querySelector('[type=submit]'), 'decline', { orderId, itemId, reason: form.reason.value });
  };
}

async function respond(button, action, opts = {}) {
  const [orderId, itemId] = opts.orderId ? [opts.orderId, opts.itemId] : button.dataset[action].split(':');
  const errBox = button.closest('.offer').querySelector('[data-error]');
  errBox.innerHTML = '';
  try {
    await withBusy(button, () => mutate(`${action}:${itemId}`, `/orders/${orderId}/items/${itemId}/offer/${action}`,
      action === 'decline' ? { reason: opts.reason || undefined } : {}));
    toast(action === 'accept' ? 'Offer accepted. The shop will start preparing your chips.' : 'Offer declined. The shop has been told.');
    await refresh();
  } catch (err) {
    errBox.innerHTML = `<p class="error">${esc(err.message)}</p>`;
    if (err.status === 409) setTimeout(refresh, 1500);
  }
}

function renderShop() {
  const main = $('#main');
  main.innerHTML = `<h1>Order chips</h1>
    <form id="order-form" class="card" data-busy-scope>
      ${state.products.map((p) => `<div class="item item-head">
        <div><div class="row"><strong>${esc(p.name)}</strong>${prepBadge(p.preparationType)}</div>
        <span class="muted small">${esc(p.unitLabel)} · ${money(p.price)}</span></div>
        <label class="row small">Qty <input class="qty" type="number" min="0" max="100" step="1" value="0" name="p${p.id}" style="width:5rem"></label>
      </div>`).join('')}
      <div class="row" style="margin-top:1rem">
        <label class="field">Payment <select name="paymentMethod"><option value="COD">Cash on delivery</option><option value="ONLINE">Pay online</option></select></label>
        <button class="btn btn-primary" type="submit" style="margin-left:auto;align-self:end">Place order</button>
      </div>
      <div data-error></div>
    </form>`;
  const form = $('#order-form');
  form.onsubmit = async (e) => {
    e.preventDefault();
    const items = state.products.map((p) => ({ productId: p.id, quantity: Number(form[`p${p.id}`].value) })).filter((i) => i.quantity > 0);
    const errBox = form.querySelector('[data-error]');
    if (!items.length) { errBox.innerHTML = '<p class="error">Choose at least one item.</p>'; return; }
    if (items.some((i) => !Number.isInteger(i.quantity) || i.quantity > 100)) { errBox.innerHTML = '<p class="error">Quantities must be whole numbers up to 100.</p>'; return; }
    try {
      const out = await withBusy(form.querySelector('[type=submit]'), () => mutate('checkout', '/orders', { paymentMethod: form.paymentMethod.value, items }));
      toast(`Order ${out.order.orderCode} placed. The shop will confirm shortly.`);
      show('orders');
    } catch (err) {
      errBox.innerHTML = `<p class="error">${esc(err.message)}</p>`;
    }
  };
}

// ---------- shopkeeper dashboard ----------
const TABS = [
  ['decide', 'Needs decision', (i) => i.preparationStatus === 'PENDING_SHOP_CONFIRMATION'],
  ['active', 'In progress', (i) => ['SHOP_ACCEPTED', 'AWAITING_CUSTOMER_APPROVAL', 'CUSTOMER_ACCEPTED', 'PREPARING', 'READY_FOR_PACKING', 'PACKED', 'OUT_FOR_DELIVERY'].includes(i.preparationStatus)],
  ['all', 'All', () => true],
];

function renderDashboard() {
  const main = $('#main');
  const [, , filter] = TABS.find(([id]) => id === state.shopTab);
  const orders = state.orders.filter((o) => o.items.some(filter));
  const counts = Object.fromEntries(TABS.map(([id, , f]) => [id, state.orders.reduce((n, o) => n + o.items.filter(f).length, 0)]));
  main.innerHTML = `<h1>Order dashboard</h1>
    <div class="tabs">${TABS.map(([id, label]) => `<button data-tab="${id}" aria-pressed="${id === state.shopTab}">${esc(label)} (${counts[id]})</button>`).join('')}</div>
    ${orders.length ? orders.map((o) => `
      <article class="card">
        <div class="card-head"><h2>Order ${esc(o.orderCode)}</h2><span class="muted small">${esc(o.customer.name)} · ${time(o.createdAt)}</span></div>
        ${o.items.filter(filter).map((i) => shopItem(o, i)).join('')}
        <div class="small muted" style="margin-top:.5rem">Payable ${money(o.payableTotal)} · ${paymentLine(o)}</div>
      </article>`).join('') : '<p class="empty">Nothing here right now.</p>'}`;

  main.querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => { state.shopTab = b.dataset.tab; renderDashboard(); }; });
  main.querySelectorAll('form.decision').forEach(wireDecisionForm);
  main.querySelectorAll('[data-advance]').forEach((b) => {
    b.onclick = async () => {
      const [orderId, itemId, status] = b.dataset.advance.split(':');
      try {
        await withBusy(b, () => mutate(`status:${itemId}:${status}`, `/shop/orders/${orderId}/items/${itemId}/status`, { status }));
        toast(`${STATUS[status][0]}.`);
        await refresh();
      } catch (err) {
        b.closest('.item').querySelector('[data-error]').innerHTML = `<p class="error">${esc(err.message)}</p>`;
      }
    };
  });
}

function shopItem(o, i) {
  const next = NEXT_STEP[i.preparationStatus];
  return `<section class="item">
    <div class="item-head"><div class="row"><h3 style="margin:0">${esc(i.productName)}</h3>${prepBadge(i.preparationType)}</div>${statusBadge(i.preparationStatus)}</div>
    ${quantities(i)}
    ${i.preparationStatus === 'PENDING_SHOP_CONFIRMATION' ? decisionForm(o, i) : ''}
    ${i.preparationStatus === 'AWAITING_CUSTOMER_APPROVAL' ? `<p class="small muted">Offer sent. Don't start preparing until the customer accepts (expires ${time(i.offerExpiresAt)}).</p>` : ''}
    ${i.preparationStatus === 'CUSTOMER_DECLINED' ? `<p class="small muted">Customer declined${i.declineReason ? `: “${esc(i.declineReason)}”` : ''}. Reserved stock released.</p>` : ''}
    ${next ? `<div class="row" style="margin-top:.5rem"><button class="btn btn-primary" data-advance="${o.id}:${i.id}:${next[0]}">${esc(next[1])}</button></div>` : ''}
    <div data-error></div>
  </section>`;
}

function decisionForm(o, i) {
  const unit = i.unitPrice / 100;
  return `<form class="decision" data-order="${o.id}" data-item="${i.id}" data-requested="${i.requestedQuantity}" data-unit="${i.unitPrice}" novalidate data-busy-scope>
    <fieldset><legend>Your decision</legend><div class="choices">
      <label class="choice"><input type="radio" name="decision" value="FULL" checked> Full acceptance</label>
      <label class="choice"><input type="radio" name="decision" value="PARTIAL"> Partial acceptance</label>
      <label class="choice"><input type="radio" name="decision" value="REJECT"> Reject</label>
    </div></fieldset>
    <div class="grid" data-for="PARTIAL" hidden>
      <label class="field">Accepted quantity<input name="acceptedQuantity" type="number" min="1" max="${i.requestedQuantity - 1}" step="1"><span class="field-error" data-err="acceptedQuantity"></span></label>
      <label class="field">Unavailable quantity<input name="unavailableQuantity" type="number" min="1" step="1"><span class="field-error" data-err="unavailableQuantity"></span></label>
      <label class="field">Revised price (₹, total)<input name="revisedPrice" inputmode="decimal" placeholder="max ${unit.toFixed(2)} per ${esc(i.unitLabel)}"><span class="field-error" data-err="revisedPrice"></span></label>
    </div>
    <div class="grid" data-for="FULL PARTIAL">
      <label class="field">Preparation time (minutes)<input name="estimatedPreparationMinutes" type="number" min="1" max="240" step="1" value="15"><span class="field-error" data-err="estimatedPreparationMinutes"></span></label>
    </div>
    <label class="field" data-for="FULL PARTIAL" style="margin-top:.5rem">Note to customer (optional)<textarea name="note" rows="2" maxlength="500"></textarea></label>
    <label class="field" data-for="REJECT" hidden>Reason (optional, shown to customer)<textarea name="reason" rows="2" maxlength="500"></textarea></label>
    <p class="hint" data-for="PARTIAL" hidden>The customer must accept before you start preparing. Fresh chips are never replaced with ready-made ones.</p>
    <div data-form-error></div>
    <div class="row" style="margin-top:.5rem"><button class="btn btn-primary" type="submit">Submit decision</button></div>
  </form>`;
}

function readDecision(form) {
  const decision = form.decision.value;
  const requested = Number(form.dataset.requested);
  const unit = Number(form.dataset.unit);
  const errors = {};
  const int = (name) => {
    const raw = form[name].value.trim();
    return /^\d+$/.test(raw) ? Number(raw) : NaN;
  };
  const body = { decision };
  if (decision === 'REJECT') {
    if (form.reason.value.trim()) body.reason = form.reason.value.trim();
    return { body, errors };
  }
  const minutes = int('estimatedPreparationMinutes');
  if (!(minutes >= 1 && minutes <= 240)) errors.estimatedPreparationMinutes = 'Enter 1–240 minutes';
  body.estimatedPreparationMinutes = minutes;
  if (form.note.value.trim()) body.note = form.note.value.trim();
  if (decision === 'PARTIAL') {
    const accepted = int('acceptedQuantity');
    const unavailable = int('unavailableQuantity');
    const priceRaw = form.revisedPrice.value.trim();
    const price = /^\d+(\.\d{1,2})?$/.test(priceRaw) ? Math.round(Number(priceRaw) * 100) : NaN;
    if (!(accepted > 0)) errors.acceptedQuantity = 'Must be greater than zero';
    else if (accepted >= requested) errors.acceptedQuantity = `Must be less than ${requested}. Use full acceptance instead.`;
    if (!Number.isInteger(unavailable) || accepted + unavailable !== requested) errors.unavailableQuantity = `Accepted + unavailable must equal ${requested}`;
    if (!(price > 0)) errors.revisedPrice = 'Enter a price, e.g. 480 or 480.50';
    else if (accepted > 0 && price > accepted * unit) errors.revisedPrice = `Cannot exceed ${money(accepted * unit)}`;
    Object.assign(body, { acceptedQuantity: accepted, unavailableQuantity: unavailable, revisedPrice: price });
  }
  return { body, errors };
}

function wireDecisionForm(form) {
  const requested = Number(form.dataset.requested);
  const unit = Number(form.dataset.unit);
  const sync = () => {
    const d = form.decision.value;
    form.querySelectorAll('[data-for]').forEach((el) => { el.hidden = !el.dataset.for.split(' ').includes(d); });
  };
  form.addEventListener('input', (e) => {
    form.dataset.dirty = '1';
    const errEl = form.querySelector(`[data-err="${e.target.name}"]`);
    if (errEl) { errEl.textContent = ''; e.target.removeAttribute('aria-invalid'); }
    if (e.target.name === 'acceptedQuantity') {
      const u = form.querySelector('[data-err="unavailableQuantity"]');
      u.textContent = '';
      form.unavailableQuantity.removeAttribute('aria-invalid');
    }
    if (e.target.name === 'acceptedQuantity') {
      const a = Number(e.target.value);
      if (Number.isInteger(a) && a > 0 && a < requested) {
        form.unavailableQuantity.value = requested - a;
        if (!form.revisedPrice.dataset.touched) form.revisedPrice.value = ((a * unit) / 100).toFixed(2);
      }
    }
    if (e.target.name === 'revisedPrice') form.revisedPrice.dataset.touched = '1';
  });
  form.addEventListener('change', sync);
  sync();
  form.onsubmit = async (e) => {
    e.preventDefault();
    const { body, errors } = readDecision(form);
    form.querySelectorAll('[data-err]').forEach((el) => {
      el.textContent = errors[el.dataset.err] || '';
      form[el.dataset.err].setAttribute('aria-invalid', errors[el.dataset.err] ? 'true' : 'false');
    });
    const errBox = form.querySelector('[data-form-error]');
    errBox.innerHTML = '';
    if (Object.keys(errors).length) return;
    const { order, item } = form.dataset;
    try {
      await withBusy(form.querySelector('[type=submit]'), () => mutate(`decision:${item}`, `/shop/orders/${order}/items/${item}/decision`, body));
      toast(body.decision === 'PARTIAL' ? 'Partial offer sent to the customer.' : body.decision === 'FULL' ? 'Item accepted.' : 'Item rejected. Customer notified.');
      delete form.dataset.dirty;
      await refresh();
    } catch (err) {
      const field = err.details?.field;
      if (field && form.querySelector(`[data-err="${field}"]`)) form.querySelector(`[data-err="${field}"]`).textContent = err.message;
      else errBox.innerHTML = `<p class="error">${esc(err.message)}</p>`;
    }
  };
}

boot();
