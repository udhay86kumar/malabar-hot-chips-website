'use strict';
const fs = require('fs');
const path = require('path');

// Bundlers (Netlify Functions) move this code away from the .sql files, which netlify.toml ships
// via included_files at their original path under the function root.
const MIGRATIONS_DIR = [
  path.join(__dirname, 'migrations'),
  path.join(process.env.LAMBDA_TASK_ROOT || process.cwd(), 'src', 'db', 'migrations'),
  path.join(process.cwd(), 'src', 'db', 'migrations'),
].find((dir) => fs.existsSync(dir)) || path.join(__dirname, 'migrations');

/**
 * Thin database adapter shared by node-postgres (production / Neon) and PGlite (local dev, tests).
 *   db.query(sql, params)  -> rows
 *   db.one(sql, params)    -> first row or undefined
 *   db.exec(sql)           -> runs a multi-statement script
 *   db.tx(async (t) => ..) -> runs fn in a transaction; t has the same methods plus t.afterCommit(fn)
 */
function wrap(runQuery, runExec) {
  return {
    query: async (sql, params = []) => (await runQuery(sql, params)).rows,
    one: async (sql, params = []) => (await runQuery(sql, params)).rows[0],
    run: async (sql, params = []) => {
      const r = await runQuery(sql, params);
      return { rowCount: r.rowCount ?? r.affectedRows ?? 0, rows: r.rows };
    },
    exec: (sql) => runExec(sql),
  };
}

async function runAfterCommit(callbacks) {
  for (const cb of callbacks) {
    try {
      await cb();
    } catch (err) {
      console.error('after-commit callback failed', err);
    }
  }
}

function createPgAdapter(pool) {
  const base = wrap((sql, params) => pool.query(sql, params), (sql) => pool.query(sql));
  return {
    ...base,
    kind: 'pg',
    async tx(fn) {
      const client = await pool.connect();
      const callbacks = [];
      try {
        await client.query('BEGIN');
        const t = { ...wrap((s, p) => client.query(s, p), (s) => client.query(s)), afterCommit: (cb) => callbacks.push(cb) };
        const result = await fn(t);
        await client.query('COMMIT');
        await runAfterCommit(callbacks);
        return result;
      } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        throw err;
      } finally {
        client.release();
      }
    },
    close: () => pool.end(),
  };
}

function createPgliteAdapter(pglite) {
  const base = wrap((sql, params) => pglite.query(sql, params), (sql) => pglite.exec(sql));
  return {
    ...base,
    kind: 'pglite',
    async tx(fn) {
      const callbacks = [];
      const result = await pglite.transaction(async (tx) => {
        const t = { ...wrap((s, p) => tx.query(s, p), (s) => tx.exec(s)), afterCommit: (cb) => callbacks.push(cb) };
        return fn(t);
      });
      await runAfterCommit(callbacks);
      return result;
    },
    close: () => pglite.close(),
  };
}

const databaseUrl = () => process.env.DATABASE_URL || process.env.NETLIFY_DATABASE_URL || '';

/**
 * Production: DATABASE_URL / NETLIFY_DATABASE_URL (Neon). Without one, falls back to an
 * embedded PGlite database (in-memory, or in PGLITE_DIR) so local dev needs no Postgres server.
 */
async function openDatabase({ url = databaseUrl(), pgliteDir = process.env.PGLITE_DIR, poolMax = Number(process.env.PG_POOL_MAX || 3) } = {}) {
  if (url) {
    const { Pool } = require('pg');
    const needsSsl = !/localhost|127\.0\.0\.1|sslmode=disable/.test(url);
    const pool = new Pool({ connectionString: url, max: poolMax, ssl: needsSsl ? { rejectUnauthorized: true } : undefined });
    return createPgAdapter(pool);
  }
  // Kept out of static analysis so function bundlers do not ship the WASM build to production.
  const pgliteModule = ['@electric-sql', 'pglite'].join('/');
  const { PGlite } = require(pgliteModule);
  if (pgliteDir) fs.mkdirSync(pgliteDir, { recursive: true });
  const pglite = pgliteDir ? new PGlite(pgliteDir) : new PGlite();
  await pglite.waitReady;
  return createPgliteAdapter(pglite);
}

/** Applies every *.sql file in migrations/ exactly once, in name order, each in its own transaction. */
async function migrate(db) {
  await db.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
    name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
  const files = fs.readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith('.sql')).sort();
  const done = new Set((await db.query('SELECT name FROM schema_migrations')).map((r) => r.name));
  const ran = [];
  for (const file of files.filter((f) => !done.has(f))) {
    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
    const applied = await db.tx(async (t) => {
      // Serialise concurrent migrators (e.g. two deploys) on one advisory lock.
      await t.query('SELECT pg_advisory_xact_lock(727274)');
      if (await t.one('SELECT 1 FROM schema_migrations WHERE name = $1', [file])) return false;
      await t.exec(sql);
      await t.query('INSERT INTO schema_migrations (name) VALUES ($1)', [file]);
      return true;
    });
    if (applied) ran.push(file);
  }
  return ran;
}

module.exports = { openDatabase, migrate, createPgAdapter, createPgliteAdapter };
