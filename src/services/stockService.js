'use strict';
const { conflict } = require('../domain/errors');

/**
 * Stock for an order item moves RESERVED -> DEDUCTED (preparation started) or RESERVED -> RELEASED.
 * The UNIQUE(order_item_id) constraint plus status-guarded UPDATEs make every step happen at most once,
 * even if a request is retried. Must be called inside a transaction.
 */
function createStockService(db, clock) {
  const now = () => clock.now().toISOString();
  const findRes = db.prepare('SELECT * FROM stock_reservations WHERE order_item_id = ?');

  return {
    reserve(item, quantity) {
      if (findRes.get(item.id)) throw conflict('STOCK_ALREADY_RESERVED', 'Stock is already reserved for this item');
      const take = db.prepare(`UPDATE products SET available_quantity = available_quantity - ?
        WHERE id = ? AND available_quantity >= ?`).run(quantity, item.product_id, quantity);
      if (take.changes !== 1) {
        const available = db.prepare('SELECT available_quantity FROM products WHERE id = ?').pluck().get(item.product_id);
        throw conflict('INSUFFICIENT_STOCK', `Only ${available} available for ${item.product_name}`, { available });
      }
      db.prepare(`INSERT INTO stock_reservations (order_item_id, product_id, quantity, status, created_at, updated_at)
        VALUES (?, ?, ?, 'RESERVED', ?, ?)`).run(item.id, item.product_id, quantity, now(), now());
    },

    release(item) {
      const res = findRes.get(item.id);
      if (!res) return false;
      const upd = db.prepare(`UPDATE stock_reservations SET status = 'RELEASED', updated_at = ?
        WHERE id = ? AND status = 'RESERVED'`).run(now(), res.id);
      if (upd.changes === 1) {
        db.prepare('UPDATE products SET available_quantity = available_quantity + ? WHERE id = ?').run(res.quantity, res.product_id);
        return true;
      }
      return false;
    },

    deduct(item) {
      const upd = db.prepare(`UPDATE stock_reservations SET status = 'DEDUCTED', updated_at = ?
        WHERE order_item_id = ? AND status = 'RESERVED'`).run(now(), item.id);
      if (upd.changes !== 1) throw conflict('STOCK_NOT_RESERVED', 'No active stock reservation for this item');
    },

    get: (itemId) => findRes.get(itemId),
  };
}

module.exports = { createStockService };
