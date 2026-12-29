import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Window } from 'happy-dom';
import { act, createElement } from 'react';
import { DemoProgress } from '../src/components/DemoProgress.tsx';
import { sampleWorkouts } from '../src/utils/demoProgress.ts';

test('demo reminders, weight entries and sample challenges never write real state or request notifications', async () => {
  const window = new Window({
    url: 'https://example.com/?demo=pro&tab=progress',
  });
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
  const storage = window.localStorage;
  storage.setItem('real-member-sentinel', 'untouched');
  const before = Array.from({ length: storage.length }, (_, i) => [
    storage.key(i),
    storage.getItem(storage.key(i)!),
  ]);
  let permissions = 0;
  Object.defineProperty(globalThis, 'Notification', {
    configurable: true,
    value: {
      permission: 'default',
      requestPermission: async () => {
        permissions++;
        return 'granted';
      },
    },
  });
  const { createRoot } = await import('react-dom/client');
  const host = window.document.createElement('div');
  window.document.body.append(host);
  const root = createRoot(host as unknown as Element);
  const props = {
    plan: 'pro' as const,
    workouts: sampleWorkouts(),
    onLogWorkout: () => {},
    onDeleteWorkout: () => {},
  };
  const button = (text: string) =>
    [...host.querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === text
    )!;
  try {
    await act(async () => {
      root.render(createElement(DemoProgress, props));
    });
    await act(async () => {
      button('Turn on reminders').click();
    });
    assert.ok(button('Reminders on'));
    assert.match(host.textContent!, /No browser permission requested/);
    await act(async () => {
      button('Send test alert').click();
    });
    assert.match(host.textContent!, /no real notification sent/);
    assert.equal(permissions, 0);
    await act(async () => {
      const field = host.querySelector('#body-measurements input[type=number]')!;
      const setter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        'value'
      )!.set!;
      setter.call(field, '77.2');
      field.dispatchEvent(new window.Event('input', { bubbles: true }));
    });
    await act(async () => {
      host
        .querySelector('#body-measurements')!
        .dispatchEvent(
          new window.Event('submit', { bubbles: true, cancelable: true })
        );
    });
    assert.match(host.querySelector('#progression')!.textContent!, /77.2/);
    await act(async () => {
      button('Challenge').click();
    });
    assert.match(host.textContent!, /Nobody was contacted/);
    const after = Array.from({ length: storage.length }, (_, i) => [
      storage.key(i),
      storage.getItem(storage.key(i)!),
    ]);
    assert.deepEqual(after, before);
    await act(async () => {
      root.unmount();
    });
    const fresh = createRoot(host as unknown as Element);
    await act(async () => {
      fresh.render(createElement(DemoProgress, props));
    });
    assert.ok(button('Turn on reminders'));
    assert.doesNotMatch(
      host.querySelector('#progression')!.textContent!,
      /77.2/
    );
    await act(async () => {
      fresh.unmount();
    });
  } finally {
    await window.happyDOM.close();
  }
});
