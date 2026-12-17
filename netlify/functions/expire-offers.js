'use strict';
/**
 * Scheduled Netlify Function (schedule set in netlify.toml): expires partial offers the customer
 * has not answered in time, releasing reserved stock and adjusting payments. Requests also expire
 * overdue offers on the fly, so this only matters while the site is idle.
 */
const { getRuntime } = require('../../src/runtime');

exports.handler = async (_event, context) => {
  context.callbackWaitsForEmptyEventLoop = false;
  try {
    const { app } = await getRuntime({ serveStatic: false });
    const expired = await app.locals.services.sweep({ force: true });
    console.log(`expired ${expired} offer(s)`);
    return { statusCode: 200, body: JSON.stringify({ expired }) };
  } catch (err) {
    console.error('offer expiry failed', err);
    return { statusCode: 500, body: JSON.stringify({ error: 'offer expiry failed' }) };
  }
};
