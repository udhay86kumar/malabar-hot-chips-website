'use strict';
const { openDatabase } = require('./db');
const { MockPaymentGateway } = require('./payments/mockGateway');
const { createApp } = require('./app');

let runtime;

/**
 * One app + connection pool per process (reused across warm serverless invocations).
 * Schema migrations are applied at deploy time (`npm run db:setup`), or on cold start when DB_AUTO_SETUP=true.
 */
function getRuntime(options = {}) {
  if (!runtime) {
    runtime = (async () => {
      const db = await openDatabase();
      // Serverless instances share no memory, so the mock gateway keeps its state in Postgres.
      const gateway = new MockPaymentGateway({ persist: true });
      const consoleChannel = { send: (n) => console.log(`[notify user ${n.userId}] ${n.title}`) };
      if (process.env.DB_AUTO_SETUP === 'true') {
        // For deploys where the build cannot reach the database: migrate (and optionally seed) on cold start.
        // Cheap once applied (one query); concurrent instances serialise on advisory locks.
        const { setup } = require('./db/setup');
        await setup({ db });
      }
      const app = createApp({ db, gateway, channels: [consoleChannel], ...options });
      return { db, app };
    })().catch((err) => {
      runtime = undefined;
      throw err;
    });
  }
  return runtime;
}

module.exports = { getRuntime };
