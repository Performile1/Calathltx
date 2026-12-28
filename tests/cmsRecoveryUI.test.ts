import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Window } from 'happy-dom';
import { act, createElement } from 'react';
import { CmsImageUpload } from '../src/components/CmsImageUpload.tsx';
import { ExerciseMediaEditor } from '../src/components/ExerciseMediaEditor.tsx';
import {
  EMPTY_EXERCISE_MEDIA,
  type SavedExerciseMedia,
} from '../src/utils/exerciseMedia.ts';

async function harness() {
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
  return { window, host, root };
}

test('a pending image upload can be cancelled and late completion cannot change the draft', async () => {
  const { window, host, root } = await harness();
  let finish!: (url: string) => void, signal: AbortSignal | undefined;
  const busy: boolean[] = [];
  const images: string[] = [];
  try {
    await act(async () => {
      root.render(
        createElement(CmsImageUpload, {
          onUploaded: (url) => images.push(url),
          onBusy: (value) => busy.push(value),
          upload: async (_file, token) => {
            signal = token;
            return new Promise<string>((resolve) => {
              finish = resolve;
            });
          },
        })
      );
    });
    const input = host.querySelector('input[type=file]')!;
    Object.defineProperty(input, 'files', {
      configurable: true,
      value: [new window.File(['test'], 'offer.png', { type: 'image/png' })],
    });
    await act(async () => {
      input.dispatchEvent(new window.Event('change', { bubbles: true }));
    });
    assert.equal(busy.at(-1), true);
    assert.match(host.textContent!, /Uploading/);
    await act(async () => {
      [...host.querySelectorAll('button')]
        .find((b) => b.textContent === 'Cancel upload')!
        .click();
    });
    assert.equal(signal?.aborted, true);
    assert.equal(busy.at(-1), false);
    await act(async () => {
      finish('https://example.com/late.png');
    });
    assert.deepEqual(images, []);
    assert.match(host.textContent!, /No image was applied/);
    assert.equal(input.hasAttribute('disabled'), false);
  } finally {
    await act(async () => {
      root.unmount();
    });
    await window.happyDOM.close();
  }
});

test('discard stays clickable during a stalled save; a late save does not replace the restored draft', async () => {
  const { window, host, root } = await harness();
  let finish!: (saved: SavedExerciseMedia) => void;
  let dirty = false;
  const onDirtyChange = (value: boolean) => {
    dirty = value;
  };
  try {
    await act(async () => {
      root.render(
        createElement(ExerciseMediaEditor, {
          exerciseId: 'pushup_incline',
          name: 'Incline',
          locale: 'en',
          canSave: true,
          onDirtyChange,
          onSave: async () =>
            new Promise<SavedExerciseMedia>((resolve) => {
              finish = resolve;
            }),
        })
      );
    });
    const input = host.querySelector('input[inputmode=url]')!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        'value'
      )!.set!.call(input, 'https://example.com/draft.png');
      input.dispatchEvent(new window.Event('input', { bubbles: true }));
    });
    assert.equal(dirty, true);
    await act(async () => {
      host
        .querySelector('form')!
        .dispatchEvent(
          new window.Event('submit', { bubbles: true, cancelable: true })
        );
    });
    const discard = [...host.querySelectorAll('button')].find(
      (b) => b.textContent === 'Discard unsaved changes'
    )!;
    assert.equal(discard.closest('fieldset[disabled]'), null);
    await act(async () => {
      discard.click();
    });
    assert.equal(input.getAttribute('value'), '');
    assert.equal(dirty, false);
    assert.match(host.textContent!, /previous save may still complete/);
    await act(async () => {
      finish({
        ...EMPTY_EXERCISE_MEDIA,
        startImageUrl: 'https://example.com/late.png',
        revision: 1,
      });
    });
    assert.equal((input as unknown as { value: string }).value, '');
    assert.doesNotMatch(host.textContent!, /Exercise saved to shared CMS/);
    assert.equal(
      host.querySelector('button[type=submit]')?.hasAttribute('disabled'),
      true
    );
  } finally {
    await act(async () => {
      root.unmount();
    });
    await window.happyDOM.close();
  }
});
