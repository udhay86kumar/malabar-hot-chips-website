'use strict';
/** Netlify Function serving the REST API (/api/* is rewritten here by netlify.toml). */
const serverless = require('serverless-http');
const { getRuntime } = require('../../src/runtime');

let handler;

exports.handler = async (event, context) => {
  // Return as soon as the response is ready instead of waiting for the idle DB pool to drain.
  context.callbackWaitsForEmptyEventLoop = false;
  if (!handler) {
    const { app } = await getRuntime({ serveStatic: false });
    handler = serverless(app);
  }
  return handler(event, context);
};
