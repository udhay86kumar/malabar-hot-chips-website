'use strict';
/**
 * The app's own server: static site plus REST API. Production (Render, see render.yaml) sets
 * DATABASE_URL to the Neon database. Locally, without one, it uses an embedded PGlite database in
 * ./data/pglite (no Postgres install needed). Migrations run on start; demo data is seeded into an
 * empty database unless SEED_DEMO_DATA=false.
 */
const path = require('path');

if (!process.env.DATABASE_URL && !process.env.NETLIFY_DATABASE_URL && !process.env.PGLITE_DIR) {
  process.env.PGLITE_DIR = path.join(__dirname, '..', 'data', 'pglite');
}

const { setup } = require('./db/setup');
const { getRuntime } = require('./runtime');

(async () => {
  const { db, app } = await getRuntime();
  await setup({ db, seedDemo: process.env.SEED_DEMO_DATA !== 'false' });
  setInterval(() => app.locals.services.sweep({ force: true }).catch((err) => console.error('offer expiry sweep failed', err)), 30_000).unref();
  const port = Number(process.env.PORT || 3000);
  app.listen(port, () => console.log(`Malabar Hot Chips running on port ${port}`));
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
