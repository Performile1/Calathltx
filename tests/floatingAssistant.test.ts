import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement, act } from 'react';
import { Window, type HTMLButtonElement, type HTMLDivElement, type HTMLElement } from 'happy-dom';
import { FloatingAssistant } from '../src/components/FloatingAssistant';
import { CoachChat } from '../src/components/TrainingAssistant';
async function harness(hash = '') {
  const window = new Window({
    url: 'https://example.test/?page=dashboard' + hash,
  });
  for (const k of [
    'window',
    'document',
    'navigator',
    'HTMLElement',
    'Event',
    'MouseEvent',
    'KeyboardEvent',
  ])
    Object.defineProperty(globalThis, k, {
      configurable: true,
      value: k === 'window' ? window : (window as any)[k],
    });
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  const { createRoot } = await import('react-dom/client');
  const host = window.document.createElement('div');
  host.hidden = true;
  window.document.body.append(host);
  const root = createRoot(host as unknown as Element);
  return {
    window,
    host,
    root,
    cleanup: async () => {
      await act(async () => root.unmount());
      await window.happyDOM.close();
    },
  };
}
test('floating launcher escapes hidden app tab, opens labelled nonmodal panel, preserves draft on minimize and restores focus on Escape', async () => {
  const h = await harness();
  try {
    await act(async () =>
      h.root.render(
        createElement(FloatingAssistant, {
          appMode: true,
          dirty: true,
          children: createElement(CoachChat, {
            consent: false,
            dirty: false,
            compact: true,
          }),
        })
      )
    );
    const launcher = h.window.document.querySelector(
      '.floating-assistant-launcher'
    ) as HTMLButtonElement;
    const panel = h.window.document.querySelector(
      '#member-coach-panel'
    ) as HTMLDivElement;
    assert.ok(launcher);
    assert.equal(h.host.contains(launcher as any), false);
    assert.ok(h.window.document.querySelector('.floating-assistant--app'));
    assert.equal(panel.hidden, true);
    assert.equal(launcher.getAttribute('aria-expanded'), 'false');
    await act(async () => launcher.click());
    assert.equal(panel.hidden, false);
    assert.equal(launcher.getAttribute('aria-expanded'), 'true');
    assert.equal(h.window.document.activeElement, panel);
    assert.equal(panel.getAttribute('aria-modal'), null);
    const question = panel.querySelector('textarea')!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(
        h.window.HTMLTextAreaElement.prototype,
        'value'
      )!.set!.call(question, 'Keep my question');
      question.dispatchEvent(new h.window.Event('input', { bubbles: true }));
    });
    await act(async () =>
      panel.dispatchEvent(
        new h.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
      )
    );
    assert.equal(panel.hidden, true);
    assert.equal(h.window.document.activeElement, launcher);
    await act(async () => launcher.click());
    assert.equal(panel.querySelector('textarea')!.value, 'Keep my question');
    assert.equal(
      panel.querySelector('form button')!.hasAttribute('disabled'),
      true
    );
    assert.match(panel.textContent!, /Vercel AI Gateway/);
  } finally {
    await h.cleanup();
  }
});
test('dashboard deep link opens panel; unmount removes overlay and all scoped controls', async () => {
  const h = await harness('#training-assistant');
  try {
    await act(async () =>
      h.root.render(
        createElement(FloatingAssistant, {
          children: createElement('p', null, 'Consent controls'),
        })
      )
    );
    assert.equal(
      (h.window.document.querySelector('#member-coach-panel') as HTMLElement)
        .hidden,
      false
    );
    assert.match(h.window.document.body.textContent!, /Consent controls/);
    await act(async () => h.root.render(null));
    assert.equal(h.window.document.querySelector('.floating-assistant'), null);
  } finally {
    await h.cleanup();
  }
});
