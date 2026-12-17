'use strict';
const crypto = require('crypto');
const { AppError, forbidden } = require('../domain/errors');

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 32).toString('hex');
  return `scrypt:${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [, salt, hash] = String(stored).split(':');
  if (!salt || !hash) return false;
  const candidate = crypto.scryptSync(String(password), salt, 32);
  const expected = Buffer.from(hash, 'hex');
  return candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected);
}

function authenticate(db) {
  const find = db.prepare(`SELECT u.id, u.name, u.email, u.role, u.shop_id FROM auth_tokens t
    JOIN users u ON u.id = t.user_id WHERE t.token = ?`);
  return (req, _res, next) => {
    const header = req.get('Authorization') || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : null;
    const user = token ? find.get(token) : null;
    if (!user) return next(new AppError(401, 'UNAUTHENTICATED', 'Please sign in'));
    req.user = user;
    req.token = token;
    next();
  };
}

const requireRole = (role) => (req, _res, next) => (req.user && req.user.role === role ? next() : next(forbidden()));

module.exports = { hashPassword, verifyPassword, authenticate, requireRole };
