import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addMonths, canClaim, validateSettings, winner } from './domain.js';
const settings = {
  campaign: { id: 'launch', enabled: true, months: 3, endsAt: '2027-03-31' },
  sponsors: [],
  offers: [],
  videos: [],
};
test('three calendar months clamp month-end, including leap years', () => {
  assert.equal(
    addMonths('2027-01-31T12:00:00Z', 1),
    '2027-02-28T12:00:00.000Z'
  );
  assert.equal(
    addMonths('2027-11-30T00:00:00Z', 3),
    '2028-02-29T00:00:00.000Z'
  );
});
test('campaign expiry, disabled state and existing grants', () => {
  assert.equal(canClaim(settings.campaign, '2027-03-31', null), true);
  assert.equal(canClaim(settings.campaign, '2027-04-01', null), false);
  assert.equal(canClaim(settings.campaign, '2027-01-01', {}), false);
  assert.equal(
    canClaim({ ...settings.campaign, enabled: false }, '2027-01-01', null),
    false
  );
});
test('settings reject fractional months, unsafe links, invalid dates, duplicate offers', () => {
  assert.deepEqual(validateSettings(settings), settings);
  for (const months of [0, 13, 1.5, NaN])
    assert.throws(() =>
      validateSettings({
        ...settings,
        campaign: { ...settings.campaign, months },
      })
    );
  const s = {
    id: 's',
    name: 'Sponsor',
    message: 'Offer',
    url: 'javascript:alert(1)',
    startsAt: '2027-01-01',
    endsAt: '2027-02-28',
    enabled: true,
  };
  assert.throws(() => validateSettings({ ...settings, sponsors: [s] }));
  assert.throws(() =>
    validateSettings({
      ...settings,
      campaign: { ...settings.campaign, endsAt: '2027-02-31' },
    })
  );
  const o = {
    id: 'o',
    partner: 'Partner',
    title: 'Reward',
    cost: 10,
    terms: 'Terms',
    expiresAt: '2027-03-31',
    enabled: true,
  };
  assert.throws(() => validateSettings({ ...settings, offers: [o, o] }));
});
test('wins require ended challenge, goal, other competitors and no ties', () => {
  const c = {
    endsAt: 100,
    target: 3,
    members: ['a', 'b'],
    scores: { a: 3, b: 2 },
  };
  assert.equal(winner(c, 'a', 99), false);
  assert.equal(winner(c, 'a', 100), true);
  assert.equal(winner({ ...c, scores: { a: 3, b: 3 } }, 'a', 100), false);
  assert.equal(winner({ ...c, members: ['a'] }, 'a', 100), false);
});

test('sponsor placement persists valid slots, defaults legacy records and rejects unknown slots', () => {
  const sponsor = {
    id: 's',
    name: 'Sponsor',
    message: 'Message',
    url: 'https://example.com/',
    startsAt: '2026-12-01',
    endsAt: '2026-12-31',
    enabled: true,
  };
  const legacy = validateSettings({ ...settings, sponsors: [sponsor] });
  assert.equal(legacy.sponsors[0].placement, undefined);
  for (const placement of [
    'community',
    'after-hero',
    'before-exercises',
    'before-membership',
  ]) {
    const result = validateSettings({
      ...settings,
      sponsors: [{ ...sponsor, placement }],
    });
    assert.equal(result.sponsors[0].placement, placement);
  }
  for (const placement of ['unknown', '', null, 'timer-overlay'])
    assert.throws(() =>
      validateSettings({ ...settings, sponsors: [{ ...sponsor, placement }] })
    );
});

test('partner offer images persist optional HTTPS URLs/alt without changing redemption terms', () => {
  const offer = {
    id: 'offer',
    partner: 'Partner',
    title: 'Reward',
    cost: 100,
    terms: 'Terms',
    expiresAt: '2027-01-31',
    enabled: true,
  };
  assert.deepEqual(
    validateSettings({ ...settings, offers: [offer] }).offers[0],
    offer
  );
  const withImage = {
    ...offer,
    imageUrl: 'https://example.com/product.png',
    imageAlt: 'Product image',
  };
  assert.deepEqual(
    validateSettings({ ...settings, offers: [withImage] }).offers[0],
    withImage
  );
  const removed = validateSettings({
    ...settings,
    offers: [{ ...offer, imageUrl: '', imageAlt: '' }],
  }).offers[0];
  assert.equal(removed.imageUrl, '');
  assert.equal(removed.cost, 100);
  assert.equal(removed.terms, 'Terms');
  for (const invalid of [
    { imageUrl: 'javascript:alert(1)' },
    { imageUrl: 'http://example.com/a.png' },
    { imageAlt: 5 },
    { imageAlt: 'x'.repeat(301) },
    { imageUrl: 'https://example.com/' + 'x'.repeat(2000) },
  ])
    assert.throws(() =>
      validateSettings({ ...settings, offers: [{ ...offer, ...invalid }] })
    );
});

test('sponsor affiliate URLs preserve attribution parameters, stay optional and reject unsafe links', () => {
  const sponsor = {
    id: 's',
    name: 'Partner',
    message: 'Message',
    url: 'https://example.com/',
    startsAt: '2026-12-01',
    endsAt: '2027-01-31',
    enabled: true,
  };
  assert.deepEqual(
    validateSettings({ ...settings, sponsors: [sponsor] }).sponsors[0],
    sponsor
  );
  const affiliateUrl =
    'https://partner.example/product?ref=calathltx&campaign=winter%20offer#details';
  assert.equal(
    validateSettings({ ...settings, sponsors: [{ ...sponsor, affiliateUrl }] })
      .sponsors[0].affiliateUrl,
    affiliateUrl
  );
  assert.equal(
    validateSettings({
      ...settings,
      sponsors: [{ ...sponsor, affiliateUrl: '' }],
    }).sponsors[0].affiliateUrl,
    ''
  );
  assert.equal(
    validateSettings({
      ...settings,
      sponsors: [{ ...sponsor, url: '', affiliateUrl }],
    }).sponsors[0].url,
    affiliateUrl
  );
  for (const invalid of [
    'javascript:alert(1)',
    'http://example.com',
    'https://user:pass@example.com',
    '/relative',
    null,
    5,
    'https://example.com/' + 'x'.repeat(2000),
  ])
    assert.throws(() =>
      validateSettings({
        ...settings,
        sponsors: [{ ...sponsor, affiliateUrl: invalid }],
      })
    );
});
