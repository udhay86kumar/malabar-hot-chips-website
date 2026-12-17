'use strict';
const path = require('path');
const { openDatabase, migrate } = require('./db');
const { seed, DEMO_PASSWORD } = require('./db/seed');
const { createApp } = require('./app');

const db = openDatabase(process.env.DB_FILE || path.join(__dirname, '..', 'data', 'app.sqlite'));
migrate(db);
const seeded = seed(db);
const consoleChannel = { send: (n) => console.log(`[notify user ${n.userId}] ${n.title}`) };
const app = createApp({ db, channels: [consoleChannel] });

if (seeded) {
  // Demo order BC1024: 6 packs of fresh banana chips plus a ready-made pack (mixed cart).
  const { orders, tx } = app.locals.services;
  const customer = db.prepare('SELECT * FROM users WHERE id = ?').get(seeded.customerId);
  tx(() => orders.createOrder(customer, {
    paymentMethod: 'ONLINE',
    items: [{ productId: seeded.freshBananaId, quantity: 6 }, { productId: seeded.readyBananaId, quantity: 1 }],
  }));
  console.log(`Seeded demo data. Logins (password "${DEMO_PASSWORD}"): customer@example.com, shop@example.com`);
}

// Expire unanswered partial offers in the background.
setInterval(() => {
  try {
    app.locals.services.sweep();
  } catch (err) {
    console.error('offer expiry sweep failed', err);
  }
}, 30_000).unref();

const port = Number(process.env.PORT || 3000);
app.listen(port, () => console.log(`Malabar Hot Chips running on http://localhost:${port}`));
