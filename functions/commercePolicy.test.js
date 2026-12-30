import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_MEMBER_OFFER,
  DEFAULT_BILLING_POLICY,
  validateMemberOffer,
  validateBillingPolicy,
  commerceAction,
} from './commercePolicy.js';
test('member mat campaign defaults to all plans and paid membership but remains off until stock and terms are confirmed', () => {
  assert.equal(DEFAULT_MEMBER_OFFER.requiresPaid, true);
  assert.deepEqual(DEFAULT_MEMBER_OFFER.plans, ['basic', 'pro']);
  assert.equal(DEFAULT_MEMBER_OFFER.enabled, false);
  const offer = {
    ...DEFAULT_MEMBER_OFFER,
    enabled: true,
    stock: 50,
    body: 'A mat for qualifying members',
    terms: 'Confirmed conditions',
    shippingTerms: 'Shipping terms reviewed',
  };
  assert.equal(validateMemberOffer(offer).requiresPaid, true);
  assert.equal(
    validateMemberOffer({ ...offer, requiresPaid: false }).requiresPaid,
    false
  );
  for (const patch of [
    { stock: 0 },
    { terms: '' },
    { shippingTerms: '' },
    { endsAt: '2020-01-01' },
    { plans: [] },
    { imageUrl: 'javascript:bad' },
    { imageUrl: 'https://name:password@example.invalid/image.jpg' },
  ])
    assert.throws(() => validateMemberOffer({ ...offer, ...patch }));
});
test('billing preferences validate reviewed fees and requested providers without authorizing a payment', () => {
  const p = validateBillingPolicy(DEFAULT_BILLING_POLICY);
  assert.equal(p.reminderFeeMinor, 0);
  assert.equal(p.reminderFeeEnabled, false);
  assert.equal(p.providers[0].requested, false);
  const set = validateBillingPolicy({
    ...p,
    reminderFeeEnabled: true,
    reminderFeeMinor: 5000,
    reminderTerms: 'Owner reviewed lawful terms',
    invoiceRequested: true,
    directDebitRequested: true,
    wellnessReceiptRequested: true,
  });
  assert.equal(set.reminderFeeMinor, 5000);
  assert.equal(set.paid, undefined);
  assert.equal(set.receipt, undefined);
  for (const patch of [
    { reminderFeeEnabled: true },
    { currency: 'bad-code' },
    { supportEmail: 'not email' },
    { providers: [p.providers[0], p.providers[0]] },
    { reminderFeeMinor: 1.5 },
  ])
    assert.throws(() => validateBillingPolicy({ ...p, ...patch }));
});
test('commercial settings refuse non-owner writes and atomically retire only chosen partner offer', async () => {
  const fail = (m) => {
    throw Error(m);
  };
  const writes = [];
  const db = {
    doc: (path) => ({ path, get: async () => ({ data: () => null }) }),
    collection: (name) => ({ doc: () => ({ path: `${name}/event` }) }),
    runTransaction: async (fn) =>
      fn({
        get: async () => ({
          data: () => ({
            offers: [
              { id: 'mat', enabled: true },
              { id: 'other', enabled: true },
            ],
          }),
        }),
        set: (r, d) => writes.push([r.path, d]),
        update: (r, d) => writes.push([r.path, d]),
        create: (r, d) => writes.push([r.path, d]),
      }),
  };
  await assert.rejects(
    () =>
      commerceAction({
        action: 'saveCommerceSettings',
        payload: {},
        uid: 'member',
        admin: false,
        db,
        now: 1,
        fail,
      }),
    /Administrator/
  );
  await commerceAction({
    action: 'saveCommerceSettings',
    payload: {
      offer: DEFAULT_MEMBER_OFFER,
      policy: DEFAULT_BILLING_POLICY,
      retirePartnerOfferId: 'mat',
    },
    uid: 'owner',
    admin: true,
    db,
    now: 1,
    fail,
  });
  const offers = writes.find(([path]) => path === 'settings/community')[1]
    .offers;
  assert.equal(offers[0].enabled, false);
  assert.equal(offers[1].enabled, true);
  assert.ok(writes.some(([path]) => path === 'memberAudit/event'));
  assert.equal(
    writes.filter(([path]) => /billingAdjustments|payment|receipt/.test(path))
      .length,
    0
  );
});
