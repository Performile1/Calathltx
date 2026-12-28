import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SponsorBanner } from '../src/components/SponsorBanners.tsx';
import { SponsorAffiliateFields } from '../src/components/SponsorAffiliateFields.tsx';
import type { Sponsor } from '../src/types/community.ts';
import { CmsImageGallery } from '../src/components/CmsImageGallery.tsx';
import {
  validateGalleryImage,
  uploadGalleryBatch,
  applyGalleryImage,
} from '../src/utils/imageGallery.ts';
import {
  EMPTY_EXERCISE_MEDIA,
  type ExerciseMedia,
} from '../src/utils/exerciseMedia.ts';
import { FULL_IMAGE } from '../src/utils/imageCrop.ts';

const sponsor: Sponsor = {
  id: 's',
  name: 'Partner',
  message: 'Offer',
  url: 'https://example.com/',
  startsAt: '2026-12-01',
  endsAt: '2027-01-31',
  enabled: true,
};
test('affiliate banners use the affiliate destination with disclosure and protected links; legacy destinations remain unchanged', () => {
  const affiliateUrl = 'https://partner.example/?ref=calathltx&campaign=winter';
  for (const swedish of [true, false]) {
    const html = renderToStaticMarkup(
      createElement(SponsorBanner, {
        sponsor: { ...sponsor, affiliateUrl },
        swedish,
      })
    );
    assert.match(
      html,
      /href="https:\/\/partner.example\/\?ref=calathltx&amp;campaign=winter"/
    );
    assert.match(html, /rel="sponsored noopener noreferrer"/);
    assert.match(html, /provision|commission/);
    assert.match(html, /Paid sponsorship|Betalt sponsorsamarbete/);
  }
  const legacy = renderToStaticMarkup(
    createElement(SponsorBanner, { sponsor, swedish: false })
  );
  assert.match(legacy, /href="https:\/\/example.com\/"/);
  assert.doesNotMatch(legacy, /commission/);
  const invalid = renderToStaticMarkup(
    createElement(SponsorBanner, {
      sponsor: { ...sponsor, affiliateUrl: 'javascript:alert(1)' },
      swedish: false,
    })
  );
  assert.doesNotMatch(invalid, /<a |javascript:/);
  const form = renderToStaticMarkup(
    createElement(SponsorAffiliateFields, { sponsor, onChange: () => {} })
  );
  assert.match(form, /Affiliate link/);
  assert.match(form, /type="url"/);
});

test('gallery selection targets one endpoint/intermediate or both, with crops reset and editorial fields preserved', () => {
  const draft: ExerciseMedia = {
    ...EMPTY_EXERCISE_MEDIA,
    startImageUrl: 'https://example.com/start.jpg',
    endImageUrl: 'https://example.com/end.jpg',
    videoUrl: 'https://example.com/video.mp4',
    archived: true,
    captions: { en: { start: 'Start', end: 'Finish', alt: 'Exercise' } },
    positions: [
      {
        id: 'plank',
        imageUrl: 'https://example.com/plank.jpg',
        captions: { sv: { label: 'Planka', alt: 'Håll en planka' } },
      },
      { id: 'squat', imageUrl: 'https://example.com/squat.jpg' },
    ],
  };
  const url = 'https://example.com/new.jpg';
  const start = applyGalleryImage(draft, 'start', url);
  assert.equal(start.startImageUrl, url);
  assert.equal(start.endImageUrl, draft.endImageUrl);
  assert.deepEqual(start.startCrop, FULL_IMAGE);
  const end = applyGalleryImage(draft, 'end', url);
  assert.equal(end.endImageUrl, url);
  assert.equal(end.startImageUrl, draft.startImageUrl);
  const middle = applyGalleryImage(draft, 'position:plank', url);
  assert.equal(middle.positions![0].imageUrl, url);
  assert.equal(middle.positions![1].imageUrl, draft.positions![1].imageUrl);
  assert.deepEqual(middle.positions![0].captions, draft.positions![0].captions);
  assert.equal(middle.startImageUrl, draft.startImageUrl);
  for (const next of [
    start,
    end,
    middle,
    applyGalleryImage(draft, 'both', url),
  ]) {
    assert.equal(next.videoUrl, draft.videoUrl);
    assert.equal(next.archived, true);
    assert.deepEqual(next.captions, draft.captions);
  }
  const both = applyGalleryImage(draft, 'position:removed', url);
  assert.equal(both.startImageUrl, url);
  assert.equal(both.endImageUrl, url);
  assert.throws(() => applyGalleryImage(draft, 'both', 'javascript:alert(1)'));
  assert.equal(draft.positions![0].imageUrl, 'https://example.com/plank.jpg');
});

test('gallery metadata and multi-upload form reject unsafe URLs and expose bounded public asset uploads', () => {
  assert.deepEqual(
    validateGalleryImage({
      name: '  Image.jpg ',
      url: 'https://example.com/image.jpg',
    }),
    { name: 'Image.jpg', url: 'https://example.com/image.jpg' }
  );
  for (const bad of [
    { name: '', url: 'https://example.com/a.jpg' },
    { name: 'x'.repeat(181), url: 'https://example.com/a.jpg' },
    { name: 'Image', url: 'javascript:alert(1)' },
    { name: 'Image', url: 'https://user:pass@example.com/a.jpg' },
  ])
    assert.throws(() => validateGalleryImage(bad));
  const html = renderToStaticMarkup(
    createElement(CmsImageGallery, {
      targets: [{ id: 'both', label: 'Start and end' }],
      target: 'both',
      onTarget: () => {},
      onSelect: () => {},
      onBusy: () => {},
    })
  );
  assert.match(html, /multiple=""/);
  assert.match(html, /type="file"/);
  assert.match(html, /JPEG\/PNG\/WebP/);
  assert.match(html, /Refresh shared image gallery/);
  assert.match(html, /Do not upload private photos/);
  assert.match(html, /Apply selected image to/);
});

test('multi-upload continues after one failure, records acknowledged results and enforces batch bound', async () => {
  const events: string[] = [];
  const processed: number[] = [];
  const result = await uploadGalleryBatch(
    [1, 2, 3],
    async (item) => {
      processed.push(item);
      if (item === 2) throw new Error('Registration failed');
    },
    new AbortController().signal,
    (index, error) => events.push(`${index}:${error ?? 'saved'}`)
  );
  assert.deepEqual(processed, [1, 2, 3]);
  assert.deepEqual(events, ['0:saved', '1:Registration failed', '2:saved']);
  assert.deepEqual(result, { saved: 2, failed: 1, cancelled: false });
  for (const items of [[], Array(11).fill(1)])
    await assert.rejects(
      uploadGalleryBatch(
        items,
        async () => {},
        new AbortController().signal,
        () => {}
      )
    );
});

test('cancelled gallery batch never starts more files or reports late progress', async () => {
  const controller = new AbortController();
  const processed: number[] = [];
  let finish!: () => void;
  let events = 0;
  const result = uploadGalleryBatch(
    [1, 2, 3],
    async (item) => {
      processed.push(item);
      await new Promise<void>((resolve) => {
        finish = resolve;
      });
    },
    controller.signal,
    () => events++
  );
  controller.abort();
  finish();
  assert.deepEqual(await result, { saved: 1, failed: 0, cancelled: true });
  assert.deepEqual(processed, [1]);
  assert.equal(events, 0);
});
