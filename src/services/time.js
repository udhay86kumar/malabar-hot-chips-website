'use strict';
/** Postgres returns TIMESTAMPTZ as Date; the API always speaks ISO-8601 strings. */
const iso = (v) => (v == null ? null : new Date(v).toISOString());
module.exports = { iso };
