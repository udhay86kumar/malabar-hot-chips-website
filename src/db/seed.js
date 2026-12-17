'use strict';
const { hashPassword } = require('../middleware/auth');

const DEMO_PASSWORD = 'chips123';

/** Inserts the demo shop, users and catalogue if the database is empty. Returns ids for tests. */
function seed(db) {
  const existing = db.prepare('SELECT id FROM shops LIMIT 1').get();
  if (existing) return null;
  return db.transaction(() => {
    const shopId = Number(db.prepare('INSERT INTO shops (name) VALUES (?)').run('Malabar Hot Chips').lastInsertRowid);
    const otherShopId = Number(db.prepare('INSERT INTO shops (name) VALUES (?)').run('Kozhikode Snacks').lastInsertRowid);
    const user = db.prepare('INSERT INTO users (name, email, password_hash, role, shop_id) VALUES (?, ?, ?, ?, ?)');
    const pw = hashPassword(DEMO_PASSWORD);
    const ids = {
      shopId,
      otherShopId,
      customerId: Number(user.run('Anu Customer', 'customer@example.com', pw, 'CUSTOMER', null).lastInsertRowid),
      otherCustomerId: Number(user.run('Ravi Customer', 'customer2@example.com', pw, 'CUSTOMER', null).lastInsertRowid),
      shopkeeperId: Number(user.run('Shafeeq (Malabar Hot Chips)', 'shop@example.com', pw, 'SHOPKEEPER', shopId).lastInsertRowid),
      otherShopkeeperId: Number(user.run('Other Shopkeeper', 'othershop@example.com', pw, 'SHOPKEEPER', otherShopId).lastInsertRowid),
    };
    const product = db.prepare(`INSERT INTO products (shop_id, sku, name, unit_label, price_paise, preparation_type, available_quantity)
      VALUES (?, ?, ?, ?, ?, ?, ?)`);
    ids.freshBananaId = Number(product.run(shopId, 'FRESH-BANANA-250', 'Fresh Banana Chips', '250 g pack', 12000, 'FRESH', 20).lastInsertRowid);
    ids.freshJackfruitId = Number(product.run(shopId, 'FRESH-JACK-250', 'Fresh Jackfruit Chips', '250 g pack', 18000, 'FRESH', 10).lastInsertRowid);
    ids.readyBananaId = Number(product.run(shopId, 'RM-BANANA-200', 'Banana Chips (ready-made)', '200 g pack', 9000, 'READY_MADE', 50).lastInsertRowid);
    ids.otherShopProductId = Number(product.run(otherShopId, 'KS-MIXTURE', 'Kerala Mixture', '250 g pack', 8000, 'READY_MADE', 30).lastInsertRowid);
    return ids;
  })();
}

module.exports = { seed, DEMO_PASSWORD };
