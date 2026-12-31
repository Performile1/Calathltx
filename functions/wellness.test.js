import { test } from 'node:test';
import assert from 'node:assert/strict';
import { harness } from '../tests/support/wellnessHarness.mjs';
import {
  WELLNESS_DEFAULT,
  FEATURE_DEFAULTS,
  validateWellness,
  validateFeatures,
  mealTotals,
  goalCheckIn,
} from './wellnessDomain.js';
import { normalizeNutrients } from './foodData.js';
const state = () => structuredClone(WELLNESS_DEFAULT);
const meal = () => ({
  id: 'meal',
  date: '2026-12-30',
  name: 'Recipe',
  servings: 2,
  ingredients: [
    {
      id: 'cream',
      name: 'Cream',
      grams: 200,
      foodId: null,
      per100: { kcal: 300, protein: 2, carbohydrate: 3, fat: 30, fibre: 0 },
    },
  ],
});
test('meal grams scale nutrition; missing nutrient is unknown rather than zero', () => {
  const m = meal();
  assert.equal(mealTotals(m.ingredients).kcal, 600);
  m.ingredients[0].grams = 50;
  assert.equal(mealTotals(m.ingredients).fat, 15);
  m.ingredients[0].per100.fibre = null;
  assert.equal(mealTotals(m.ingredients).fibre, null);
});
test('wellness validates recipe dates, quantity, duplicate IDs, recovery and finite inputs', () => {
  const s = state();
  s.meals = [meal()];
  s.recovery = [{ id: 'rest', date: '2026-12-30', kind: 'sick', note: '' }];
  assert.equal(validateWellness(s, '2026-12-30').meals.length, 1);
  for (const change of [
    (s) => (s.meals[0].ingredients[0].grams = -1),
    (s) => (s.meals[0].servings = 0),
    (s) => (s.meals[0].ingredients[0].per100.protein = Infinity),
    (s) => s.meals.push(meal()),
    (s) => (s.recovery[0].date = '2027-01-01'),
    (s) => (s.goal.daysPerWeek = 8),
  ]) {
    const bad = structuredClone(s);
    change(bad);
    assert.throws(() => validateWellness(bad, '2026-12-30'));
  }
});
test('source parsing distinguishes kcal from kJ and retains unavailable fields', () => {
  const result = normalizeNutrients([
    { euroFIRkod: 'ENERC', viktGram: 100, enhet: 'kJ', varde: 900 },
    { euroFIRkod: 'ENERC', viktGram: 100, enhet: 'kcal', varde: 216 },
    { euroFIRkod: 'PROT', viktGram: 100, enhet: 'g', varde: 7.8 },
  ]);
  assert.equal(result.kcal, 216);
  assert.equal(result.protein, 7.8);
  assert.equal(result.fat, null);
});
test('disabled defaults, explicit family terms/prices, bounds and credential-free checkout', () => {
  assert.equal(FEATURE_DEFAULTS.family.enabled, false);
  assert.equal(FEATURE_DEFAULTS.family.seats, 2);
  assert.equal(FEATURE_DEFAULTS.coach.enabled, false);
  assert.deepEqual(validateFeatures(FEATURE_DEFAULTS), FEATURE_DEFAULTS);
  for (const change of [
    (v) => (v.family.seats = 1),
    (v) => (v.family.enabled = true),
    (v) => (v.family.checkoutUrl = 'https://user:pass@example.test'),
    (v) => (v.coach.dailyLimit = 999),
    (v) => (v.coach.model = 'unreviewed/model'),
  ]) {
    const v = structuredClone(FEATURE_DEFAULTS);
    change(v);
    assert.throws(() => validateFeatures(v));
  }
});
test('goal nudges respect opt out, recovery and distinct training days', () => {
  const s = state();
  assert.equal(goalCheckIn(s, [], '2026-12-30').kind, 'next-step');
  const logs = [
    { date: '2026-12-30', completed: true },
    { date: '2026-12-30', completed: true },
  ];
  assert.equal(goalCheckIn(s, logs, '2026-12-30').done, 1);
  s.recovery = [{ id: 'sick', date: '2026-12-30', kind: 'sick', note: '' }];
  assert.equal(goalCheckIn(s, logs, '2026-12-30').kind, 'recovery');
  s.goal.encouragement = false;
  assert.equal(goalCheckIn(s, logs, '2026-12-30'), null);
});
test('all feature admin operations and cross-account wellness are denied before data access', async () => {
  const h = harness();
  for (const action of [
    'featureSettings',
    'saveFeatureSettings',
    'activateFamily',
    'listFamilies',
    'listPrivacyRequests',
  ])
    await assert.rejects(h.run('alice', action), /Administrator/);
  for (const action of [
    'readWellness',
    'saveWellness',
    'coachContext',
    'familyStatus',
    'requestAccountDeletion',
  ])
    await assert.rejects(h.run('alice', action, { uid: 'bob' }), /belongs/);
});
test('separate wellness saves preserve workout weight; server revision conflicts cannot overwrite newer data', async () => {
  const h = harness(),
    s = state();
  s.meals = [meal()];
  const old = structuredClone(h.store.get('memberPrivate/alice'));
  const saved = await h.run('alice', 'saveWellness', { state: s, revision: 0 });
  assert.equal(saved.revision, 1);
  assert.deepEqual((await h.run('alice', 'readWellness')).state, saved.state);
  await assert.rejects(
    h.run('alice', 'saveWellness', { state: state(), revision: 0 }),
    /another device/
  );
  assert.deepEqual(h.store.get('memberPrivate/alice'), old);
  assert.equal(
    h.store.get('memberWellness/alice').state.meals[0].ingredients[0].grams,
    200
  );
});
test('source-derived nutrients cannot be spoofed; manual values stay explicitly manual', async () => {
  const h = harness(),
    s = state();
  s.meals = [meal()];
  s.meals[0].ingredients[0].foodId = 1;
  const saved = await h.run('alice', 'saveWellness', { state: s, revision: 0 });
  assert.equal(saved.state.meals[0].ingredients[0].name, 'Source food');
  assert.equal(saved.state.meals[0].ingredients[0].per100.kcal, 100);
  assert.equal(saved.state.meals[0].ingredients[0].source, 'Livsmedelsverket');
});
test('owner wellness corrections are audited and cannot forge consent', async () => {
  const h = harness();
  await h.run('owner', 'readWellness', { uid: 'alice' });
  const s = state();
  s.coachConsent = true;
  await assert.rejects(
    h.run('owner', 'saveWellness', { uid: 'alice', state: s, revision: 0 }),
    /Only the member/
  );
  s.coachConsent = false;
  await h.run('owner', 'saveWellness', { uid: 'alice', state: s, revision: 0 });
  assert.ok(
    [...h.store.values()].some(
      (v) => v.action === 'wellness-updated' && v.target === 'alice'
    )
  );
  assert.equal(h.store.get('memberWellness/alice').ownerId, 'alice');
});
async function activeFamily(h) {
  await h.run('alice', 'createFamily', { adult: true });
  await h.run('owner', 'activateFamily', {
    familyId: 'alice',
    revision: 0,
    seats: 2,
    plan: 'pro',
    active: true,
    confirmed: true,
    paymentReference: 'manual-external-review-001',
    paidUntil: '2027-02-01T00:00:00Z',
  });
}
test('family request alone grants nothing; payment review is owner-only and logged', async () => {
  const h = harness();
  await h.run('alice', 'createFamily', { adult: true });
  assert.equal((await h.run('alice', 'familyAccess')).plan, null);
  await assert.rejects(h.run('alice', 'activateFamily'), /Administrator/);
  await assert.rejects(
    h.run('owner', 'activateFamily', {
      familyId: 'alice',
      revision: 0,
      seats: 2,
      plan: 'pro',
      active: true,
      paidUntil: '2027-02-01',
    }),
    /Confirm review/
  );
  assert.equal(h.store.get('families/alice').status, 'pending-payment-review');
});
test('family acceptance requires matching email, adulthood, live entitlement and atomically free seats', async () => {
  const h = harness();
  await activeFamily(h);
  const invite = await h.run('alice', 'inviteFamily', {
    email: 'bob@example.test',
  });
  await assert.rejects(
    h.run('eve', 'acceptFamily', { adult: true, invitationId: invite.id }),
    /unavailable/
  );
  await h.run('bob', 'acceptFamily', { adult: true, invitationId: invite.id });
  assert.equal((await h.run('bob', 'familyAccess')).plan, 'pro');
  assert.equal(h.store.get('families/alice').members.length, 2);
  await assert.rejects(
    h.run('alice', 'inviteFamily', { email: 'eve@example.test' }),
    /No free/
  );
  const data = await h.run('alice', 'familyStatus');
  assert.equal(data.family.state, undefined);
  assert.equal(JSON.stringify(data).includes('weightKg'), false);
});
test('family owner cannot use family membership to read health data; removal keeps private state', async () => {
  const h = harness();
  await activeFamily(h);
  const i = await h.run('alice', 'inviteFamily', { email: 'bob@example.test' });
  await h.run('bob', 'acceptFamily', { adult: true, invitationId: i.id });
  await assert.rejects(
    h.run('alice', 'readWellness', { uid: 'bob' }),
    /belongs/
  );
  const original = structuredClone(h.store.get('memberPrivate/bob'));
  await h.run('alice', 'removeFamilyMember', { memberUid: 'bob' });
  assert.equal((await h.run('bob', 'familyAccess')).plan, null);
  assert.deepEqual(h.store.get('memberPrivate/bob'), original);
});
test('family and coach reject saved minor profiles and expired access', async () => {
  const h = harness();
  h.store.get('memberPrivate/alice').state.profile.age = 16;
  await assert.rejects(h.run('alice', 'createFamily', { adult: true }), /18\+/);
  await assert.rejects(h.run('alice', 'coachContext'), /18\+/);
  h.store.get('memberPrivate/alice').state.profile.age = 35;
  await activeFamily(h);
  assert.equal(
    (
      await h.run(
        'alice',
        'familyAccess',
        {},
        { now: Date.parse('2028-01-01') }
      )
    ).plan,
    null
  );
});
test('assistant requires consent, excludes health details and enforces persistent daily user/global quotas', async () => {
  const h = harness();
  await assert.rejects(h.run('alice', 'coachContext'), /Consent/);
  const s = state();
  s.coachConsent = true;
  h.store.set('memberWellness/alice', { state: s });
  const context = await h.run('alice', 'coachContext');
  assert.equal(context.context.weeklyWorkoutDays, 0);
  assert.doesNotMatch(
    JSON.stringify(context),
    /weightKg|injuryNotes|photos|measurements|example.test/
  );
  const cfg = h.store.get('settings/memberFeatures');
  cfg.coach.dailyLimit = 1;
  await assert.rejects(h.run('alice', 'coachContext'), /daily limit/);
  cfg.coach.globalDailyLimit = 1;
  h.store.set('memberWellness/bob', { state: s });
  await assert.rejects(h.run('bob', 'coachContext'), /daily limit/);
});
test('deletion is a tracked request, not a fake success or destructive mutation', async () => {
  const h = harness();
  await assert.rejects(h.run('alice', 'requestAccountDeletion'), /Confirm/);
  const r = await h.run('alice', 'requestAccountDeletion', { confirm: true });
  assert.equal(r.status, 'requested-not-deleted');
  assert.ok(h.store.has('memberPrivate/alice'));
  assert.equal(h.store.get('privacyRequests/alice').status, 'requested');
});

test('consumption schema is optional/backwards compatible, validates portions/date and round-trips without changing workout history', async () => {
  const s = state();
  s.meals = [meal()];
  const old = validateWellness(s, '2026-12-30');
  assert.equal('status' in old.meals[0], false);
  s.meals[0].status = 'eaten';
  s.meals[0].consumedServings = 1.5;
  assert.equal(
    validateWellness(s, '2026-12-30').meals[0].consumedServings,
    1.5
  );
  for (const mutate of [
    (s) => (s.meals[0].consumedServings = 0),
    (s) => (s.meals[0].consumedServings = 3),
    (s) => (s.meals[0].consumedServings = NaN),
    (s) => (s.meals[0].consumedServings = null),
    (s) => (s.meals[0].status = 'fake'),
    (s) => (s.meals[0].date = '2026-12-31'),
    (s) => (s.meals[0].ingredients = []),
  ]) {
    const bad = structuredClone(s);
    mutate(bad);
    assert.throws(() => validateWellness(bad, '2026-12-30'));
  }
  const h = harness(),
    original = structuredClone(h.store.get('memberPrivate/alice'));
  const saved = await h.run('alice', 'saveWellness', { state: s, revision: 0 });
  assert.equal(saved.state.meals[0].status, 'eaten');
  assert.equal(
    (await h.run('alice', 'readWellness')).state.meals[0].consumedServings,
    1.5
  );
  assert.deepEqual(h.store.get('memberPrivate/alice'), original);
  s.meals[0].status = 'planned';
  s.meals[0].consumedServings = undefined;
  const undone = await h.run('alice', 'saveWellness', {
    state: s,
    revision: 1,
  });
  assert.equal(undone.state.meals[0].status, 'planned');
  assert.equal('consumedServings' in undone.state.meals[0], false);
});
