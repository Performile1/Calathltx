import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  FULL_IMAGE,
  cropViewBox,
  selectionCrop,
  validateCrop,
} from '../src/utils/imageCrop.ts';
import {
  EMPTY_EXERCISE_MEDIA,
  readExerciseMedia,
  sameExerciseMedia,
  validateExerciseMedia,
} from '../src/utils/exerciseMedia.ts';
import {
  HeroGoalPicker,
  HERO_GOALS,
} from '../src/components/HeroGoalPicker.tsx';
import {
  sponsorsForPlacement,
  SPONSOR_PLACEMENTS,
} from '../src/utils/sponsorPlacement.ts';
import { SponsorBanner } from '../src/components/SponsorBanners.tsx';
import type { Sponsor } from '../src/types/community.ts';

test('crops are bounded, finite rectangles and preserve original-image aspect coordinates', () => {
  assert.deepEqual(validateCrop(FULL_IMAGE), FULL_IMAGE);
  for (const invalid of [
    null,
    {},
    { ...FULL_IMAGE, x: -1 },
    { ...FULL_IMAGE, width: 0 },
    { ...FULL_IMAGE, height: Infinity },
    { ...FULL_IMAGE, y: NaN },
    { ...FULL_IMAGE, x: 1 },
    { ...FULL_IMAGE, width: '50' },
  ])
    assert.throws(() => validateCrop(invalid));
  assert.equal(
    cropViewBox({ x: 50, y: 20, width: 40, height: 60 }, 1600, 1000),
    '800 200 640 600'
  );
  assert.deepEqual(selectionCrop({ x: 90, y: 80 }, { x: 30, y: 20 }), {
    x: 30,
    y: 20,
    width: 60,
    height: 60,
  });
  assert.deepEqual(
    selectionCrop({ x: -20, y: -10 }, { x: 120, y: 120 }),
    FULL_IMAGE
  );
  validateCrop(selectionCrop({ x: 100, y: 100 }, { x: 100, y: 100 }));
});
test('one image can persist independent endpoints; old documents default to full images', () => {
  const source = '/exercise-posters/glute-bridge.jpg';
  const media = {
    ...EMPTY_EXERCISE_MEDIA,
    startImageUrl: source,
    endImageUrl: source,
    startCrop: { x: 0, y: 30, width: 50, height: 40 },
    endCrop: { x: 50, y: 30, width: 50, height: 40 },
  };
  assert.deepEqual(validateExerciseMedia('glute_bridge', media), media);
  assert.deepEqual(
    readExerciseMedia('glute_bridge', { ...media, revision: 3 }),
    { ...media, revision: 3 }
  );
  assert.equal(
    sameExerciseMedia(media, { ...media, endCrop: FULL_IMAGE }),
    false
  );
  assert.equal(
    sameExerciseMedia(EMPTY_EXERCISE_MEDIA, {
      ...EMPTY_EXERCISE_MEDIA,
      startCrop: FULL_IMAGE,
    }),
    true
  );
  assert.deepEqual(
    readExerciseMedia('glute_bridge', { ...EMPTY_EXERCISE_MEDIA, revision: 1 }),
    { ...EMPTY_EXERCISE_MEDIA, revision: 1 }
  );
  assert.equal(
    readExerciseMedia('glute_bridge', {
      ...media,
      revision: 1,
      endCrop: { ...FULL_IMAGE, x: 1 },
    }),
    null
  );
});
test('goal question offers four existing profile goals in every locale without guaranteeing weight loss', () => {
  for (const locale of ['sv', 'en', 'fr', 'de'] as const) {
    assert.deepEqual(Object.keys(HERO_GOALS[locale].goals).sort(), [
      'endurance',
      'mobility',
      'recomp',
      'strength',
    ]);
    const html = renderToStaticMarkup(
      createElement(HeroGoalPicker, {
        locale,
        goal: 'mobility',
        onSelect: () => {},
      })
    );
    assert.equal((html.match(/<button/g) ?? []).length, 4);
    assert.equal((html.match(/aria-pressed="true"/g) ?? []).length, 1);
    assert.ok(html.includes(HERO_GOALS[locale].title.replace('&', '&amp;')));
  }
});
const sponsor: Sponsor = {
  id: 'test',
  name: 'Sponsor',
  message: 'Message',
  url: 'https://example.com',
  startsAt: '2026-12-01',
  endsAt: '2026-12-31',
  enabled: true,
};
test('sponsors render only at their selected position and active dates; legacy defaults to community', () => {
  assert.equal(
    sponsorsForPlacement([sponsor], 'community', '2026-12-27').length,
    1
  );
  assert.equal(
    sponsorsForPlacement([sponsor], 'after-hero', '2026-12-27').length,
    0
  );
  for (const placement of SPONSOR_PLACEMENTS) {
    assert.equal(
      sponsorsForPlacement([{ ...sponsor, placement }], placement, '2026-12-27')
        .length,
      1
    );
    assert.equal(
      sponsorsForPlacement(
        [{ ...sponsor, placement, enabled: false }],
        placement,
        '2026-12-27'
      ).length,
      0
    );
    assert.equal(
      sponsorsForPlacement([{ ...sponsor, placement }], placement, '2027-01-01')
        .length,
      0
    );
  }
  const html = renderToStaticMarkup(
    createElement(SponsorBanner, { sponsor, swedish: true })
  );
  assert.match(html, /Betalt sponsorsamarbete/);
  assert.match(html, /rel="sponsored noopener noreferrer"/);
});
