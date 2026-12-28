import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Window } from 'happy-dom';
import { act, createElement } from 'react';
import { AdminPricingCard } from '../src/components/AdminPricingCard.tsx';
import {
  DEFAULT_PRICING_CONFIG,
  type PricingConfig,
} from '../src/services/socialRewardsStore.ts';
test('pricing does not announce shared success on a rejected save and retains the edited matrix', async () => {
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
  let reject = true,
    saved: PricingConfig | undefined;
  try {
    await act(async () => {
      root.render(
        createElement(AdminPricingCard, {
          pricing: DEFAULT_PRICING_CONFIG,
          onReset: async () => {},
          onSave: async (next) => {
            if (reject) throw new Error('permission-denied');
            saved = next;
          },
        })
      );
    });
    const noCard = host.querySelectorAll('input')[1];
    await act(async () => {
      Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        'value'
      )!.set!.call(noCard, '47');
      noCard.dispatchEvent(new window.Event('input', { bubbles: true }));
    });
    await act(async () => {
      host
        .querySelector('form')!
        .dispatchEvent(
          new window.Event('submit', { bubbles: true, cancelable: true })
        );
    });
    assert.match(host.textContent!, /permission-denied/);
    assert.doesNotMatch(host.textContent!, /Shared pricing saved/);
    assert.equal(saved, undefined);
    assert.equal(noCard.value, '47');
    reject = false;
    await act(async () => {
      host
        .querySelector('form')!
        .dispatchEvent(
          new window.Event('submit', { bubbles: true, cancelable: true })
        );
    });
    assert.equal(
      (saved as PricingConfig | undefined)?.basicMonthlyWithoutCard,
      47
    );
    assert.match(host.textContent!, /Shared pricing saved/);
    assert.match(host.textContent!, /does not change prices/);
  } finally {
    await act(async () => {
      root.unmount();
    });
    await window.happyDOM.close();
  }
});
