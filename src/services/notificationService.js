'use strict';

/**
 * Stores in-app notifications and fans them out to optional delivery channels
 * (SMS, push, email adapters). Channels run only after the surrounding DB transaction
 * commits, so a rolled-back decision never produces a notification.
 */
function createNotificationService(db, clock, channels = []) {
  const insert = db.prepare(`INSERT INTO notifications (user_id, type, title, body, order_id, order_item_id, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)`);
  const shopkeepers = db.prepare(`SELECT id FROM users WHERE role = 'SHOPKEEPER' AND shop_id = ?`).pluck();
  let pending = [];

  function notify(userId, { type, title, body, orderId = null, itemId = null }) {
    const info = insert.run(userId, type, title, body, orderId, itemId, clock.now().toISOString());
    pending.push({ id: Number(info.lastInsertRowid), userId, type, title, body, orderId, itemId });
  }

  return {
    notify,
    notifyShop(shopId, message) {
      for (const id of shopkeepers.all(shopId)) notify(id, message);
    },
    /** Call after commit. */
    flush() {
      const batch = pending;
      pending = [];
      for (const n of batch) {
        for (const channel of channels) {
          try {
            channel.send(n);
          } catch (err) {
            console.error('notification channel failed', err);
          }
        }
      }
    },
    /** Call after rollback. */
    discard() {
      pending = [];
    },
    listForUser(userId, { unreadOnly = false } = {}) {
      return db
        .prepare(`SELECT * FROM notifications WHERE user_id = ? ${unreadOnly ? 'AND read_at IS NULL' : ''} ORDER BY id DESC LIMIT 100`)
        .all(userId)
        .map((n) => ({
          id: n.id,
          type: n.type,
          title: n.title,
          body: n.body,
          orderId: n.order_id,
          orderItemId: n.order_item_id,
          readAt: n.read_at,
          createdAt: n.created_at,
        }));
    },
    markRead(userId, id) {
      return db.prepare('UPDATE notifications SET read_at = COALESCE(read_at, ?) WHERE id = ? AND user_id = ?')
        .run(clock.now().toISOString(), id, userId).changes;
    },
  };
}

module.exports = { createNotificationService };
