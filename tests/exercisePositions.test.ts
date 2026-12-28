import { test } from 'node:test';
import assert from 'node:assert/strict';
import { act, createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Window } from 'happy-dom';
import {
  EMPTY_EXERCISE_MEDIA,
  MAX_EXERCISE_POSITIONS,
  readExerciseMedia,
  sameExerciseMedia,
  validateExerciseMedia,
  type ExerciseMedia,
  type ExercisePosition,
} from '../src/utils/exerciseMedia.ts';
import { FULL_IMAGE } from '../src/utils/imageCrop.ts';
import { ExerciseIllustration } from '../src/components/ExerciseIllustration.tsx';
import { ExerciseMediaEditor } from '../src/components/ExerciseMediaEditor.tsx';

const position = (id: string): ExercisePosition => ({
  id,
  imageUrl: `https://example.com/${id}.png`,
  crop: { x: 10, y: 5, width: 40, height: 80 },
  captions: {
    en: { label: id, alt: `Burpee ${id}` },
    sv: { label: `Svenska ${id}`, alt: `Svensk ${id}` },
  },
});
const sequence: ExerciseMedia = {
  ...EMPTY_EXERCISE_MEDIA,
  startImageUrl: 'https://example.com/start.png',
  endImageUrl: 'https://example.com/end.png',
  positions: ['squat', 'plank', 'pushup', 'return'].map(position),
};

test('ordered intermediate positions round-trip with independent crops/captions; legacy endpoints stay compatible', () => {
  assert.deepEqual(
    validateExerciseMedia('burpees_controlled', sequence),
    sequence
  );
  assert.deepEqual(
    readExerciseMedia('burpees_controlled', { ...sequence, revision: 3 }),
    {
      ...sequence,
      revision: 3,
    }
  );
  assert.deepEqual(
    validateExerciseMedia('burpees_controlled', EMPTY_EXERCISE_MEDIA),
    EMPTY_EXERCISE_MEDIA
  );
  assert.ok(
    sameExerciseMedia(EMPTY_EXERCISE_MEDIA, {
      ...EMPTY_EXERCISE_MEDIA,
      positions: [],
    })
  );
  assert.ok(
    !sameExerciseMedia(sequence, {
      ...sequence,
      positions: [...sequence.positions!].reverse(),
    })
  );
  assert.ok(
    !sameExerciseMedia(sequence, {
      ...sequence,
      positions: [position('different')],
    })
  );
  const invalid = [
    null,
    {},
    Array.from({ length: MAX_EXERCISE_POSITIONS + 1 }, (_, i) =>
      position(`p${i}`)
    ),
    [position('same'), position('same')],
    [{ ...position('x'), id: 5 }],
    [{ ...position('x'), imageUrl: '' }],
    [{ ...position('x'), imageUrl: 'javascript:alert(1)' }],
    [{ ...position('x'), crop: { ...FULL_IMAGE, x: 20 } }],
    [{ ...position('x'), captions: { xx: { label: 'X', alt: 'X' } } }],
    [
      {
        ...position('x'),
        captions: { en: { label: 'x'.repeat(301), alt: '' } },
      },
    ],
  ];
  for (const positions of invalid) {
    assert.throws(() =>
      validateExerciseMedia('burpees_controlled', {
        ...sequence,
        positions,
      } as ExerciseMedia)
    );
    assert.equal(
      readExerciseMedia('burpees_controlled', {
        ...sequence,
        positions,
        revision: 1,
      }),
      null
    );
  }
});

test('library/timer illustration renders every position in sequence, localized, including compact views', () => {
  for (const compact of [false, true]) {
    const html = renderToStaticMarkup(
      createElement(ExerciseIllustration, {
        exerciseId: 'burpees_controlled',
        alt: 'Burpee',
        locale: 'sv',
        media: sequence,
        compact,
      })
    );
    assert.equal((html.match(/<li /g) ?? []).length, 6);
    const labels = [
      'Startposition',
      'Svenska squat',
      'Svenska plank',
      'Svenska pushup',
      'Svenska return',
      'Slutposition',
    ];
    for (let i = 1; i < labels.length; i++)
      assert.ok(
        html.indexOf(labels[i]) > html.indexOf(labels[i - 1]),
        labels[i]
      );
    assert.doesNotMatch(html, /\(2 → 1\)/);
  }
  const fallback = renderToStaticMarkup(
    createElement(ExerciseIllustration, {
      exerciseId: 'burpees_controlled',
      alt: 'Burpee',
      locale: 'de',
      media: sequence,
    })
  );
  assert.match(fallback, /Position 1/);
  assert.match(fallback, /Position 4/);
  assert.match(fallback, /Endposition/);
});

test('editor adds/reorders/removes positions, retains rejected drafts and saves/discards the full sequence', async () => {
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
  let record: ExerciseMedia | undefined;
  let reject = true;
  let dirty = false;
  const button = (text: string) =>
    [...host.querySelectorAll('button')].find((b) => b.textContent === text)!;
  const click = async (text: string) =>
    act(async () => {
      button(text).click();
    });
  const submit = async () =>
    act(async () => {
      host
        .querySelector('form')!
        .dispatchEvent(
          new window.Event('submit', { bubbles: true, cancelable: true })
        );
    });
  const change = async (
    input: InstanceType<typeof window.HTMLInputElement>,
    value: string
  ) =>
    act(async () => {
      Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        'value'
      )!.set!.call(input, value);
      input.dispatchEvent(new window.Event('input', { bubbles: true }));
    });
  try {
    await act(async () => {
      root.render(
        createElement(ExerciseMediaEditor, {
          exerciseId: 'burpees_controlled',
          name: 'Burpees',
          locale: 'en',
          canSave: true,
          saved: { ...sequence, revision: 2 },
          onDirtyChange: (d) => {
            dirty = d;
          },
          onSave: async (media, revision) => {
            assert.equal(revision, 2);
            if (reject) throw new Error('permission-denied');
            record = media;
            return { ...media, revision: 3 };
          },
        })
      );
    });
    const cards = () => [...host.querySelectorAll('[data-position-id]')];
    await act(async () => {
      cards()[1].querySelectorAll('button')[0].click();
    });
    assert.equal(cards()[0].getAttribute('data-position-id'), 'plank');
    assert.equal(dirty, true);
    await act(async () => {
      cards()[1].querySelectorAll('button')[2].click();
    });
    assert.equal(cards().length, 3);
    await click('Add position');
    assert.equal(cards().length, 4);
    const last = cards().at(-1)!;
    await change(
      last.querySelector('input[inputmode=url]')!,
      'https://example.com/new.png'
    );
    await change(last.querySelectorAll('input')[1], 'Back to squat');
    await submit();
    assert.match(host.textContent!, /permission-denied/);
    assert.equal(cards().length, 4);
    assert.equal(dirty, true);
    reject = false;
    await submit();
    assert.equal(record?.positions?.[0].id, 'plank');
    assert.equal(
      record?.positions?.at(-1)?.captions?.en?.label,
      'Back to squat'
    );
    assert.equal(dirty, false);
    await click('Add position');
    assert.equal(cards().length, 5);
    await click('Discard unsaved changes');
    assert.equal(cards().length, 4);
    assert.equal(dirty, false);
    // A broken intermediate image must not substitute a different exercise pose.
    await act(async () => {
      for (const img of host.querySelectorAll(
        'figure img[src="https://example.com/new.png"]'
      ))
        img.dispatchEvent(new window.Event('error'));
    });
    assert.match(
      host.querySelector('figure')!.textContent!,
      /Position image unavailable/
    );
    await click('Use default images');
    assert.equal(cards().length, 0);
    assert.equal(dirty, true);
  } finally {
    await act(async () => root.unmount());
    await window.happyDOM.close();
  }
});
