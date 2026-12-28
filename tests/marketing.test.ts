import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { explicitPrices, priceFor, validPrices } from '../src/utils/pricing.ts';
import { DEFAULT_PRICING_CONFIG } from '../src/services/socialRewardsStore.ts';
import {
  visibleCampaigns,
  type NoticeCampaign,
} from '../src/utils/notifications.ts';
import { AdminPricingCard } from '../src/components/AdminPricingCard.tsx';
import { AdminMarketing } from '../src/components/AdminMarketing.tsx';
import type { Challenge } from '../src/types/community.ts';
import type { WorkoutLog } from '../src/types/calcomp.ts';
const campaign: NoticeCampaign = {
  id: 'notice',
  title: 'Hi',
  body: 'Message',
  trigger: 'announcement',
  audienceUid: 'all',
  startsAt: '2026-12-01',
  endsAt: '2027-01-31',
  enabled: true,
  path: '',
  terms: '',
  inactiveDays: 3,
};
const workout = (date: string): WorkoutLog => ({
  id: date,
  date,
  title: 'Workout',
  mode: 'circle',
  durationMin: 15,
  exercises: [],
  completed: true,
});
test('pricing migrates surcharge into four explicit no-card rates without replacing custom prices', () => {
  const migrated = explicitPrices(DEFAULT_PRICING_CONFIG);
  assert.equal(migrated.basicMonthlyWithoutCard, 44);
  assert.equal(migrated.basicYearlyWithoutCard, 34);
  assert.equal(migrated.proMonthlyWithoutCard, 64);
  assert.equal(migrated.proYearlyWithoutCard, 54);
  const custom = {
    ...migrated,
    basicMonthlyWithoutCard: 47,
    basicYearlyWithoutCard: 36,
    proMonthlyWithoutCard: 70,
    proYearlyWithoutCard: 60,
    noCardSurchargeMonthly: 99,
  };
  assert.equal(priceFor(custom, 'basic', 'monthly', false), 47);
  assert.equal(priceFor(custom, 'basic', 'yearly', false) * 12, 432);
  assert.equal(priceFor(custom, 'pro', 'monthly', false), 70);
  assert.equal(priceFor(custom, 'pro', 'yearly', false) * 12, 720);
  assert.equal(priceFor(custom, 'pro', 'monthly', true), 59);
  assert.equal(priceFor(custom, 'pro', 'yearly', true), 49);
  validPrices(custom);
  assert.throws(() => validPrices({ ...custom, proMonthlyWithoutCard: NaN }));
  assert.throws(() => validPrices({ ...custom, basicYearlyWithoutCard: 1000 }));
});
test('notifications honor audience/dates and real activity conditions without inventing gifts or challenges', () => {
  const today = '2026-12-28',
    uid = 'member';
  const show = (
    extra: Partial<NoticeCampaign>,
    logs: WorkoutLog[] = [],
    challenges: Challenge[] = [],
    best = 0
  ) =>
    visibleCampaigns(
      [{ ...campaign, ...extra }],
      uid,
      logs,
      challenges,
      best,
      today,
      Date.parse('2026-12-28T12:00:00Z')
    ).length;
  assert.equal(show({}), 1);
  assert.equal(show({ audienceUid: 'other' }), 0);
  assert.equal(show({ enabled: false }), 0);
  assert.equal(show({ endsAt: '2026-12-27' }), 0);
  assert.equal(show({ trigger: 'no-workout' }), 1);
  assert.equal(show({ trigger: 'no-workout' }, [workout(today)]), 0);
  assert.equal(show({ trigger: 'inactive' }, [workout('2026-12-25')]), 1);
  assert.equal(show({ trigger: 'inactive' }, [workout('2026-12-27')]), 0);
  assert.equal(show({ trigger: 'challenge' }), 0);
  const challenge = {
    id: 'real',
    title: 'Real',
    creator: 'friend',
    startsAt: Date.parse('2026-12-27'),
    endsAt: Date.parse('2026-12-31'),
    target: 3,
    members: [uid],
    scores: { [uid]: 0 },
  };
  assert.equal(show({ trigger: 'challenge' }, [], [challenge]), 1);
  assert.equal(
    show({ trigger: 'partner-gift', audienceUid: 'all', terms: 'A gift' }),
    0
  );
  assert.equal(
    show({ trigger: 'partner-gift', audienceUid: uid, terms: 'Owner terms' }),
    1
  );
  assert.equal(show({ trigger: 'milestone' }, [], [], 2), 0);
  assert.equal(show({ trigger: 'milestone' }, [], [], 3), 1);
});
test('CMS exposes all eight prices plus notification/coupon controls with honest delivery limits', () => {
  const prices = renderToStaticMarkup(
    createElement(AdminPricingCard, {
      pricing: DEFAULT_PRICING_CONFIG,
      onSave: async () => {},
      onReset: async () => {},
    })
  );
  assert.equal((prices.match(/type="number"/g) ?? []).length, 10);
  for (const label of [
    'Basic — monthly with card',
    'Basic — monthly without card',
    'Basic — yearly with card',
    'Basic — yearly without card',
    'Pro — monthly with card',
    'Pro — monthly without card',
    'Pro — yearly with card',
    'Pro — yearly without card',
  ])
    assert.ok(prices.includes(label), label);
  const cms = renderToStaticMarkup(createElement(AdminMarketing));
  assert.match(cms, /Notification CMS/);
  assert.match(cms, /Discount codes &amp; coupons/);
  assert.match(cms, /no background email\/push scheduler/);
  assert.match(cms, /does not mint inventory/);
  assert.match(cms, /cannot create provider discounts/);
});
