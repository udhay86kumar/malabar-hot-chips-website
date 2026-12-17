'use strict';
const crypto = require('crypto');
const { AppError, badRequest } = require('../domain/errors');

const KEY_PATTERN = /^[A-Za-z0-9_:.-]{8,128}$/;

/**
 * Runs `fn(t)` (which returns { status, body }) exactly once per (user, Idempotency-Key).
 * An advisory lock serialises concurrent requests with the same key, and the key is stored in the
 * same transaction as the business change, so a retried request either replays the stored response
 * or runs for the first time; it can never apply twice.
 * Failed requests roll back and store nothing, so the client may retry them with the same key.
 */
function createIdempotency(db, clock) {
  return async function runIdempotent(req, res, fn) {
    const key = req.get('Idempotency-Key');
    if (!key || !KEY_PATTERN.test(key)) {
      throw badRequest('An Idempotency-Key header (8-128 characters: letters, digits, _ : . -) is required for this request');
    }
    const requestHash = crypto.createHash('sha256')
      .update(`${req.method} ${req.originalUrl}\n${JSON.stringify(req.body || {})}`)
      .digest('hex');

    const outcome = await db.tx(async (t) => {
      await t.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [`idem:${req.user.id}:${key}`]);
      const existing = await t.one('SELECT request_hash, status_code, response_body FROM idempotency_keys WHERE user_id = $1 AND idem_key = $2',
        [req.user.id, key]);
      if (existing) {
        if (existing.request_hash !== requestHash) {
          throw new AppError(422, 'IDEMPOTENCY_KEY_REUSED', 'This Idempotency-Key was already used for a different request');
        }
        return { status: existing.status_code, body: existing.response_body, replayed: true };
      }
      const { status = 200, body } = await fn(t);
      await t.query(`INSERT INTO idempotency_keys (user_id, idem_key, method, path, request_hash, status_code, response_body, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [req.user.id, key, req.method, req.originalUrl, requestHash, status, JSON.stringify(body), clock.now()]);
      return { status, body, replayed: false };
    });

    if (outcome.replayed) res.set('Idempotent-Replayed', 'true');
    res.status(outcome.status).json(outcome.body);
  };
}

module.exports = { createIdempotency };
