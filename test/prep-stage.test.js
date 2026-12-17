'use strict';
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { deriveStage } = require('../src/ui/prep/stage');

const T0 = new Date('2026-12-17T10:00:00Z').getTime();
const item = (preparationStatus, extra = {}) => ({ preparationStatus, estimatedPreparationMinutes: 15, ...extra });
const min = (m) => T0 + m * 60000;

describe('preparation animation stage follows the backend only', () => {
  test('no animation before the customer and shop have agreed', () => {
    for (const s of ['PENDING_SHOP_CONFIRMATION', 'PARTIALLY_ACCEPTED', 'AWAITING_CUSTOMER_APPROVAL']) {
      const d = deriveStage(item(s));
      assert.equal(d.mode, 'waiting', s);
      assert.equal(d.index, -1);
    }
  });

  test('each backend status / kitchen step maps to exactly one stage', () => {
    const cases = [
      [item('CUSTOMER_ACCEPTED'), 'confirmed'],
      [item('SHOP_ACCEPTED'), 'confirmed'],
      [item('PREPARING', { preparationStep: 'SLICING' }), 'slicing'],
      [item('PREPARING', { preparationStep: 'FRYING' }), 'frying'],
      [item('PREPARING', { preparationStep: 'SEASONING' }), 'seasoning'],
      [item('READY_FOR_PACKING'), 'packing'],
      [item('PACKED'), 'ready'],
      [item('OUT_FOR_DELIVERY'), 'ready'],
      [item('DELIVERED'), 'ready'],
    ];
    for (const [it, stage] of cases) assert.equal(deriveStage(it, T0).stage, stage, JSON.stringify(it));
    assert.equal(deriveStage(item('DELIVERED')).delivery, 'DELIVERED');
  });

  test('time passing never advances the stage', () => {
    const frying = item('PREPARING', { preparationStep: 'FRYING', preparationStartedAt: new Date(T0).toISOString() });
    for (const m of [0, 5, 14, 15, 60, 600]) assert.equal(deriveStage(frying, min(m)).stage, 'frying');
    assert.equal(deriveStage(item('CUSTOMER_ACCEPTED'), min(600)).stage, 'confirmed');
  });

  test('running late is shown as delayed, not as complete', () => {
    const it = item('PREPARING', { preparationStep: 'SEASONING', preparationStartedAt: new Date(T0).toISOString() });
    const onTime = deriveStage(it, min(10));
    assert.deepEqual([onTime.delayed, onTime.elapsedMinutes, onTime.remainingMinutes], [false, 10, 5]);
    const late = deriveStage(it, min(22));
    assert.deepEqual([late.delayed, late.overdueMinutes, late.stage], [true, 7, 'seasoning']);
  });

  test('rejected, declined or expired items show a stopped state, never ready', () => {
    for (const s of ['REJECTED_BY_SHOP', 'CUSTOMER_DECLINED', 'OFFER_EXPIRED']) {
      const d = deriveStage(item(s));
      assert.equal(d.mode, 'stopped', s);
      assert.notEqual(d.stage, 'ready');
      assert.ok(d.title && d.message);
    }
  });
});
