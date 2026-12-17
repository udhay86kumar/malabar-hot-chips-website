'use strict';
/** Netlify Function serving the REST API (/api/* is rewritten here by netlify.toml). */
const serverless = require('serverless-http');
const { getRuntime } = require('../../src/runtime');

let handler;

exports.handler = async (event, context) => {
  // Return as soon as the response is ready instead of waiting for the idle DB pool to drain.
  context.callbackWaitsForEmptyEventLoop = false;
  if (!handler) {
    try {
      const { app } = await getRuntime({ serveStatic: false });
      handler = serverless(app);
    } catch (err) {
      // Details go to the function log only; never send internals to the browser.
      console.error('API failed to start', err);
      return {
        statusCode: 503,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ error: { code: 'UNAVAILABLE', message: 'Service is starting up. Please try again shortly.' } }),
      };
    }
  }
  return handler(event, context);
};
