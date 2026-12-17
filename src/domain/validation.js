'use strict';
const { badRequest } = require('./errors');

const MAX_NOTE = 500;
const MIN_PREP_MINUTES = 1;
const MAX_PREP_MINUTES = 240;

function isInt(v) {
  return typeof v === 'number' && Number.isInteger(v);
}

function optionalText(value, field, max = MAX_NOTE) {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string') throw badRequest(`${field} must be a string`, { field });
  const trimmed = value.trim();
  if (trimmed.length > max) throw badRequest(`${field} must be at most ${max} characters`, { field });
  return trimmed || null;
}

function prepMinutes(value) {
  if (!isInt(value) || value < MIN_PREP_MINUTES || value > MAX_PREP_MINUTES) {
    throw badRequest(`estimatedPreparationMinutes must be a whole number between ${MIN_PREP_MINUTES} and ${MAX_PREP_MINUTES}`, {
      field: 'estimatedPreparationMinutes',
    });
  }
  return value;
}

// Fields that would change what the customer receives. A shop decision may never carry these:
// fresh chips must never be silently replaced by ready-made chips or another product.
const SUBSTITUTION_FIELDS = ['productId', 'product_id', 'preparationType', 'preparation_type', 'substituteProductId'];

/**
 * Validates a shopkeeper decision against the order item. Returns normalised values.
 * Quantities are whole units; prices are integer paise line totals.
 */
function validateShopDecision(body, item) {
  if (!body || typeof body !== 'object') throw badRequest('Request body is required');
  for (const f of SUBSTITUTION_FIELDS) {
    if (f in body) {
      throw badRequest('Product substitution is not allowed. Reject or partially accept the item instead.', { field: f });
    }
  }
  const decision = body.decision;
  if (!['FULL', 'PARTIAL', 'REJECT'].includes(decision)) {
    throw badRequest('decision must be one of FULL, PARTIAL, REJECT', { field: 'decision' });
  }
  const note = optionalText(body.note, 'note');
  const requested = item.requested_quantity;

  if (decision === 'REJECT') {
    const reason = optionalText(body.reason, 'reason');
    return { decision, note: reason || note };
  }

  if (decision === 'FULL') {
    return { decision, note, estimatedPreparationMinutes: prepMinutes(body.estimatedPreparationMinutes) };
  }

  // PARTIAL
  const { acceptedQuantity, unavailableQuantity, revisedPrice } = body;
  if (!isInt(acceptedQuantity)) throw badRequest('acceptedQuantity must be a whole number', { field: 'acceptedQuantity' });
  if (acceptedQuantity <= 0) throw badRequest('acceptedQuantity must be greater than zero', { field: 'acceptedQuantity' });
  if (acceptedQuantity >= requested) {
    throw badRequest(`acceptedQuantity must be less than the requested quantity (${requested}). Use FULL acceptance instead.`, {
      field: 'acceptedQuantity',
    });
  }
  if (!isInt(unavailableQuantity)) throw badRequest('unavailableQuantity must be a whole number', { field: 'unavailableQuantity' });
  if (acceptedQuantity + unavailableQuantity !== requested) {
    throw badRequest(`acceptedQuantity + unavailableQuantity must equal the requested quantity (${requested})`, {
      field: 'unavailableQuantity',
    });
  }
  if (!isInt(revisedPrice) || revisedPrice <= 0) {
    throw badRequest('revisedPrice must be a positive whole number of paise', { field: 'revisedPrice' });
  }
  const maxPrice = acceptedQuantity * item.unit_price_paise;
  if (revisedPrice > maxPrice) {
    throw badRequest(`revisedPrice cannot exceed ${maxPrice} paise (accepted quantity x original unit price)`, {
      field: 'revisedPrice',
      max: maxPrice,
    });
  }
  return {
    decision,
    note,
    acceptedQuantity,
    unavailableQuantity,
    revisedPrice,
    estimatedPreparationMinutes: prepMinutes(body.estimatedPreparationMinutes),
  };
}

function validateNewOrder(body) {
  if (!body || typeof body !== 'object') throw badRequest('Request body is required');
  const { items, paymentMethod } = body;
  if (!['COD', 'ONLINE'].includes(paymentMethod)) throw badRequest('paymentMethod must be COD or ONLINE', { field: 'paymentMethod' });
  if (!Array.isArray(items) || items.length === 0 || items.length > 20) {
    throw badRequest('items must contain between 1 and 20 entries', { field: 'items' });
  }
  const seen = new Set();
  const normalised = items.map((it, i) => {
    if (!it || !isInt(it.productId) || it.productId <= 0) throw badRequest(`items[${i}].productId is invalid`, { field: `items[${i}].productId` });
    if (!isInt(it.quantity) || it.quantity < 1 || it.quantity > 100) {
      throw badRequest(`items[${i}].quantity must be a whole number between 1 and 100`, { field: `items[${i}].quantity` });
    }
    if (seen.has(it.productId)) throw badRequest('Each product may appear only once per order', { field: `items[${i}].productId` });
    seen.add(it.productId);
    return { productId: it.productId, quantity: it.quantity };
  });
  return { items: normalised, paymentMethod };
}

module.exports = { validateShopDecision, validateNewOrder, optionalText, MAX_PREP_MINUTES, MIN_PREP_MINUTES };
