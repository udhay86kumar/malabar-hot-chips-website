'use strict';
const { iso } = require('./time');

function createAuditService(clock) {
  return {
    async record(t, { item, actor, action, from = null, to = null, details = null }) {
      await t.query(`INSERT INTO order_item_events
        (order_id, order_item_id, actor_user_id, actor_role, action, from_status, to_status, details, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`, [
        item.order_id, item.id, actor && actor.id ? actor.id : null, actor ? actor.role : 'SYSTEM',
        action, from, to, details ? JSON.stringify(details) : null, clock.now(),
      ]);
    },
    async listForOrder(q, orderId) {
      const rows = await q.query('SELECT * FROM order_item_events WHERE order_id = $1 ORDER BY id', [orderId]);
      return rows.map((e) => ({
        id: e.id,
        orderItemId: e.order_item_id,
        actorUserId: e.actor_user_id,
        actorRole: e.actor_role,
        action: e.action,
        fromStatus: e.from_status,
        toStatus: e.to_status,
        details: e.details,
        createdAt: iso(e.created_at),
      }));
    },
  };
}

module.exports = { createAuditService };
