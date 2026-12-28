import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Window } from 'happy-dom';
import { act, createElement } from 'react';
import {
  positionSlice,
  positionSliceLabel,
  validateCrop,
  FULL_IMAGE,
} from '../src/utils/imageCrop.ts';
import { splitExerciseImage } from '../src/utils/splitExerciseImage.ts';
import {
  EMPTY_EXERCISE_MEDIA,
  validateExerciseMedia,
  type ExerciseMedia,
} from '../src/utils/exerciseMedia.ts';
import { ExerciseMediaEditor } from '../src/components/ExerciseMediaEditor.tsx';

test('2–10 horizontal slices cover the full image without gaps, including center for three and five', () => {
  for (let count = 2; count <= 10; count++) {
    let right = 0;
    for (let index = 0; index < count; index++) {
      const c = positionSlice(count, index);
      assert.deepEqual(validateCrop(c), c);
      assert.ok(Math.abs(c.x - right) < 1e-9);
      right = c.x + c.width;
      assert.equal(c.height, 100);
      assert.equal(c.y, 0);
    }
    assert.ok(Math.abs(right - 100) < 1e-9);
  }
  assert.match(positionSliceLabel(3, 1, false), /center/);
  assert.match(positionSliceLabel(5, 2, true), /mitten/);
  assert.equal(positionSliceLabel(2, 0, false), 'Left half');
  for (const [count, index] of [
    [1, 0],
    [11, 0],
    [3, -1],
    [3, 3],
    [2.5, 1],
    [NaN, 0],
  ])
    assert.throws(() => positionSlice(count, index));
});
test('split creates required intermediate panels and preserves metadata without mutating the source draft', () => {
  const source = 'https://example.com/poster.png';
  const draft: ExerciseMedia = {
    ...EMPTY_EXERCISE_MEDIA,
    videoUrl: 'https://example.com/video.mp4',
    archived: true,
    captions: { sv: { start: 'Start', end: 'Slut', alt: 'Övning' } },
    positions: [
      {
        id: 'existing',
        imageUrl: 'https://example.com/other.png',
        captions: { sv: { label: 'Planka', alt: 'Plankposition' } },
      },
    ],
  };
  let id = 0;
  const next = splitExerciseImage(draft, source, 5, () => `new-${++id}`);
  assert.equal(next.positions?.length, 3);
  assert.equal(next.positions![0].id, 'existing');
  assert.deepEqual(next.positions![0].captions, draft.positions![0].captions);
  assert.equal(next.startImageUrl, source);
  assert.equal(next.endImageUrl, source);
  assert.equal(next.startCrop?.x, 0);
  assert.equal(next.endCrop?.x, 80);
  assert.deepEqual(
    next.positions!.map((p) => p.crop?.x),
    [20, 40, 60]
  );
  assert.equal(next.videoUrl, draft.videoUrl);
  assert.equal(next.archived, true);
  assert.deepEqual(next.captions, draft.captions);
  assert.deepEqual(validateExerciseMedia('burpees_controlled', next), next);
  assert.equal(draft.positions?.length, 1);
  const two = splitExerciseImage(next, source, 2);
  assert.deepEqual(two.positions, []);
  assert.deepEqual(two.startCrop, { x: 0, y: 0, width: 50, height: 100 });
  assert.throws(() => splitExerciseImage(draft, 'javascript:alert(1)', 3));
  assert.throws(() => splitExerciseImage(draft, source, 11));
});
test('editor confirms 3/5 position splitting, displays center presets, permits refinement and discards draft', async () => {
  const window = new Window({ url: 'https://example.com' });
  for (const key of [
    'window',
    'document',
    'navigator',
    'HTMLElement',
    'HTMLInputElement',
    'Event',
    'MouseEvent',
  ])
    Object.defineProperty(globalThis, key, {
      configurable: true,
      value:
        key === 'window'
          ? window
          : (window as unknown as Record<string, unknown>)[key],
    });
  (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
  const { createRoot } = await import('react-dom/client');
  const host = window.document.createElement('div');
  window.document.body.append(host);
  const root = createRoot(host as unknown as Element);
  let accept = false;
  Object.defineProperty(window, 'confirm', {
    configurable: true,
    value: () => accept,
  });
  let saved: ExerciseMedia | undefined;
  const button = (label: string) =>
    [...host.querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === label
    )!;
  const click = async (label: string) => act(async () => button(label).click());
  const setCount = async (value: string) =>
    act(async () => {
      const select = host.querySelector(
        'fieldset[aria-label="Split image by position count"] select'
      )!;
      Object.getOwnPropertyDescriptor(
        window.HTMLSelectElement.prototype,
        'value'
      )!.set!.call(select, value);
      select.dispatchEvent(new window.Event('change', { bubbles: true }));
    });
  try {
    await act(async () =>
      root.render(
        createElement(ExerciseMediaEditor, {
          exerciseId: 'burpees_controlled',
          name: 'Burpees',
          locale: 'en',
          canSave: true,
          saved: {
            ...EMPTY_EXERCISE_MEDIA,
            startImageUrl: '/exercise-posters/burpees.jpg',
            revision: 1,
          },
          onDirtyChange: () => {},
          onSave: async (media) => {
            saved = media;
            return { ...media, revision: 2 };
          },
        })
      )
    );
    await setCount('3');
    await click('Split image across all positions');
    assert.equal(host.querySelectorAll('[data-position-id]').length, 0);
    accept = true;
    await click('Split image across all positions');
    assert.equal(host.querySelectorAll('[data-position-id]').length, 1);
    assert.match(host.textContent!, /Part 2\/3 — center/);
    await setCount('5');
    await click('Split image across all positions');
    assert.equal(host.querySelectorAll('[data-position-id]').length, 3);
    assert.match(host.textContent!, /Part 3\/5 — center/);
    const crop = host.querySelector('[data-position-id] fieldset fieldset')!;
    const left = crop.querySelector('input')!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        'value'
      )!.set!.call(left, '22');
      left.dispatchEvent(new window.Event('input', { bubbles: true }));
    });
    await act(async () =>
      host
        .querySelector('form')!
        .dispatchEvent(
          new window.Event('submit', { bubbles: true, cancelable: true })
        )
    );
    assert.equal(saved?.positions?.length, 3);
    assert.equal(saved?.positions?.[0].crop?.x, 22);
    assert.deepEqual(saved?.endCrop, { x: 80, y: 0, width: 20, height: 100 });
    await setCount('2');
    await click('Split image across all positions');
    assert.equal(host.querySelectorAll('[data-position-id]').length, 0);
    await click('Discard unsaved changes');
    assert.equal(host.querySelectorAll('[data-position-id]').length, 3);
  } finally {
    await act(async () => root.unmount());
    await window.happyDOM.close();
  }
});
