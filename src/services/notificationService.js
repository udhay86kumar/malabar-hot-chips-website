'use strict';
const { iso } = require('./time');

/**
 * Stores in-app notifications and fans them out to optional delivery channels
 * (SMS, push, email adapters). Channels run only after the surrounding transaction commits,
 * so a rolled-back decision never produces a notification.
 */
function createNotificationService(clock, channels = []) {
  async function notify(t, userId, { type, title, body, orderId = null, itemId = null }) {
    const row = await t.one(`INSERT INTO notifications (user_id, type, title, body, order_id, order_item_id, created_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`, [userId, type, title, body, orderId, itemId, clock.now()]);
    const n = { id: row.id, userId, type, title, body, orderId, itemId };
    if (channels.length) t.afterCommit(async () => { for (const c of channels) await c.send(n); });
  }

  return {
    notify,
    async notifyShop(t, shopId, message) {
      const keepers = await t.query(`SELECT id FROM users WHERE role = 'SHOPKEEPER' AND shop_id = $1`, [shopId]);
      for (const k of keepers) await notify(t, k.id, message);
    },
    async listForUser(q, userId, { unreadOnly = false } = {}) {
      const rows = await q.query(`SELECT * FROM notifications WHERE user_id = $1 ${unreadOnly ? 'AND read_at IS NULL' : ''}
        ORDER BY id DESC LIMIT 100`, [userId]);
      return rows.map((n) => ({
        id: n.id, type: n.type, title: n.title, body: n.body, orderId: n.order_id, orderItemId: n.order_item_id,
        readAt: iso(n.read_at), createdAt: iso(n.created_at),
      }));
    },
    async markRead(q, userId, id) {
      const r = await q.run('UPDATE notifications SET read_at = COALESCE(read_at, $1) WHERE id = $2 AND user_id = $3', [clock.now(), id, userId]);
      return r.rowCount;
    },
  };
}

module.exports = { createNotificationService };
