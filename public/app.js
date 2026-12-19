'use strict';
/*
 * Malabar Hot Chips: customer storefront and shopkeeper dashboard (vanilla JS, no build step).
 * The homepage and the fresh-chips preparation animation are React islands (public/js/ui.js), loaded
 * on demand. The preparation view is driven only by order-item data from the API.
 */

const state = {
  token: localStorage.getItem('token'),
  user: null,
  view: null,
  orders: [],
  products: [],
  notifications: [],
  shopTab: 'decide',
  cart: loadCart(),
  paymentMethod: 'COD',
  seenNotices: null, // Set of notification ids already shown (null until first load)
  lastSig: '',
  orderStamps: new Map(), // order id -> updatedAt, to flash cards that changed
};
function loadCart() {
  try {
    const c = JSON.parse(localStorage.getItem('cart') || '{}');
    return Object.fromEntries(Object.entries(c).filter(([, q]) => Number.isInteger(q) && q > 0 && q <= 100));
  } catch { return {}; }
}
/** The cart is kept in the browser so it survives signing in from the homepage. */
function saveCart() { localStorage.setItem('cart', JSON.stringify(state.cart)); }
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (paise) => {
  const r = Number(paise) / 100;
  return `₹${Number.isInteger(r) ? r : r.toFixed(2)}`;
};
const time = (iso) => (iso ? new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '');
const newKey = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);
const icon = (name, cls = '') => `<svg class="icon ${cls}" aria-hidden="true"><use href="#i-${name}"/></svg>`;
// ---------- New Year offer ----------
// From 19 Dec 2026 to 3 Jan 2027 (IST): buy 1 kg of chips in one order (any 4 × 250 g chips packs, mixed as
// you like) and the shop adds a free 50 g packet. Display only: prices, totals and payments are not changed.
const NY_OFFER = { from: Date.parse('2026-12-19T00:00:00+05:30'), until: Date.parse('2027-01-04T00:00:00+05:30'), unit: '250 g pack', packs: 4 };
const nyOfferOn = (t = Date.now()) => t >= NY_OFFER.from && t < NY_OFFER.until;
const nyIsChips = (name, unit) => /chips/i.test(name || '') && unit === NY_OFFER.unit;
const NY_GONE = ['REJECTED_BY_SHOP', 'CUSTOMER_DECLINED', 'OFFER_EXPIRED'];
/** True when the order earns the free 50 g packet: placed during the offer, 4+ chips packs still in it. */
function nyOfferOrder(o) {
  if (!nyOfferOn(Date.parse(o.createdAt))) return false;
  const packs = o.items.filter((i) => nyIsChips(i.productName, i.unitLabel) && !NY_GONE.includes(i.preparationStatus))
    .reduce((n, i) => n + (i.acceptedQuantity ?? i.requestedQuantity), 0);
  return packs >= NY_OFFER.packs;
}
const nyNote = (text) => `<p class="note ny-note">🎁<span><strong>New Year offer:</strong> ${text}</span></p>`;
/** The cart's offer hint: how many more chips packs to add, or that the free packet is included. */
function nyCartLine(lines) {
  if (!nyOfferOn()) return '';
  const packs = lines.filter((l) => nyIsChips(l.p.name, l.p.unitLabel)).reduce((n, l) => n + l.q, 0);
  if (!packs) return '';
  const more = NY_OFFER.packs - packs;
  return `<em class="ny-cart">🎁 ${more > 0 ? `Add ${more} more chips pack${more > 1 ? 's' : ''} for a free 50 g packet` : 'New Year offer: free 50 g packet included'}</em>`;
}
const minutesSince = (iso) => Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));

function ago(iso) {
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 45) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return time(iso);
}

const STATUS = {
  PENDING_SHOP_CONFIRMATION: ['Waiting for shop', 'info', 'hourglass'],
  SHOP_ACCEPTED: ['Confirmed', 'ok', 'check-circle'],
  PARTIALLY_ACCEPTED: ['Partially accepted', 'warn', 'split'],
  AWAITING_CUSTOMER_APPROVAL: ['Awaiting customer approval', 'warn', 'split'],
  CUSTOMER_ACCEPTED: ['Customer accepted', 'ok', 'check-circle'],
  PREPARING: ['Preparing', 'info live', 'flame'],
  READY_FOR_PACKING: ['Packing', 'info live', 'package'],
  PACKED: ['Packed', 'info', 'package'],
  OUT_FOR_DELIVERY: ['Out for delivery', 'info live', 'truck'],
  DELIVERED: ['Delivered', 'ok', 'home'],
  CUSTOMER_DECLINED: ['Declined by customer', 'danger', 'x-circle'],
  REJECTED_BY_SHOP: ['Rejected by shop', 'danger', 'x-circle'],
  OFFER_EXPIRED: ['Offer expired', 'danger', 'clock'],
};
const STOPPED = ['CUSTOMER_DECLINED', 'REJECTED_BY_SHOP', 'OFFER_EXPIRED'];
const TERMINAL = [...STOPPED, 'DELIVERED'];
const ACTIVE_KITCHEN = ['SHOP_ACCEPTED', 'CUSTOMER_ACCEPTED', 'PREPARING', 'READY_FOR_PACKING'];
const STEP_LABEL = { SLICING: 'Slicing', FRYING: 'Frying', SEASONING: 'Draining & seasoning' };

/** The shopkeeper's next action for an item. Fresh items go through the kitchen steps first. */
function nextAction(i) {
  const s = i.preparationStatus;
  if (s === 'SHOP_ACCEPTED' || s === 'CUSTOMER_ACCEPTED') return { kind: 'status', value: 'PREPARING', label: 'Start preparing', icon: 'flame' };
  if (s === 'PREPARING' && i.preparationType === 'FRESH') {
    if (!i.preparationStep || i.preparationStep === 'SLICING') return { kind: 'step', value: 'FRYING', label: 'Start frying', icon: 'flame' };
    if (i.preparationStep === 'FRYING') return { kind: 'step', value: 'SEASONING', label: 'Drain & season', icon: 'sparkle' };
    return { kind: 'status', value: 'READY_FOR_PACKING', label: 'Start packing', icon: 'package' };
  }
  if (s === 'PREPARING') return { kind: 'status', value: 'READY_FOR_PACKING', label: 'Mark ready for packing', icon: 'package' };
  if (s === 'READY_FOR_PACKING') return { kind: 'status', value: 'PACKED', label: 'Mark packed', icon: 'check' };
  if (s === 'PACKED') return { kind: 'status', value: 'OUT_FOR_DELIVERY', label: 'Send out for delivery', icon: 'truck' };
  if (s === 'OUT_FOR_DELIVERY') return { kind: 'status', value: 'DELIVERED', label: 'Mark delivered', icon: 'home' };
  return null;
}

const statusBadge = (s) => {
  const [label, cls, ic] = STATUS[s] || [s, '', 'clock'];
  return `<span class="badge ${cls}">${cls.includes('live') ? '' : icon(ic, 'sm')}${esc(label)}</span>`;
};
const prepBadge = (t) => (t === 'FRESH' ? `<span class="badge fresh">${icon('flame', 'sm')}Fresh · made to order</span>` : `<span class="badge">${icon('package', 'sm')}Ready-made</span>`);
const thumb = (url, alt = '') => (url ? `<img class="thumb" src="${esc(url)}" alt="${esc(alt)}" width="76" height="76" loading="lazy">` : `<div class="thumb"></div>`);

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
 * Sends a mutation with an Idempotency-Key. The key is kept for the action until the server answers,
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
    if (err.status !== 0) pendingKeys.delete(actionId);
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

function toast(message, kind = 'ok', onClick) {
  const el = document.createElement('div');
  el.className = `toast ${kind}`;
  el.innerHTML = `${icon(kind === 'err' ? 'alert' : kind === 'info' ? 'bell' : 'check-circle')}<div>${esc(message)}</div>`;
  const close = () => { el.classList.add('out'); setTimeout(() => el.remove(), 250); };
  el.onclick = () => { close(); onClick?.(); };
  $('#toasts').append(el);
  setTimeout(close, 4500);
}

// ---------- session ----------
function signOut() {
  if (state.token) api('/auth/logout', { method: 'POST' }).catch(() => {});
  Object.assign(state, { token: null, user: null, orders: [], notifications: [], seenNotices: null, lastSig: '', cart: {} });
  localStorage.removeItem('token');
  saveCart();
  clearTimeout(schedulePoll.t);
  unmountAllPrep();
  startGuest();
}

async function boot() {
  $('#logout').onclick = signOut;
  $('#bell').onclick = toggleNotifications;
  $('.brand').onclick = (e) => { e.preventDefault(); show(state.user?.role === 'SHOPKEEPER' ? 'dashboard' : 'home'); };
  document.addEventListener('click', (e) => {
    const drawer = $('#notifications');
    if (!drawer.hidden && !drawer.contains(e.target) && !$('#bell').contains(e.target)) closeNotifications();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeNotifications(); });
  setInterval(tickCountdowns, 1000);
  if (!state.token) return startGuest();
  try {
    state.user = (await api('/auth/me')).user;
    startApp();
  } catch {
    startGuest();
  }
}

/** Signed-out visitors browse the homepage; signing in is needed only to check out. */
function startGuest() {
  $('#session').hidden = true;
  const nav = $('#nav');
  nav.hidden = false;
  nav.innerHTML = `<button type="button" data-view="home">${icon('home')}<span>Home</span></button>
    <button type="button" data-view="login">${icon('user')}<span>Sign in</span></button>`;
  $$('button', nav).forEach((b) => { b.onclick = () => show(b.dataset.view); });
  show('home');
}

function renderLogin(error) {
  $('#session').hidden = true;
  $('#notifications').hidden = true;
  document.body.classList.remove('has-cart');
  $('#main').innerHTML = `
    <section class="login">
      <img class="logo" src="/img/logo.svg" alt="">
      <h1>Malabar Hot Chips</h1>
      <p class="muted">${state.loginReason ? esc(state.loginReason) : 'Sign in to order and track your snacks.'}</p>
      <div class="card">
        <form id="login-form" data-busy-scope>
          <label class="field">Email <input name="email" type="email" required autocomplete="username"></label>
          <label class="field" style="margin-top:.6rem">Password <input name="password" type="password" required autocomplete="current-password"></label>
          ${error ? `<p class="form-error">${icon('alert')}${esc(error)}</p>` : ''}
          <button class="btn btn-primary btn-lg" type="submit" style="width:100%;margin-top:1rem">Sign in</button>
        </form>
        <p class="hint" style="margin:1.1rem 0 0">Demo accounts: pick one, then enter the demo password.</p>
        <div class="demo-accounts">
          <button type="button" data-demo="customer@example.com"><span class="avatar">C</span><span>Customer<small>customer@example.com</small></span></button>
          <button type="button" data-demo="shop@example.com"><span class="avatar shop">S</span><span>Shopkeeper<small>shop@example.com</small></span></button>
        </div>
      </div>
      <button type="button" class="btn btn-ghost" data-back style="margin-top:1rem">${icon('home')} Back to the homepage</button>
    </section>`;
  $('[data-back]').onclick = () => show('home');
  const form = $('#login-form');
  $$('[data-demo]').forEach((b) => {
    b.onclick = () => { form.email.value = b.dataset.demo; form.password.focus(); };
  });
  form.onsubmit = async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button[type=submit]');
    try {
      const out = await withBusy(btn, () => api('/auth/login', { method: 'POST', body: { email: form.email.value.trim(), password: form.password.value } }));
      state.token = out.token;
      state.user = out.user;
      localStorage.setItem('token', out.token);
      startApp();
    } catch (err) {
      const email = form.email.value;
      renderLogin(err.message);
      $('#login-form').email.value = email;
    }
  };
}

function startApp() {
  const shop = state.user.role === 'SHOPKEEPER';
  $('#session').hidden = false;
  const initials = state.user.name.replace(/[^\p{L}\s]/gu, '').split(/\s+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  $('#who').innerHTML = `<span class="avatar ${shop ? 'shop' : ''}">${esc(initials)}</span><span class="name">${esc(state.user.name)}</span>`;
  const views = shop
    ? [['dashboard', 'Dashboard', 'dashboard']]
    : [['home', 'Home', 'home'], ['shop', 'Order chips', 'store'], ['orders', 'My orders', 'receipt']];
  const nav = $('#nav');
  nav.hidden = false;
  nav.innerHTML = views.map(([id, label, ic]) => `<button type="button" data-view="${id}">${icon(ic)}<span>${esc(label)}</span><span class="pill" data-pill="${id}" hidden></span></button>`).join('');
  $$('button', nav).forEach((b) => { b.onclick = () => show(b.dataset.view); });
  const next = state.afterLogin;
  state.afterLogin = null;
  state.loginReason = null;
  show(shop ? 'dashboard' : next || 'home');
}

function show(view, { focusOrder } = {}) {
  if (!state.user && !['home', 'login'].includes(view)) {
    state.afterLogin = view;
    view = 'login';
  }
  if (state.view === 'home' && view !== 'home') unmountHome();
  document.body.classList.toggle('home-view', view === 'home');
  closeNotifications();
  window.scrollTo(0, 0);
  state.view = view;
  state.lastSig = '';
  state.focusOrder = focusOrder;
  $$('#nav button').forEach((b) => b.setAttribute('aria-current', b.dataset.view === view ? 'page' : 'false'));
  $('#main').classList.remove('settled');
  $('#main').innerHTML = '<div class="skeleton" aria-label="Loading"><div></div><div></div></div>';
  document.body.classList.toggle('has-cart', false);
  if (view === 'login') return renderLogin();
  if (view === 'home') return refreshHome();
  refresh();
}

/** Poll faster while something is cooking so the animation follows the kitchen closely. */
function schedulePoll() {
  clearTimeout(schedulePoll.t);
  const busy = state.orders.some((o) => o.items.some((i) => [...ACTIVE_KITCHEN, 'AWAITING_CUSTOMER_APPROVAL', 'PENDING_SHOP_CONFIRMATION'].includes(i.preparationStatus)));
  const delay = document.hidden ? 30_000 : state.view === 'home' ? 60_000 : busy ? 4_000 : 12_000;
  schedulePoll.t = setTimeout(() => refresh({ quiet: true }), delay);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && state.user && state.view !== 'home') refresh({ quiet: true }); });

/** Reloads data. Background refreshes never wipe a form someone is filling in, and skip unchanged data. */
async function refresh({ quiet = false } = {}) {
  if (state.view === 'home') return refreshHome({ quiet });
  if (!state.user || state.view === 'login') return;
  try {
    const needProducts = state.view === 'shop' && (!quiet || !state.products.length);
    const [orders, notes] = await Promise.all([
      api('/orders'),
      api('/notifications'),
      needProducts ? api('/products').then((r) => { state.products = r.products; }) : null,
    ]);
    state.orders = orders.orders;
    state.notifications = notes.notifications;
    announceNew();
    renderBell();
    updatePills();
    const busyForm = document.querySelector('form.decision[data-dirty], [aria-busy="true"], #decline-form');
    const sig = JSON.stringify([state.view, state.shopTab, state.orders, state.view === 'shop' ? state.products : null]);
    if (quiet && (busyForm || sig === state.lastSig || state.view === 'shop')) return;
    state.lastSig = sig;
    render();
  } catch (err) {
    if (!quiet) $('#main').innerHTML = `<p class="error">${icon('alert')}${esc(err.message)}</p>`;
  } finally {
    schedulePoll();
  }
}

function render() {
  if (state.view === 'dashboard') renderDashboard();
  else if (state.view === 'shop') renderShop();
  else renderCustomerOrders();
  // Highlight cards whose order changed since the last render.
  const main = $('#main');
  const settled = main.classList.contains('settled');
  for (const o of state.orders) {
    const prev = state.orderStamps.get(o.id);
    if (settled && prev && prev !== o.updatedAt) $(`#order-${o.id}`)?.classList.add('flash');
    state.orderStamps.set(o.id, o.updatedAt);
  }
  if (state.focusOrder) {
    const card = $(`#order-${state.focusOrder}`);
    if (card) { card.scrollIntoView({ behavior: 'smooth', block: 'start' }); card.classList.add('flash'); }
    state.focusOrder = null;
  }
  requestAnimationFrame(() => main.classList.add('settled'));
}

function updatePills() {
  const pill = (id, n) => { const el = $(`[data-pill="${id}"]`); if (el) { el.hidden = !n; el.textContent = n; } };
  if (state.user.role === 'SHOPKEEPER') {
    pill('dashboard', countItems((i) => i.preparationStatus === 'PENDING_SHOP_CONFIRMATION'));
  } else {
    pill('orders', countItems((i) => i.preparationStatus === 'AWAITING_CUSTOMER_APPROVAL'));
  }
}
const countItems = (f) => state.orders.reduce((n, o) => n + o.items.filter(f).length, 0);

// ---------- notifications ----------
const NOTICE_STYLE = {
  ORDER_PLACED: ['receipt', 'brand'], ITEM_CONFIRMED: ['check-circle', 'ok'], PARTIAL_OFFER: ['split', 'warn'],
  ITEM_REJECTED: ['x-circle', 'danger'], OFFER_ACCEPTED: ['check-circle', 'ok'], OFFER_DECLINED: ['x-circle', 'warn'],
  OFFER_EXPIRED: ['clock', 'warn'], PREPARATION_STARTED: ['flame', 'brand'], ITEM_READY: ['package', 'info'],
  OUT_FOR_DELIVERY: ['truck', 'info'], DELIVERED: ['home', 'ok'],
};

function announceNew() {
  const ids = state.notifications.map((n) => n.id);
  if (!state.seenNotices) { state.seenNotices = new Set(ids); return; }
  const fresh = state.notifications.filter((n) => !state.seenNotices.has(n.id) && !n.readAt);
  ids.forEach((id) => state.seenNotices.add(id));
  if (!fresh.length) return;
  fresh.slice(0, 3).reverse().forEach((n) => toast(n.title, 'info', () => openNotice(n)));
  const bell = $('#bell');
  bell.classList.remove('ring');
  void bell.offsetWidth;
  bell.classList.add('ring');
}

function renderBell() {
  const unread = state.notifications.filter((n) => !n.readAt).length;
  const c = $('#bell-count');
  c.hidden = unread === 0;
  c.textContent = unread > 99 ? '99+' : unread;
  $('#bell').setAttribute('aria-label', unread ? `Notifications, ${unread} unread` : 'Notifications');
  if (!$('#notifications').hidden) renderNotifications();
}

function renderNotifications() {
  const el = $('#notifications');
  el.innerHTML = `<div class="drawer-head"><strong>Notifications</strong><button class="icon-btn" type="button" data-close aria-label="Close">${icon('x-circle')}</button></div>
    ${state.notifications.length ? state.notifications.map((n) => {
      const [ic, tone] = NOTICE_STYLE[n.type] || ['bell', 'all'];
      return `<button type="button" class="notice ${n.readAt ? '' : 'unread'}" data-notice="${n.id}">
        <span class="ic ${tone === 'danger' ? 'warn' : tone}">${icon(ic)}</span>
        <span><strong>${esc(n.title)}</strong><span class="body">${esc(n.body)}</span><time datetime="${esc(n.createdAt)}">${ago(n.createdAt)}</time></span>
      </button>`;
    }).join('') : `<p class="empty">${icon('bell')}<br>No notifications yet.</p>`}`;
  $('[data-close]', el).onclick = closeNotifications;
  $$('[data-notice]', el).forEach((b) => {
    b.onclick = () => openNotice(state.notifications.find((n) => String(n.id) === b.dataset.notice));
  });
}

function openNotice(n) {
  closeNotifications();
  if (!n?.orderId) return;
  if (state.user.role === 'SHOPKEEPER') {
    state.shopTab = 'all';
    show('dashboard', { focusOrder: n.orderId });
  } else {
    show('orders', { focusOrder: n.orderId });
  }
}

function closeNotifications() {
  $('#notifications').hidden = true;
  $('#bell').setAttribute('aria-expanded', 'false');
}

async function toggleNotifications() {
  const el = $('#notifications');
  if (!el.hidden) return closeNotifications();
  el.hidden = false;
  $('#bell').setAttribute('aria-expanded', 'true');
  renderNotifications();
  const unread = state.notifications.filter((n) => !n.readAt);
  await Promise.all(unread.map((n) => api(`/notifications/${n.id}/read`, { method: 'POST' }).catch(() => {})));
  // Keep the "unread" highlight visible while the drawer is open; the count clears now.
  unread.forEach((n) => { n.readAt = new Date().toISOString(); });
  const c = $('#bell-count');
  c.hidden = true;
}

// ---------- fresh-chips preparation island ----------
const prepHosts = new Map(); // item id -> host element (kept across re-renders so animations keep running)
let prepLoading = null;

/** Loads the React islands bundle (homepage + preparation view) once. */
function loadUI() {
  if (window.MHC) return Promise.resolve(window.MHC);
  if (!prepLoading) {
    prepLoading = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = '/js/ui.js';
      s.onload = () => (window.MHC ? resolve(window.MHC) : reject(new Error('UI bundle missing')));
      s.onerror = () => { prepLoading = null; reject(new Error('Could not load the page. Check your connection.')); };
      document.head.append(s);
    });
  }
  return prepLoading;
}
const loadPrep = () => loadUI().then((ui) => ui.PrepExperience);

/** Fresh items show the live preparation panel, except while an offer is waiting for the customer. */
function wantsPrep(o, i) {
  if (i.preparationType !== 'FRESH' || i.preparationStatus === 'AWAITING_CUSTOMER_APPROVAL') return false;
  if (!TERMINAL.includes(i.preparationStatus)) return true;
  return Date.now() - new Date(o.updatedAt).getTime() < 6 * 3600 * 1000; // recent outcome stays visible
}

const prepSlot = (o, i) => `<div class="pe-slot" data-prep-order="${o.id}" data-prep-item="${i.id}"></div>`;

function mountPrepSlots() {
  const slots = $$('.pe-slot');
  const live = new Set(slots.map((s) => s.dataset.prepItem));
  for (const [id, host] of prepHosts) {
    if (!live.has(id)) {
      window.MHC?.PrepExperience.unmount(host);
      prepHosts.delete(id);
    }
  }
  if (!slots.length) return;
  loadPrep().then((Prep) => {
    for (const slot of $$('.pe-slot')) {
      const id = slot.dataset.prepItem;
      const order = state.orders.find((o) => String(o.id) === slot.dataset.prepOrder);
      const item = order?.items.find((i) => String(i.id) === id);
      if (!item) continue;
      let host = prepHosts.get(id);
      if (!host) {
        host = document.createElement('div');
        host.className = 'pe-host';
        prepHosts.set(id, host);
      }
      slot.replaceWith(host);
      Prep.render(host, { item, orderCode: order.orderCode });
    }
  }).catch(() => {
    $$('.pe-slot').forEach((s) => { s.innerHTML = '<p class="hint">Live preparation view is unavailable. Status above is up to date.</p>'; });
  });
}

function unmountAllPrep() {
  for (const host of prepHosts.values()) window.MHC?.PrepExperience.unmount(host);
  prepHosts.clear();
}

// ---------- shared order pieces ----------
function quantities(i) {
  const changed = i.revisedPrice != null && i.revisedPrice !== i.originalPrice;
  return `<dl class="grid">
    <div class="stat"><dt>Requested</dt><dd>${i.requestedQuantity} × ${esc(i.unitLabel)}</dd></div>
    ${i.acceptedQuantity != null ? `<div class="stat"><dt>Accepted</dt><dd>${i.acceptedQuantity}</dd></div>` : ''}
    ${i.unavailableQuantity ? `<div class="stat"><dt>Unavailable</dt><dd>${i.unavailableQuantity}</dd></div>` : ''}
    <div class="stat"><dt>Price</dt><dd>${changed ? `<span class="strike">${money(i.originalPrice)}</span>${money(i.revisedPrice)}` : money(i.originalPrice)}</dd></div>
    ${i.estimatedPreparationMinutes ? `<div class="stat"><dt>Preparation</dt><dd>${i.estimatedPreparationMinutes} min</dd></div>` : ''}
  </dl>`;
}

function paymentLine(o) {
  const p = o.payment;
  if (!p) return '';
  const st = `<span class="badge">${esc(p.status.replace(/_/g, ' ').toLowerCase())}</span>`;
  if (p.method === 'COD') return `${icon('cash')} Cash on delivery · due <strong>${money(p.codAmountDue)}</strong> ${st}`;
  const parts = [`authorised ${money(p.authorizedAmount)}`];
  if (p.capturedAmount) parts.push(`charged <strong>${money(p.capturedAmount)}</strong>`);
  if (p.refundedAmount) parts.push(`refunded ${money(p.refundedAmount)}`);
  return `${icon('card')} Online · ${parts.join(' · ')} ${st}`;
}

const EVENT_STYLE = (action) => {
  if (/REJECT|DECLIN|EXPIR/.test(action)) return ['x-circle', 'warn'];
  if (/PARTIAL|OFFER/.test(action)) return ['split', 'warn'];
  if (/STEP_|PREPAR/.test(action)) return ['flame', 'brand'];
  if (/DELIVER/.test(action)) return ['truck', 'info'];
  if (/PACK/.test(action)) return ['package', 'info'];
  return ['check', 'ok'];
};

function timeline(o) {
  if (!o.events?.length) return '<p class="hint">No history yet.</p>';
  return `<ul class="timeline">${o.events.map((e) => {
    const item = o.items.find((i) => i.id === e.orderItemId);
    const [ic, tone] = EVENT_STYLE(e.action);
    const label = e.action.startsWith('STEP_') ? `kitchen: ${STEP_LABEL[e.action.slice(5)] || e.action.slice(5)}` : e.action.replace(/_/g, ' ').toLowerCase();
    return `<li><span class="ic ${tone}">${icon(ic)}</span><div><strong>${esc(label)}</strong> · ${esc(item?.productName || '')}
      <div class="hint">${esc((e.actorRole || 'system').toLowerCase())} · ${time(e.createdAt)}</div></div></li>`;
  }).join('')}</ul>`;
}

function historyBlock(o) {
  return `<details data-history="${o.id}"><summary>${icon('history', 'sm')} Order history ${icon('chevron', 'sm chev')}</summary><div data-history-body><p class="hint">Loading…</p></div></details>`;
}

function wireHistory(root) {
  $$('details[data-history]', root).forEach((d) => {
    d.addEventListener('toggle', async () => {
      if (!d.open || d.dataset.loaded) return;
      try {
        const full = (await api(`/orders/${d.dataset.history}`)).order;
        $('[data-history-body]', d).innerHTML = timeline(full);
        d.dataset.loaded = '1';
      } catch (err) {
        $('[data-history-body]', d).innerHTML = `<p class="error">${esc(err.message)}</p>`;
      }
    });
  });
}

const TRACK = [['Placed', 'receipt'], ['Confirmed', 'check'], ['Packing', 'package'], ['On the way', 'truck'], ['Delivered', 'home']];
function tracker(i) {
  const s = i.preparationStatus;
  const idx = { PENDING_SHOP_CONFIRMATION: 0, SHOP_ACCEPTED: 1, CUSTOMER_ACCEPTED: 1, PREPARING: 2, READY_FOR_PACKING: 2, PACKED: 3, OUT_FOR_DELIVERY: 3, DELIVERED: 5 }[s] ?? 0;
  const stopped = STOPPED.includes(s);
  return `<ol class="tracker" aria-label="Progress">${TRACK.map(([label, ic], n) => {
    let cls = n < idx ? 'done' : n === idx ? 'current' : '';
    if (stopped && n === 1) cls = 'stopped';
    if (stopped && n > 1) cls = '';
    const glyph = cls === 'done' ? 'check' : cls === 'stopped' ? 'x-circle' : ic;
    return `<li class="${cls}"><span class="dot">${icon(glyph)}</span><span>${esc(stopped && n === 1 ? STATUS[s][0] : label)}</span></li>`;
  }).join('')}</ol>`;
}

// ---------- homepage (React island) ----------
let homeHost = null;

async function refreshHome({ quiet = false } = {}) {
  if (!quiet) renderHome();
  try {
    const [products, notes] = await Promise.all([
      api('/products'),
      state.user ? api('/notifications') : null,
    ]);
    state.products = products.products;
    state.productsError = false;
    if (notes) {
      state.notifications = notes.notifications;
      announceNew();
      renderBell();
    }
  } catch {
    if (!state.products.length) state.productsError = true;
  } finally {
    if (state.view === 'home') { renderHome(); schedulePoll(); }
  }
}

function renderHome() {
  const main = $('#main');
  if (!homeHost || !main.contains(homeHost)) {
    homeHost = document.createElement('div');
    homeHost.className = 'home-host';
    main.replaceChildren(homeHost);
  }
  const host = homeHost;
  loadUI().then((ui) => {
    if (state.view !== 'home' || host !== homeHost) return;
    ui.Home.render(host, {
      products: state.products.length ? state.products : state.productsError ? [] : null,
      productsError: !!state.productsError,
      cart: state.cart,
      user: state.user ? { name: state.user.name, role: state.user.role } : null,
      onAdd: addToCartFromHome,
      onCheckout: checkoutFromHome,
      onSignIn: () => show('login'),
      onOrders: () => show('orders'),
      onRetry: () => { state.productsError = false; refreshHome(); },
    });
  }).catch((err) => {
    main.innerHTML = `<p class="error">${icon('alert')}${esc(err.message)}</p>`;
  });
}

function unmountHome() {
  if (homeHost) window.MHC?.Home.unmount(homeHost);
  homeHost = null;
}

function addToCartFromHome(product) {
  if (state.user?.role === 'SHOPKEEPER') { toast('Sign in with a customer account to order.', 'err'); return; }
  const id = String(product.id);
  state.cart[id] = Math.min(100, (state.cart[id] || 0) + 1);
  saveCart();
  renderHome();
  toast(`Added ${product.name} (${product.unitLabel}) to your cart. Tap to check out.`, 'ok', checkoutFromHome);
}

function checkoutFromHome() {
  if (!state.user) {
    state.loginReason = Object.keys(state.cart).length ? 'Sign in to check out. Your cart is saved.' : null;
    show('shop'); // redirects to sign-in, then continues to the cart
    return;
  }
  show(state.user.role === 'SHOPKEEPER' ? 'dashboard' : 'shop');
}

// ---------- customer: storefront ----------
function renderShop() {
  const main = $('#main');
  const hero = state.products.find((p) => p.preparationType === 'FRESH') || state.products[0];
  main.innerHTML = `
    <section class="hero">
      <div>
        <h1>Hot chips, fried when you order</h1>
        <p>Raw Kerala bananas sliced and fried in coconut oil only after the shop confirms your order. If they can't make it all, you decide what happens.</p>
        <div class="perks">
          <span class="perk">${icon('flame', 'sm')} Fried to order</span>
          <span class="perk">${icon('leaf', 'sm')} Coconut oil</span>
          <span class="perk">${icon('clock', 'sm')} Ready in about 15 min</span>
        </div>
      </div>
      ${hero?.imageUrl ? `<img src="${esc(hero.imageUrl)}" alt="">` : ''}
    </section>
    <div class="page-head"><div><h2 style="margin:0">Today's menu</h2><p>Fresh items are made in small batches. Ready-made items ship straight away.</p></div></div>
    <div class="products">${state.products.map(productCard).join('')}</div>
    <div id="cart-slot"></div>`;
  $$('.product', main).forEach((card) => {
    const id = card.dataset.product;
    card.querySelector('[data-inc]').onclick = () => setQty(id, (state.cart[id] || 0) + 1);
    card.querySelector('[data-dec]').onclick = () => setQty(id, (state.cart[id] || 0) - 1);
  });
  renderCart();
}

function productCard(p) {
  const qty = state.cart[p.id] || 0;
  const fresh = p.preparationType === 'FRESH';
  const pct = Math.min(100, Math.round((p.availableQuantity / 40) * 100));
  return `<article class="product ${qty ? 'selected' : ''}" data-product="${p.id}">
    <div class="pic">
      ${p.imageUrl ? `<img src="${esc(p.imageUrl)}" alt="${esc(p.name)}" loading="lazy">` : ''}
      ${prepBadge(p.preparationType)}
      ${qty ? `<span class="in-cart">${qty} in cart</span>` : ''}
    </div>
    <div class="body">
      <h3 style="margin:0">${esc(p.name)}</h3>
      <span class="muted small">${esc(p.unitLabel)}${fresh ? ' · about 15 min' : ''}</span>
      <div class="availability">${icon(fresh ? 'flame' : 'package', 'sm')} ${p.availableQuantity > 0 ? `${p.availableQuantity} ${fresh ? 'can be made today' : 'in stock'}` : 'Sold out today'}</div>
      <div class="meter" aria-hidden="true"><span style="width:${pct}%"></span></div>
      <div class="actions">
        <span class="price">${money(p.price)}</span>
        <div class="stepper" role="group" aria-label="Quantity of ${esc(p.name)}">
          <button type="button" data-dec aria-label="Remove one" ${qty ? '' : 'disabled'}>${icon('minus')}</button>
          <output aria-live="polite">${qty}</output>
          <button type="button" data-inc aria-label="Add one" ${qty >= 100 ? 'disabled' : ''}>${icon('plus')}</button>
        </div>
      </div>
    </div>
  </article>`;
}

function setQty(id, qty) {
  const q = Math.max(0, Math.min(100, qty));
  if (q) state.cart[id] = q; else delete state.cart[id];
  saveCart();
  const p = state.products.find((x) => String(x.id) === String(id));
  const card = $(`.product[data-product="${id}"]`);
  const fresh = productCard(p);
  const tmp = document.createElement('div');
  tmp.innerHTML = fresh;
  const next = tmp.firstElementChild;
  next.style.animation = 'none';
  card.replaceWith(next);
  next.querySelector('[data-inc]').onclick = () => setQty(id, (state.cart[id] || 0) + 1);
  next.querySelector('[data-dec]').onclick = () => setQty(id, (state.cart[id] || 0) - 1);
  renderCart();
}

function renderCart() {
  const slot = $('#cart-slot');
  if (!slot) return;
  const lines = Object.entries(state.cart).map(([id, q]) => ({ p: state.products.find((x) => String(x.id) === id), q })).filter((l) => l.p);
  document.body.classList.toggle('has-cart', lines.length > 0);
  if (!lines.length) { slot.innerHTML = ''; return; }
  const total = lines.reduce((s, l) => s + l.p.price * l.q, 0);
  const count = lines.reduce((s, l) => s + l.q, 0);
  const hasFresh = lines.some((l) => l.p.preparationType === 'FRESH');
  const existed = !!$('.cartbar', slot);
  slot.innerHTML = `<div class="cartbar" data-busy-scope ${existed ? 'style="animation:none"' : ''}>
    <div class="thumbs">${lines.slice(0, 4).map((l) => (l.p.imageUrl ? `<img src="${esc(l.p.imageUrl)}" alt="">` : '')).join('')}</div>
    <div class="sum"><strong>${money(total)}</strong><span>${count} item${count > 1 ? 's' : ''}${hasFresh ? ' · fresh items need shop confirmation' : ''}</span>${nyCartLine(lines)}</div>
    <div class="segmented" role="radiogroup" aria-label="Payment method">
      <label><input type="radio" name="pay" value="COD" ${state.paymentMethod === 'COD' ? 'checked' : ''}>${icon('cash', 'sm')} Cash</label>
      <label><input type="radio" name="pay" value="ONLINE" ${state.paymentMethod === 'ONLINE' ? 'checked' : ''}>${icon('card', 'sm')} Online</label>
    </div>
    <button class="btn btn-primary" type="button" data-place>${icon('cart')} Place order</button>
    <div data-error></div>
  </div>`;
  document.body.style.setProperty('--cart-h', `${$('.cartbar', slot).offsetHeight}px`);
  $$('input[name=pay]', slot).forEach((r) => { r.onchange = () => { state.paymentMethod = r.value; }; });
  $('[data-place]', slot).onclick = (e) => placeOrder(e.currentTarget, lines);
}

async function placeOrder(button, lines) {
  const errBox = $('.cartbar [data-error]');
  errBox.innerHTML = '';
  const items = lines.map((l) => ({ productId: l.p.id, quantity: l.q }));
  try {
    const out = await withBusy(button, () => mutate(`checkout:${JSON.stringify(items)}:${state.paymentMethod}`, '/orders', { paymentMethod: state.paymentMethod, items }));
    state.cart = {};
    saveCart();
    toast(`Order ${out.order.orderCode} placed. The shop will confirm shortly.`);
    show('orders', { focusOrder: out.order.id });
  } catch (err) {
    errBox.innerHTML = `<p class="error">${icon('alert')}${esc(err.message)}</p>`;
  }
}

// ---------- customer: orders ----------
function renderCustomerOrders() {
  const main = $('#main');
  if (!state.orders.length) {
    main.innerHTML = `<div class="page-head"><h1>My orders</h1></div>
      <div class="card empty">${icon('receipt')}<p>No orders yet.</p><button class="btn btn-primary" id="go-shop">${icon('store')} Order fresh chips</button></div>`;
    $('#go-shop').onclick = () => show('shop');
    mountPrepSlots();
    return;
  }
  const waiting = countItems((i) => i.preparationStatus === 'AWAITING_CUSTOMER_APPROVAL');
  main.innerHTML = `<div class="page-head"><div><h1>My orders</h1><p>${waiting ? `${icon('alert', 'sm')} ${waiting} offer${waiting > 1 ? 's' : ''} need${waiting > 1 ? '' : 's'} your answer.` : 'Updates appear here live.'}</p></div>
      <button class="btn" type="button" id="go-shop">${icon('plus')} New order</button></div>
    ${state.orders.map((o) => `
    <article class="card" id="order-${o.id}">
      <div class="card-head"><h2>${icon('receipt')} Order ${esc(o.orderCode)}</h2><span class="muted small">${time(o.createdAt)}</span></div>
      ${o.items.map((i) => customerItem(o, i)).join('')}
      ${nyOfferOrder(o) ? nyNote('a free 50 g packet comes with this order.') : ''}
      <div class="card-foot">
        <div><strong>Payable ${money(o.payableTotal)}</strong>${o.payableTotal !== o.originalTotal ? ` <span class="muted small">(ordered ${money(o.originalTotal)})</span>` : ''}
          <div class="small muted">${paymentLine(o)}</div></div>
        ${historyBlock(o)}
      </div>
    </article>`).join('')}`;
  $('#go-shop').onclick = () => show('shop');
  wireHistory(main);
  $$('[data-accept]', main).forEach((b) => { b.onclick = () => respond(b, 'accept'); });
  $$('[data-decline]', main).forEach((b) => { b.onclick = () => showDecline(b); });
  tickCountdowns();
  mountPrepSlots();
}

function customerItem(o, i) {
  const s = i.preparationStatus;
  const offer = s === 'AWAITING_CUSTOMER_APPROVAL';
  const prep = wantsPrep(o, i);
  return `<section class="item">
    ${thumb(i.imageUrl, i.productName)}
    <div>
      <div class="item-head"><div class="row"><h3>${esc(i.productName)}</h3>${prepBadge(i.preparationType)}</div>${statusBadge(s)}</div>
      <div class="muted small">${esc(i.unitLabel)} · ${i.acceptedQuantity ?? i.requestedQuantity} × ${money(i.unitPrice)}</div>
      ${offer ? offerCard(o, i) : ''}
      ${!offer && !prep ? tracker(i) : ''}
      ${prep ? prepSlot(o, i) : ''}
      ${s === 'CUSTOMER_DECLINED' ? '<p class="small muted">You declined this offer. It will not be prepared or charged.</p>' : ''}
      ${s === 'OFFER_EXPIRED' ? '<p class="small muted">The offer expired without a response. It will not be prepared or charged.</p>' : ''}
      ${s === 'REJECTED_BY_SHOP' ? `<p class="small muted">The shop couldn't prepare this item${i.shopNote ? `: “${esc(i.shopNote)}”` : ''}. You won't be charged for it.</p>` : ''}
    </div>
  </section>`;
}

function packs(accepted, total) {
  const max = Math.min(total, 24);
  return `<div class="packs" aria-hidden="true">${Array.from({ length: max }, (_, n) => `<span class="pack ${n < accepted ? 'yes' : 'no'}">${n + 1}</span>`).join('')}${total > max ? `<span class="muted small">+${total - max}</span>` : ''}</div>`;
}

function offerCard(o, i) {
  return `<div class="offer" data-busy-scope>
    <div class="offer-head">
      <h3>${icon('split')} The shop can make part of your order</h3>
      <span class="countdown" data-countdown="${esc(i.offerExpiresAt)}">${icon('clock', 'sm')}<span>--:--</span></span>
    </div>
    ${packs(i.acceptedQuantity, i.requestedQuantity)}
    <div class="legend"><span><i style="background:#f2be3a"></i>${i.acceptedQuantity} can be made fresh</span><span><i style="background:var(--surface-3)"></i>${i.unavailableQuantity} unavailable</span></div>
    <div class="compare">
      <div class="stat"><dt>You asked for</dt><dd>${i.requestedQuantity} × ${esc(i.unitLabel)}</dd></div>
      <div class="stat"><dt>Price</dt><dd><span class="strike">${money(i.originalPrice)}</span><span class="now">${money(i.revisedPrice)}</span></dd></div>
      <div class="stat"><dt>Ready in about</dt><dd>${i.estimatedPreparationMinutes} min after you accept</dd></div>
    </div>
    ${i.shopNote ? `<p class="note">${icon('chef')}<span>“${esc(i.shopNote)}”</span></p>` : ''}
    <p class="small muted">Still fresh chips. Nothing is swapped for ready-made. Preparation starts only after you accept.
      ${o.paymentMethod === 'ONLINE' ? 'You will never be charged more than the approved amount.' : 'Your cash-on-delivery amount will be updated.'}</p>
    <div class="row" data-actions>
      <button class="btn btn-success" type="button" data-accept="${o.id}:${i.id}">${icon('check')} Accept offer · ${money(i.revisedPrice)}</button>
      <button class="btn btn-danger" type="button" data-decline="${o.id}:${i.id}">${icon('x-circle')} Decline offer</button>
    </div>
    <div data-error></div>
  </div>`;
}

function tickCountdowns() {
  $$('[data-countdown]').forEach((el) => {
    const left = Math.max(0, new Date(el.dataset.countdown).getTime() - Date.now());
    const m = Math.floor(left / 60000);
    const s = Math.floor((left % 60000) / 1000);
    el.querySelector('span').textContent = left ? `${m}:${String(s).padStart(2, '0')} left` : 'Expiring…';
    el.classList.toggle('urgent', left < 120000);
  });
}

function showDecline(button) {
  const [orderId, itemId] = button.dataset.decline.split(':');
  const box = button.closest('.offer');
  box.querySelector('[data-actions]').innerHTML = `
    <form id="decline-form" style="width:100%">
      <label class="field">Reason (optional, shared with the shop) <textarea name="reason" maxlength="500" rows="2"></textarea></label>
      <div class="row" style="margin-top:.6rem">
        <button class="btn btn-danger" type="submit">${icon('x-circle')} Confirm decline</button>
        <button class="btn btn-ghost" type="button" data-cancel>Keep offer open</button>
      </div>
    </form>`;
  const form = $('#decline-form', box);
  form.reason.focus();
  form.querySelector('[data-cancel]').onclick = () => { state.lastSig = ''; render(); };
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
      action === 'decline' ? { reason: opts.reason?.trim() || undefined } : {}));
    toast(action === 'accept' ? 'Offer accepted. The shop will start preparing your chips.' : 'Offer declined. The shop has been told.');
    state.lastSig = '';
    await refresh();
  } catch (err) {
    errBox.innerHTML = `<p class="error">${icon('alert')}${esc(err.message)}</p>`;
    if (err.status === 409) setTimeout(() => { state.lastSig = ''; refresh(); }, 1500);
  }
}

// ---------- shopkeeper dashboard ----------
const TABS = [
  ['decide', 'Needs decision', 'alert', 'brand', (i) => i.preparationStatus === 'PENDING_SHOP_CONFIRMATION'],
  ['waiting', 'Awaiting customer', 'hourglass', 'warn', (i) => i.preparationStatus === 'AWAITING_CUSTOMER_APPROVAL'],
  ['kitchen', 'In the kitchen', 'flame', 'info', (i) => ACTIVE_KITCHEN.includes(i.preparationStatus)],
  ['dispatch', 'Packed & on the way', 'truck', 'ok', (i) => ['PACKED', 'OUT_FOR_DELIVERY'].includes(i.preparationStatus)],
  ['all', 'All orders', 'receipt', 'all', () => true],
];

function renderDashboard() {
  const main = $('#main');
  const tab = TABS.find(([id]) => id === state.shopTab) || TABS[0];
  const filter = tab[4];
  const orders = state.orders.filter((o) => o.items.some(filter));
  main.innerHTML = `<div class="page-head"><div><h1>Order dashboard</h1><p>Decide on fresh orders, then move each item through the kitchen.</p></div></div>
    <div class="tiles">${TABS.map(([id, label, ic, tone, f]) => `<button type="button" class="tile" data-tab="${id}" aria-pressed="${id === tab[0]}">
      <span class="ic ${tone}">${icon(ic)}</span><span><strong>${countItems(f)}</strong><span>${esc(label)}</span></span></button>`).join('')}</div>
    ${orders.length ? orders.map((o) => `
      <article class="card" id="order-${o.id}">
        <div class="card-head"><h2>${icon('receipt')} Order ${esc(o.orderCode)}</h2><span class="muted small">${icon('user', 'sm')} ${esc(o.customer.name)} · ${time(o.createdAt)}</span></div>
        ${o.items.filter(filter).map((i) => shopItem(o, i)).join('')}
        ${nyOfferOrder(o) ? nyNote('pack a free 50 g packet with this order.') : ''}
        <div class="card-foot"><div class="small muted">Payable <strong>${money(o.payableTotal)}</strong> · ${paymentLine(o)}</div>${historyBlock(o)}</div>
      </article>`).join('') : `<div class="card empty">${icon(tab[2])}<p>Nothing here right now.</p></div>`}`;

  $$('[data-tab]', main).forEach((b) => { b.onclick = () => { state.shopTab = b.dataset.tab; state.lastSig = ''; renderDashboard(); main.classList.add('settled'); }; });
  $$('form.decision', main).forEach(wireDecisionForm);
  wireHistory(main);
  $$('[data-advance]', main).forEach((b) => { b.onclick = () => advance(b); });
  mountPrepSlots();
}

async function advance(b) {
  const [orderId, itemId, kind, value] = b.dataset.advance.split(':');
  const path = `/shop/orders/${orderId}/items/${itemId}/${kind}`;
  const body = kind === 'step' ? { step: value } : { status: value };
  const errBox = b.closest('.item').querySelector('[data-error]');
  errBox.innerHTML = '';
  try {
    await withBusy(b, () => mutate(`${kind}:${itemId}:${value}`, path, body));
    toast(kind === 'step' ? `Kitchen: ${STEP_LABEL[value]}.` : `${STATUS[value][0]}.`);
    state.lastSig = '';
    await refresh();
  } catch (err) {
    errBox.innerHTML = `<p class="error">${icon('alert')}${esc(err.message)}</p>`;
    if (err.status === 409) setTimeout(() => { state.lastSig = ''; refresh(); }, 1500);
  }
}

function kitchenLine(i) {
  if (i.preparationStatus !== 'PREPARING' || !i.preparationStartedAt) return '';
  const mins = minutesSince(i.preparationStartedAt);
  const late = i.estimatedPreparationMinutes && mins > i.estimatedPreparationMinutes;
  return `<p class="small ${late ? '' : 'muted'}" style="${late ? 'color:var(--danger)' : ''}">${icon('chef', 'sm')} Kitchen: <strong>${esc(STEP_LABEL[i.preparationStep] || 'Preparing')}</strong> · started ${mins} min ago${i.estimatedPreparationMinutes ? ` of ${i.estimatedPreparationMinutes}` : ''}${late ? ' (running late)' : ''}. The customer sees each step live.</p>`;
}

function shopItem(o, i) {
  const next = nextAction(i);
  const s = i.preparationStatus;
  return `<section class="item">
    ${thumb(i.imageUrl, i.productName)}
    <div>
      <div class="item-head"><div class="row"><h3>${esc(i.productName)}</h3>${prepBadge(i.preparationType)}</div>${statusBadge(s)}</div>
      ${quantities(i)}
      ${s === 'PENDING_SHOP_CONFIRMATION' ? decisionForm(o, i) : ''}
      ${s === 'AWAITING_CUSTOMER_APPROVAL' ? `<p class="note">${icon('hourglass')}<span>Offer sent. <strong>Don't start preparing</strong> until the customer accepts. Expires in <span class="countdown" data-countdown="${esc(i.offerExpiresAt)}"><span>--:--</span></span></span></p>` : ''}
      ${s === 'CUSTOMER_DECLINED' ? `<p class="small muted">Customer declined${i.declineReason ? `: “${esc(i.declineReason)}”` : ''}. Reserved stock released.</p>` : ''}
      ${s === 'OFFER_EXPIRED' ? '<p class="small muted">The customer did not answer in time. Reserved stock released.</p>' : ''}
      ${kitchenLine(i)}
      ${next ? `<div class="next-step" data-busy-scope><button class="btn btn-primary" type="button" data-advance="${o.id}:${i.id}:${next.kind}:${next.value}">${icon(next.icon)} ${esc(next.label)}</button>
        ${s === 'SHOP_ACCEPTED' || s === 'CUSTOMER_ACCEPTED' ? '<span class="hint">The customer’s live preparation view starts when you press this.</span>' : ''}</div>` : ''}
      <div data-error></div>
    </div>
  </section>`;
}

function decisionForm(o, i) {
  const n = i.requestedQuantity;
  const tokens = Math.min(n, 30);
  return `<form class="decision" data-order="${o.id}" data-item="${i.id}" data-requested="${n}" data-unit="${i.unitPrice}" novalidate data-busy-scope>
    <fieldset><legend>Your decision</legend><div class="choices">
      <label class="choice full"><input type="radio" name="decision" value="FULL" checked>${icon('check-circle')}<span><b>Make all ${n}</b><small>Full acceptance</small></span></label>
      <label class="choice partial"><input type="radio" name="decision" value="PARTIAL" ${n < 2 ? 'disabled' : ''}>${icon('split')}<span><b>Make some</b><small>${n < 2 ? 'Needs 2 or more' : 'Customer must approve'}</small></span></label>
      <label class="choice reject"><input type="radio" name="decision" value="REJECT">${icon('x-circle')}<span><b>Can't make it</b><small>Reject</small></span></label>
    </div></fieldset>
    <div data-for="PARTIAL" hidden>
      <p class="small muted" style="margin:0 0 .4rem">Tap how many you can make:</p>
      <div class="token-row" role="group" aria-label="Accepted quantity">${Array.from({ length: tokens }, (_, k) => `<button type="button" class="token off" data-token="${k + 1}" ${k + 1 >= n ? 'disabled' : ''} aria-label="${k + 1}">${k + 1}</button>`).join('')}
        <span class="split-label" data-split></span></div>
      <div class="form-grid" style="margin-top:.8rem">
        <label class="field">Accepted quantity<input name="acceptedQuantity" type="number" min="1" max="${n - 1}" step="1"><span class="field-error" data-err="acceptedQuantity"></span></label>
        <label class="field">Unavailable quantity<input name="unavailableQuantity" type="number" min="1" step="1"><span class="field-error" data-err="unavailableQuantity"></span></label>
        <label class="field">Revised price (total)<span class="money-input"><span>₹</span><input name="revisedPrice" inputmode="decimal"></span><span class="field-error" data-err="revisedPrice"></span></label>
      </div>
    </div>
    <div data-for="FULL PARTIAL">
      <div class="form-grid">
        <label class="field">Preparation time (minutes)<input name="estimatedPreparationMinutes" type="number" min="1" max="240" step="1" value="15">
          <span class="chips">${[10, 15, 20, 30, 45].map((m) => `<button type="button" class="chip" data-minutes="${m}" aria-pressed="${m === 15}">${m} min</button>`).join('')}</span>
          <span class="field-error" data-err="estimatedPreparationMinutes"></span></label>
        <label class="field">Note to customer (optional)<textarea name="note" rows="2" maxlength="500" placeholder="e.g. Only 3 packs of fresh banana left today"></textarea></label>
      </div>
    </div>
    <label class="field" data-for="REJECT" hidden>Reason (optional, shown to customer)<textarea name="reason" rows="2" maxlength="500"></textarea></label>
    <div class="preview" data-preview></div>
    <div data-form-error></div>
    <div class="row"><button class="btn btn-primary" type="submit">${icon('check')} <span data-submit-label>Accept order</span></button></div>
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
    if (!(price > 0)) errors.revisedPrice = 'Enter a price, e.g. 150 or 150.50';
    else if (accepted > 0 && price > accepted * unit) errors.revisedPrice = `Cannot exceed ${money(accepted * unit)}`;
    Object.assign(body, { acceptedQuantity: accepted, unavailableQuantity: unavailable, revisedPrice: price });
  }
  return { body, errors };
}

function wireDecisionForm(form) {
  const requested = Number(form.dataset.requested);
  const unit = Number(form.dataset.unit);

  const setAccepted = (a) => {
    form.acceptedQuantity.value = a;
    form.unavailableQuantity.value = requested - a;
    if (!form.revisedPrice.dataset.touched) form.revisedPrice.value = ((a * unit) / 100).toFixed(2).replace(/\.00$/, '');
    clearErr('acceptedQuantity'); clearErr('unavailableQuantity'); clearErr('revisedPrice');
  };
  const clearErr = (name) => {
    const errEl = form.querySelector(`[data-err="${name}"]`);
    if (errEl) errEl.textContent = '';
    const field = form.elements[name];
    if (field instanceof Element) field.removeAttribute('aria-invalid');
  };

  const sync = () => {
    const d = form.decision.value;
    form.querySelectorAll('[data-for]').forEach((el) => { el.hidden = !el.dataset.for.split(' ').includes(d); });
    const a = Number(form.acceptedQuantity.value);
    $$('[data-token]', form).forEach((t) => {
      const on = Number(t.dataset.token) <= a;
      t.className = `token ${on ? 'on' : 'off'}`;
      t.setAttribute('aria-pressed', String(Number(t.dataset.token) === a));
    });
    $('[data-split]', form).innerHTML = a > 0 && a < requested ? `<b>${a}</b> made · <b>${requested - a}</b> unavailable` : '';
    const mins = form.estimatedPreparationMinutes.value;
    $$('[data-minutes]', form).forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.minutes === mins)));
    const preview = $('[data-preview]', form);
    const label = $('[data-submit-label]', form);
    if (d === 'FULL') {
      label.textContent = 'Accept order';
      preview.innerHTML = `${icon('check-circle')}<span>The customer is told all <b>${requested}</b> will be ready in about <b>${esc(mins || '?')} min</b>. You can start preparing straight away.</span>`;
    } else if (d === 'PARTIAL') {
      label.textContent = 'Send offer to customer';
      const price = Number(form.revisedPrice.value);
      preview.innerHTML = a > 0 && a < requested
        ? `${icon('split')}<span>Customer sees: “The shop can make <b>${a} of ${requested}</b> for <b>${price > 0 ? money(Math.round(price * 100)) : '?'}</b>, ready about <b>${esc(mins || '?')} min</b> after you accept.” Nothing is prepared until they accept.</span>`
        : `${icon('split')}<span>Choose how many you can make. The customer must accept before you start.</span>`;
    } else {
      label.textContent = 'Reject item';
      preview.innerHTML = `${icon('alert')}<span>The customer is told this item can't be made and won't be charged for it.</span>`;
    }
  };

  form.addEventListener('click', (e) => {
    const token = e.target.closest('[data-token]');
    if (token) { form.dataset.dirty = '1'; setAccepted(Number(token.dataset.token)); sync(); }
    const chip = e.target.closest('[data-minutes]');
    if (chip) { form.dataset.dirty = '1'; form.estimatedPreparationMinutes.value = chip.dataset.minutes; clearErr('estimatedPreparationMinutes'); sync(); }
  });
  form.addEventListener('input', (e) => {
    form.dataset.dirty = '1';
    clearErr(e.target.name);
    if (e.target.name === 'acceptedQuantity') {
      clearErr('unavailableQuantity');
      const a = Number(e.target.value);
      if (Number.isInteger(a) && a > 0 && a < requested) {
        form.unavailableQuantity.value = requested - a;
        if (!form.revisedPrice.dataset.touched) form.revisedPrice.value = ((a * unit) / 100).toFixed(2).replace(/\.00$/, '');
      }
    }
    if (e.target.name === 'revisedPrice') form.revisedPrice.dataset.touched = '1';
    sync();
  });
  form.addEventListener('change', () => { form.dataset.dirty = '1'; sync(); });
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
      toast(body.decision === 'PARTIAL' ? 'Partial offer sent to the customer.' : body.decision === 'FULL' ? 'Item accepted. Start preparing when ready.' : 'Item rejected. Customer notified.');
      delete form.dataset.dirty;
      state.lastSig = '';
      await refresh();
    } catch (err) {
      const field = err.details?.field;
      if (field && form.querySelector(`[data-err="${field}"]`)) form.querySelector(`[data-err="${field}"]`).textContent = err.message;
      else errBox.innerHTML = `<p class="form-error">${icon('alert')}${esc(err.message)}</p>`;
    }
  };
}

boot();
