'use strict';
const crypto = require('crypto');
const { AppError, badRequest } = require('../domain/errors');

const KEY_PATTERN = /^[A-Za-z0-9_:.-]{8,128}$/;

/**
 * Runs `fn` (which returns { status, body }) exactly once per (user, Idempotency-Key).
 * The key is stored in the same transaction as the business change, so a retried request either
 * replays the stored response or runs for the first time; it can never apply twice.
 * Failed requests roll back and store nothing, so the client may retry them with the same key.
 */
function createIdempotency(db, clock, tx) {
  const find = db.prepare('SELECT * FROM idempotency_keys WHERE user_id = ? AND idem_key = ?');
  const save = db.prepare(`INSERT INTO idempotency_keys (user_id, idem_key, method, path, request_hash, status_code, response_body, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);

  return function runIdempotent(req, res, fn) {
    const key = req.get('Idempotency-Key');
    if (!key || !KEY_PATTERN.test(key)) {
      throw badRequest('An Idempotency-Key header (8-128 characters: letters, digits, _ : . -) is required for this request');
    }
    const requestHash = crypto.createHash('sha256')
      .update(`${req.method} ${req.originalUrl}\n${JSON.stringify(req.body || {})}`)
      .digest('hex');

    const outcome = tx(() => {
      const existing = find.get(req.user.id, key);
      if (existing) {
        if (existing.request_hash !== requestHash) {
          throw new AppError(422, 'IDEMPOTENCY_KEY_REUSED', 'This Idempotency-Key was already used for a different request');
        }
        return { status: existing.status_code, body: JSON.parse(existing.response_body), replayed: true };
      }
      const { status = 200, body } = fn();
      save.run(req.user.id, key, req.method, req.originalUrl, requestHash, status, JSON.stringify(body), clock.now().toISOString());
      return { status, body, replayed: false };
    });

    if (outcome.replayed) res.set('Idempotent-Replayed', 'true');
    res.status(outcome.status).json(outcome.body);
  };
}

module.exports = { createIdempotency };
