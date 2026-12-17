'use strict';
/**
 * Deploy-time database setup: applies migrations and, when SEED_DEMO_DATA=true, seeds the demo shop,
 * accounts and order BC1024. Netlify runs this as part of the build (see netlify.toml).
 */
const { openDatabase, migrate } = require('./index');
const { seed } = require('./seed');
const { MockPaymentGateway } = require('../payments/mockGateway');
const { createApp } = require('../app');

async function setup({ db, seedDemo = process.env.SEED_DEMO_DATA === 'true', log = console.log } = {}) {
  const ran = await migrate(db);
  log(ran.length ? `Applied migrations: ${ran.join(', ')}` : 'Database schema is up to date.');
  if (!seedDemo) return;
  const ids = await seed(db);
  if (!ids) return log('Demo data already present.');
  // Demo order BC1024: 6 packs of fresh banana chips plus a ready-made pack (mixed cart).
  const app = createApp({ db, gateway: new MockPaymentGateway({ persist: true }), serveStatic: false });
  const { orders } = app.locals.services;
  const customer = await db.one('SELECT * FROM users WHERE id = $1', [ids.customerId]);
  await db.tx((t) => orders.createOrder(t, customer, {
    paymentMethod: 'ONLINE',
    items: [{ productId: ids.freshBananaId, quantity: 6 }, { productId: ids.readyBananaId, quantity: 1 }],
  }));
  log('Seeded demo shop, accounts (customer@example.com, shop@example.com) and order BC1024.');
}

module.exports = { setup };

if (require.main === module) {
  (async () => {
    if (!process.env.DATABASE_URL && !process.env.NETLIFY_DATABASE_URL) {
      throw new Error('Set DATABASE_URL (Neon connection string) or NETLIFY_DATABASE_URL before running db:setup.');
    }
    const db = await openDatabase();
    try {
      await setup({ db });
    } finally {
      await db.close();
    }
  })().catch((err) => {
    console.error(err.message || err);
    process.exit(1);
  });
}
