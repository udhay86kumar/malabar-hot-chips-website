'use strict';
/**
 * Maps an order item's real backend state to a preparation-animation stage.
 * Pure and timer-free: the stage only changes when the backend status / kitchen step changes.
 * `now` is used for the elapsed / delayed display only, never to move to another stage.
 */
const STAGES = Object.freeze([
  { key: 'confirmed', label: 'Order Confirmed' },
  { key: 'slicing', label: 'Slicing' },
  { key: 'frying', label: 'Frying' },
  { key: 'seasoning', label: 'Seasoning' },
  { key: 'packing', label: 'Packing' },
  { key: 'ready', label: 'Ready' },
]);

const STEP_INDEX = { SLICING: 1, FRYING: 2, SEASONING: 3 };

const STOPPED = {
  CUSTOMER_DECLINED: { title: 'Offer declined', message: 'You declined the partial offer, so these chips will not be prepared or charged.' },
  REJECTED_BY_SHOP: { title: 'Shop could not prepare this', message: 'The shop could not make this item. You will not be charged for it.' },
  OFFER_EXPIRED: { title: 'Offer expired', message: 'The offer expired before it was accepted, so nothing was prepared or charged.' },
};

const WAITING = {
  PENDING_SHOP_CONFIRMATION: { title: 'Waiting for the shop', message: 'The shop is checking whether it can make your fresh chips.' },
  PARTIALLY_ACCEPTED: { title: 'Waiting for your answer', message: 'Accept the shop’s offer to start preparation.' },
  AWAITING_CUSTOMER_APPROVAL: { title: 'Waiting for your answer', message: 'Preparation starts only after you accept the shop’s offer.' },
};

function deriveStage(item, now = Date.now()) {
  const status = item && item.preparationStatus;
  const base = { stages: STAGES, index: -1, delayed: false, elapsedMinutes: null, remainingMinutes: null, overdueMinutes: null, delivery: null };

  if (STOPPED[status]) return { ...base, mode: 'stopped', ...STOPPED[status] };
  if (WAITING[status] || !status) return { ...base, mode: 'waiting', ...(WAITING[status] || WAITING.PENDING_SHOP_CONFIRMATION) };

  let index;
  if (status === 'SHOP_ACCEPTED' || status === 'CUSTOMER_ACCEPTED') index = 0;
  else if (status === 'PREPARING') index = STEP_INDEX[item.preparationStep] || 1;
  else if (status === 'READY_FOR_PACKING') index = 4;
  else if (status === 'PACKED' || status === 'OUT_FOR_DELIVERY' || status === 'DELIVERED') index = 5;
  else return { ...base, mode: 'waiting', title: 'Waiting', message: '' };

  const out = { ...base, mode: 'active', index, stage: STAGES[index].key };
  if (index === 5 && status !== 'PACKED') out.delivery = status;

  const estimate = item.estimatedPreparationMinutes;
  if (item.preparationStartedAt && index >= 1 && index <= 4 && estimate) {
    const elapsed = Math.max(0, Math.floor((now - new Date(item.preparationStartedAt).getTime()) / 60000));
    out.elapsedMinutes = elapsed;
    out.remainingMinutes = Math.max(0, estimate - elapsed);
    if (elapsed > estimate) {
      out.delayed = true;
      out.overdueMinutes = elapsed - estimate;
    }
  }
  return out;
}

module.exports = { STAGES, deriveStage };
