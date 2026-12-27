import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Window } from 'happy-dom';
import { act, createElement } from 'react';
import { ExerciseMediaEditor } from '../src/components/ExerciseMediaEditor.tsx';
import {
  EMPTY_EXERCISE_MEDIA,
  type ExerciseMedia,
  type SavedExerciseMedia,
} from '../src/utils/exerciseMedia.ts';

test('editor preserves rejected drafts, saves with revision checks, resets and handles concurrent updates', async () => {
  const window = new Window({ url: 'https://example.com' });
  for (const key of [
    'window',
    'document',
    'navigator',
    'HTMLElement',
    'HTMLInputElement',
    'Event',
    'MouseEvent',
  ]) {
    Object.defineProperty(globalThis, key, {
      configurable: true,
      value:
        key === 'window'
          ? window
          : (window as unknown as Record<string, unknown>)[key],
    });
  }
  (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
  const { createRoot } = await import('react-dom/client');
  const host = window.document.createElement('div');
  window.document.body.append(host);
  const root = createRoot(host as unknown as Element);
  let dirty = false,
    saves = 0,
    rejectSave = true;
  let record: SavedExerciseMedia | undefined;
  const onDirtyChange = (next: boolean) => {
    dirty = next;
  };
  const onSave = async (media: ExerciseMedia, revision: number) => {
    saves++;
    assert.equal(revision, record?.revision ?? 0);
    if (rejectSave) throw new Error('permission-denied');
    record = { ...media, revision: revision + 1 };
    return record;
  };
  const render = () =>
    createElement(ExerciseMediaEditor, {
      exerciseId: 'pushup_incline',
      name: 'Incline',
      locale: 'sv',
      canSave: true,
      saved: record,
      onSave,
      onDirtyChange,
    });
  const input = () =>
    host.querySelector('input[inputmode=url]')! as InstanceType<
      typeof window.HTMLInputElement
    >;
  const change = async (value: string) =>
    act(async () => {
      const setter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        'value'
      )!.set!;
      setter.call(input(), value);
      input().dispatchEvent(new window.Event('input', { bubbles: true }));
    });
  const submit = async () =>
    act(async () => {
      host
        .querySelector('form')!
        .dispatchEvent(
          new window.Event('submit', { bubbles: true, cancelable: true })
        );
    });
  const button = (text: string) =>
    [...host.querySelectorAll('button')].find((b) => b.textContent === text)!;
  try {
    await act(async () => {
      root.render(render());
    });
    await change('https://example.com/corrected.png');
    assert.equal(dirty, true);
    await submit();
    assert.equal(saves, 1);
    assert.match(host.textContent!, /permission-denied/);
    assert.equal(input().value, 'https://example.com/corrected.png');
    assert.equal(dirty, true);
    rejectSave = false;
    await submit();
    assert.equal(saves, 2);
    assert.equal(record?.revision, 1);
    assert.equal(dirty, false);
    assert.match(host.textContent!, /Övningen är sparad/);
    await act(async () => {
      root.render(render());
    });
    await change('https://example.com/draft.png');
    record = { ...EMPTY_EXERCISE_MEDIA, revision: 2 };
    await act(async () => {
      root.render(render());
    });
    assert.equal(input().value, 'https://example.com/draft.png');
    assert.match(host.textContent!, /En nyare version finns/);
    assert.equal(
      host.querySelector('button[type=submit]')?.hasAttribute('disabled'),
      true
    );
    await act(async () => {
      button('Ångra osparade ändringar').click();
    });
    assert.equal(input().value, 'https://example.com/corrected.png');
    assert.equal(dirty, false);
    await act(async () => {
      button('Läs in sparad version').click();
    });
    assert.equal(input().value, '');
    await change('https://example.com/broken.png');
    await act(async () => {
      for (const image of host.querySelectorAll(
        'img[src="https://example.com/broken.png"]'
      ))
        image.dispatchEvent(new window.Event('error'));
    });
    assert.equal(
      host.querySelector('img[src="https://example.com/broken.png"]'),
      null
    );
    assert.equal(host.querySelectorAll('svg[viewBox="0 0 320 220"]').length, 2);
  } finally {
    await act(async () => {
      root.unmount();
    });
    await window.happyDOM.close();
  }
});
