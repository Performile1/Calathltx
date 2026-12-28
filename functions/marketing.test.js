import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateNotice, validateCoupon, couponPreview } from './marketing.js';
const notice = {
  title: 'A gentle check-in',
  body: 'Rest is important too.',
  trigger: 'inactive',
  audienceUid: 'all',
  startsAt: '2026-12-01',
  endsAt: '2027-01-31',
  enabled: true,
  path: '/?mode=app',
  inactiveDays: 3,
  terms: '',
};
const coupon = {
  code: 'WELCOME10',
  type: 'percent',
  amount: 10,
  plan: 'pro',
  interval: 'monthly',
  startsAt: '2026-12-01',
  endsAt: '2027-01-31',
  enabled: true,
  providerCode: 'PROVIDER10',
  terms: 'One eligible first monthly payment; provider confirms limits.',
};
test('notification campaigns validate audience, trigger, date window and safe internal destinations', () => {
  assert.deepEqual(validateNotice(notice), notice);
  for (const extra of [
    { trigger: 'invented' },
    { audienceUid: 'someone/path' },
    { endsAt: '2026-11-01' },
    { path: '//external.example' },
    { path: 'javascript:alert(1)' },
    { inactiveDays: 0 },
    { inactiveDays: 31 },
    { body: 'x'.repeat(601) },
  ])
    assert.throws(() => validateNotice({ ...notice, ...extra }));
  assert.throws(() => validateNotice({ ...notice, trigger: 'partner-gift' }));
  assert.throws(() =>
    validateNotice({
      ...notice,
      trigger: 'partner-gift',
      audienceUid: 'member',
    })
  );
  assert.equal(
    validateNotice({
      ...notice,
      trigger: 'partner-gift',
      audienceUid: 'member',
      terms: 'Owner will fulfill the agreed gift.',
    }).audienceUid,
    'member'
  );
});
test('coupons validate scope/amount/provider readiness and never claim an applied discount', () => {
  assert.deepEqual(validateCoupon(coupon), coupon);
  assert.equal(
    validateCoupon({ ...coupon, code: 'welcome10' }).code,
    'WELCOME10'
  );
  for (const extra of [
    { amount: 101 },
    { amount: 0 },
    { type: 'trial' },
    { plan: 'admin' },
    { interval: 'weekly' },
    { endsAt: '2026-11-01' },
    { providerCode: '' },
    { code: '../bad' },
    { providerCode: 'https://bad' },
  ])
    assert.throws(() => validateCoupon({ ...coupon, ...extra }));
  assert.equal(
    validateCoupon({ ...coupon, enabled: false, providerCode: '' }).enabled,
    false
  );
  const result = couponPreview(coupon, 'pro', 'monthly', '2026-12-28');
  assert.equal(result.applied, false);
  assert.equal(result.providerCode, 'PROVIDER10');
  assert.match(result.message, /No discount/);
  for (const [plan, interval, today] of [
    ['basic', 'monthly', '2026-12-28'],
    ['pro', 'yearly', '2026-12-28'],
    ['pro', 'monthly', '2027-02-01'],
    ['pro', 'monthly', '2026-11-30'],
  ])
    assert.throws(() => couponPreview(coupon, plan, interval, today));
  assert.throws(() => couponPreview(undefined, 'pro', 'monthly', '2026-12-28'));
  assert.throws(() =>
    couponPreview({ ...coupon, enabled: false }, 'pro', 'monthly', '2026-12-28')
  );
});
