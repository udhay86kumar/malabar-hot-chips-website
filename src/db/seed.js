'use strict';
const { hashPassword } = require('../middleware/auth');

const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'chips123';

/** Inserts the demo shop, users and catalogue if the database is empty. Returns ids, or null if already seeded. */
async function seed(db, { password = DEMO_PASSWORD } = {}) {
  return db.tx(async (t) => {
    await t.query('SELECT pg_advisory_xact_lock(727275)');
    if (await t.one('SELECT id FROM shops LIMIT 1')) return null;
    const id = async (sql, params) => (await t.one(`${sql} RETURNING id`, params)).id;
    const shopId = await id('INSERT INTO shops (name) VALUES ($1)', ['Malabar Hot Chips']);
    const otherShopId = await id('INSERT INTO shops (name) VALUES ($1)', ['Kozhikode Snacks']);
    const pw = hashPassword(password);
    const user = (name, email, role, shop) => id('INSERT INTO users (name, email, password_hash, role, shop_id) VALUES ($1, $2, $3, $4, $5)', [name, email, pw, role, shop]);
    const ids = {
      shopId,
      otherShopId,
      customerId: await user('Anu Customer', 'customer@example.com', 'CUSTOMER', null),
      otherCustomerId: await user('Ravi Customer', 'customer2@example.com', 'CUSTOMER', null),
      shopkeeperId: await user('Shafeeq (Malabar Hot Chips)', 'shop@example.com', 'SHOPKEEPER', shopId),
      otherShopkeeperId: await user('Other Shopkeeper', 'othershop@example.com', 'SHOPKEEPER', otherShopId),
    };
    const product = (shop, sku, name, unit, price, type, qty, image) => id(`INSERT INTO products (shop_id, sku, name, unit_label, price_paise, preparation_type, available_quantity, image_url)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`, [shop, sku, name, unit, price, type, qty, image]);
    const img = (f) => `/img/products/${f}.svg`;
    ids.freshBananaId = await product(shopId, 'FRESH-BANANA-250', 'Fresh Banana Chips', '250 g pack', 12500, 'FRESH', 20, img('fresh-banana-chips'));
    ids.freshJackfruitId = await product(shopId, 'FRESH-JACK-250', 'Fresh Jackfruit Chips', '250 g pack', 12500, 'FRESH', 10, img('fresh-jackfruit-chips'));
    ids.readyBananaId = await product(shopId, 'RM-BANANA-200', 'Banana Chips (ready-made)', '250 g pack', 12500, 'READY_MADE', 50, img('ready-banana-chips'));
    for (const [sku, name, pic] of [['RM-POTATO-250', 'Potato Chips', 'potato'], ['RM-TAPIOCA-250', 'Tapioca Chips', 'tapioca'],
      ['RM-PEPPER-250', 'Kerala Pepper Banana Chips', 'pepper'], ['RM-CHILLI-250', 'Chilli Masala Banana Chips', 'chilli'],
      ['RM-SHARKARA-250', 'Sharkara Varatti (Jaggery Banana Chips)', 'jaggery'], ['RM-ONION-250', 'Onion Chips', 'onion'],
      ['RM-BITTERGOURD-250', 'Bitter Gourd Chips', 'bittergourd']]) {
      await product(shopId, sku, name, '250 g pack', 12500, 'READY_MADE', 50, `/img/home/${pic}-chips.webp`);
    }
    ids.otherShopProductId = await product(otherShopId, 'KS-MIXTURE', 'Kerala Mixture', '250 g pack', 8000, 'READY_MADE', 30, img('kerala-mixture'));
    return ids;
  });
}

module.exports = { seed, DEMO_PASSWORD };
