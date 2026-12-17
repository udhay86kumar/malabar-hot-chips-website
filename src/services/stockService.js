'use strict';
const { conflict } = require('../domain/errors');

/**
 * Stock for an order item moves RESERVED -> DEDUCTED (preparation started) or RESERVED -> RELEASED.
 * UNIQUE(order_item_id), the conditional decrement and status-guarded UPDATEs make every step
 * happen at most once, even under concurrent or retried requests. Call inside a transaction.
 */
function createStockService(clock) {
  return {
    async reserve(t, item, quantity) {
      if (await t.one('SELECT 1 FROM stock_reservations WHERE order_item_id = $1', [item.id])) {
        throw conflict('STOCK_ALREADY_RESERVED', 'Stock is already reserved for this item');
      }
      const take = await t.run(`UPDATE products SET available_quantity = available_quantity - $1
        WHERE id = $2 AND available_quantity >= $1`, [quantity, item.product_id]);
      if (take.rowCount !== 1) {
        const p = await t.one('SELECT available_quantity FROM products WHERE id = $1', [item.product_id]);
        throw conflict('INSUFFICIENT_STOCK', `Only ${p.available_quantity} available for ${item.product_name}`, { available: p.available_quantity });
      }
      await t.query(`INSERT INTO stock_reservations (order_item_id, product_id, quantity, status, created_at, updated_at)
        VALUES ($1, $2, $3, 'RESERVED', $4, $4)`, [item.id, item.product_id, quantity, clock.now()]);
    },

    async release(t, item) {
      const res = await t.one(`UPDATE stock_reservations SET status = 'RELEASED', updated_at = $1
        WHERE order_item_id = $2 AND status = 'RESERVED' RETURNING product_id, quantity`, [clock.now(), item.id]);
      if (!res) return false;
      await t.query('UPDATE products SET available_quantity = available_quantity + $1 WHERE id = $2', [res.quantity, res.product_id]);
      return true;
    },

    async deduct(t, item) {
      const r = await t.run(`UPDATE stock_reservations SET status = 'DEDUCTED', updated_at = $1
        WHERE order_item_id = $2 AND status = 'RESERVED'`, [clock.now(), item.id]);
      if (r.rowCount !== 1) throw conflict('STOCK_NOT_RESERVED', 'No active stock reservation for this item');
    },
  };
}

module.exports = { createStockService };
