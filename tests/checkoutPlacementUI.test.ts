import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Window } from 'happy-dom';
import { act, createElement } from 'react';
import { MembershipSection } from '../src/components/MembershipSection.tsx';
import { CommunityProvider } from '../src/context/CommunityContext.tsx';
import { DEFAULT_PRICING_CONFIG } from '../src/services/socialRewardsStore.ts';

test('card preference appears only after checkout, stays ephemeral and never claims provider success', async () => {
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
  let rewardWrites = 0;
  const props = {
    user: null,
    plan: 'basic' as const,
    pricing: DEFAULT_PRICING_CONFIG,
    rewards: {
      cardAddedUpfront: true,
      paidMonths: 0,
      referralCode: 'demo',
      referrals: [],
      giftSubscriptions: [],
    },
    onUpdateRewards: () => {
      rewardWrites++;
    },
    onStartFreeMonth: () => {},
    onSendReferral: () => {},
    onAcceptReferralDemo: () => {},
    onCreateGiftSubscription: () => {},
    onSelectPlanPreview: () => {},
    onOpenAuth: () => {},
    onOpenDocs: () => {},
  };
  const button = (text: string) =>
    [...host.querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === text
    )!;
  try {
    await act(async () => {
      root.render(
        createElement(CommunityProvider, {
          readOnly: true,
          children: createElement(MembershipSection, props),
        })
      );
    });
    assert.equal(host.querySelector('[role=dialog]'), null);
    assert.doesNotMatch(
      host.textContent!,
      /Add credit card during free month|Credit card added/
    );
    await act(async () => {
      button('Go to Creem Checkout').click();
    });
    let dialog = host.querySelector('[role=dialog]')!;
    assert.match(
      dialog.textContent!,
      /Add credit card during free month \(save \$5\/mo\)/
    );
    const checkbox = dialog.querySelector('input[type=checkbox]')!;
    assert.equal(checkbox.hasAttribute('checked'), false);
    await act(async () => {
      checkbox.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    });
    assert.match(
      dialog.textContent!,
      /Selected for checkout — card not added yet/
    );
    assert.doesNotMatch(
      dialog.textContent!,
      /Credit card added|lowest rate unlocked/
    );
    assert.equal(rewardWrites, 0);
    assert.equal(window.localStorage.length, 0);
    await act(async () => {
      button('Back to plans').click();
    });
    assert.equal(host.querySelector('[role=dialog]'), null);
    await act(async () => {
      button('Go to Creem Checkout').click();
    });
    dialog = host.querySelector('[role=dialog]')!;
    assert.match(dialog.textContent!, /No card preference selected/);
    await act(async () => {
      button('Continue to secure checkout').click();
    });
    // Tests use the existing unconfigured-link fallback; never charge or navigate.
    assert.equal(host.querySelector('[role=dialog]'), null);
    assert.match(host.textContent!, /not configured/);
    assert.equal(rewardWrites, 0);
  } finally {
    await act(async () => {
      root.unmount();
    });
    await window.happyDOM.close();
  }
});
