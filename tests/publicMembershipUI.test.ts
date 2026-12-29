import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Window } from 'happy-dom';
import { act, createElement } from 'react';
import { MembershipSection } from '../src/components/MembershipSection.tsx';
import { CommunityProvider } from '../src/context/CommunityContext.tsx';
import { DEFAULT_PRICING_CONFIG } from '../src/services/socialRewardsStore.ts';
import type { AppUser } from '../src/types/calcomp.ts';

test('monthly guest pricing ignores stored referral discounts and member contacts disappear immediately on sign-out', async () => {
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
  const props = {
    plan: 'basic' as const,
    pricing: DEFAULT_PRICING_CONFIG,
    rewards: {
      cardAddedUpfront: true,
      paidMonths: 6,
      referralCode: 'PRIVATE-REF',
      referrals: [
        {
          id: 'r',
          email: 'private-friend@example.invalid',
          status: 'accepted' as const,
          date: '2026-12-01',
        },
      ],
      giftSubscriptions: [],
    },
    onUpdateRewards: () => {},
    onStartFreeMonth: () => {},
    onSendReferral: () => {},
    onAcceptReferralDemo: () => {},
    onCreateGiftSubscription: () => {},
    onSelectPlanPreview: () => {},
    onOpenAuth: () => {},
  };
  const member: AppUser = {
    uid: 'member',
    email: 'member@example.invalid',
    displayName: 'Member',
    role: 'member',
    status: 'active',
    plan: 'basic',
    authSource: 'local',
    theme: 'day',
    locale: 'en',
    updatedAt: '2026-12-01',
  };
  const render = (user: AppUser | null) =>
    act(async () =>
      root.render(
        createElement(CommunityProvider, {
          readOnly: true,
          children: createElement(MembershipSection, { ...props, user }),
        })
      )
    );
  try {
    await render(null);
    await act(async () => {
      [...host.querySelectorAll('button')]
        .find((b) => b.textContent === 'Monthly')!
        .click();
    });
    assert.match(host.querySelector('h3')!.textContent!, /\$44/);
    assert.doesNotMatch(
      host.textContent!,
      /private-friend|PRIVATE-REF|Active plan|paid month \(demo\)/
    );
    await render(member);
    assert.match(host.querySelector('h3')!.textContent!, /\$39/);
    assert.match(host.textContent!, /private-friend/);
    await render(null);
    assert.match(host.querySelector('h3')!.textContent!, /\$44/);
    assert.doesNotMatch(
      host.textContent!,
      /private-friend|PRIVATE-REF|Active plan|paid month \(demo\)/
    );
  } finally {
    await act(async () => root.unmount());
    await window.happyDOM.close();
  }
});
