'use strict';

function createAuditService(db, clock) {
  const insert = db.prepare(`INSERT INTO order_item_events
    (order_id, order_item_id, actor_user_id, actor_role, action, from_status, to_status, details_json, created_at)
    VALUES (@orderId, @itemId, @actorUserId, @actorRole, @action, @from, @to, @details, @at)`);
  const list = db.prepare('SELECT * FROM order_item_events WHERE order_id = ? ORDER BY id');

  return {
    record({ item, actor, action, from = null, to = null, details = null }) {
      insert.run({
        orderId: item.order_id,
        itemId: item.id,
        actorUserId: actor && actor.id ? actor.id : null,
        actorRole: actor ? actor.role : 'SYSTEM',
        action,
        from,
        to,
        details: details ? JSON.stringify(details) : null,
        at: clock.now().toISOString(),
      });
    },
    listForOrder(orderId) {
      return list.all(orderId).map((e) => ({
        id: e.id,
        orderItemId: e.order_item_id,
        actorUserId: e.actor_user_id,
        actorRole: e.actor_role,
        action: e.action,
        fromStatus: e.from_status,
        toStatus: e.to_status,
        details: e.details_json ? JSON.parse(e.details_json) : null,
        createdAt: e.created_at,
      }));
    },
  };
}

module.exports = { createAuditService };
