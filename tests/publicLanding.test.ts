import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Window } from 'happy-dom';
import { registerHooks } from 'node:module';
// Vite resolves image imports in production; SSR tests only need their URLs.
registerHooks({
  load(url, context, nextLoad) {
    if (/\.(jpg|jpeg|png|webp)$/.test(url))
      return {
        format: 'module',
        source: `export default ${JSON.stringify(url)};`,
        shortCircuit: true,
      };
    return nextLoad(url, context);
  },
});
const { default: App } = await import('../src/App.tsx');
const { LandingHero } = await import('../src/components/LandingHero.tsx');
import { AuthModal } from '../src/components/AuthModal.tsx';
import { CheckoutBanner } from '../src/components/CheckoutBanner.tsx';
import { CommunityProvider } from '../src/context/CommunityContext.tsx';
import {
  DICTIONARIES,
  I18nContext,
  formatCurrency,
} from '../src/i18n/index.ts';
import { MembershipSection } from '../src/components/MembershipSection.tsx';
import { DEFAULT_PRICING_CONFIG } from '../src/services/socialRewardsStore.ts';
import type { Locale, AppUser } from '../src/types/calcomp.ts';

const rewards = {
  cardAddedUpfront: true,
  paidMonths: 12,
  referralCode: 'PRIVATE-REFERRAL',
  referrals: [
    {
      id: 'private',
      email: 'private-friend@example.invalid',
      status: 'accepted' as const,
      date: '2026-12-01',
    },
  ],
  giftSubscriptions: [
    {
      id: 'private-gift',
      code: 'PRIVATE-GIFT-CODE',
      recipientEmail: 'private-recipient@example.invalid',
      createdAt: '2026-12-01',
      months: 1 as const,
      status: 'active' as const,
    },
  ],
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
function membership(user: AppUser | null = null) {
  return createElement(MembershipSection, {
    user,
    plan: 'basic',
    pricing: DEFAULT_PRICING_CONFIG,
    rewards,
    onUpdateRewards: () => {},
    onStartFreeMonth: () => {},
    onSendReferral: () => {},
    onAcceptReferralDemo: () => {},
    onCreateGiftSubscription: () => {},
    onSelectPlanPreview: () => {},
    onOpenAuth: () => {},
    onOpenDocs: () => {
      throw new Error('Must not expose public docs');
    },
  });
}
function localized(locale: Locale, children: ReturnType<typeof createElement>) {
  return createElement(I18nContext.Provider, {
    value: {
      locale,
      t: DICTIONARIES[locale],
      setLocale: () => {},
      formatDate: (date) => date,
      formatNumber: (n) => String(n),
    },
    children: createElement(CommunityProvider, { readOnly: true, children }),
  });
}

test('signed-out plans and checkout return never expose saved referrals, gifts, active plans or technical guides in any language', () => {
  for (const locale of ['en', 'sv', 'fr', 'de'] as const) {
    const html = renderToStaticMarkup(
      localized(
        locale,
        createElement(
          'div',
          null,
          membership(),
          createElement(CheckoutBanner, {
            status: 'success',
            onDismiss: () => {},
          })
        )
      )
    );
    assert.doesNotMatch(
      html,
      /PRIVATE-|private-friend|private-recipient|localStorage|Firebase|[Ww]ebhook|checkout\.completed|subscription\.active/
    );
    assert.ok(!html.includes(DICTIONARIES[locale].membership.activeTag));
    assert.ok(!html.includes(DICTIONARIES[locale].membership.viewRulesBtn));
    assert.ok(html.includes(formatCurrency(54, 'USD', locale)));
  }
  const memberHtml = renderToStaticMarkup(localized('en', membership(member)));
  assert.match(memberHtml, /private-friend@example.invalid/);
  assert.match(memberHtml, /PRIVATE-GIFT-CODE/);
  assert.doesNotMatch(memberHtml, /Firebase|[Ww]ebhook|localStorage/);
});

test('guest hero does not show saved workouts or an active Basic/Pro label, but a member retains their count', () => {
  const props = {
    user: null,
    goal: 'strength' as const,
    onSelectGoal: () => {},
    plan: 'pro' as const,
    completedCount: 987,
    onBuildSchedule: () => {},
    onComparePlans: () => {},
    onOpenAuth: () => {},
    onOpenAppMode: () => {},
  };
  const guest = renderToStaticMarkup(createElement(LandingHero, props));
  assert.doesNotMatch(
    guest,
    /987|logged workouts|Account ·|Pro mode|localStorage|Firebase|Creem/
  );
  const logged = renderToStaticMarkup(
    createElement(LandingHero, { ...props, user: member })
  );
  assert.match(logged, /987/);
  assert.match(logged, /logged workouts/);
});

test('full signed-out homepage ignores old local history, reward contacts and profile values while preserving the sample showcase', async () => {
  const window = new Window({ url: 'https://example.com/?checkout=success' });
  for (const key of [
    'window',
    'document',
    'navigator',
    'localStorage',
    'HTMLElement',
  ])
    Object.defineProperty(globalThis, key, {
      configurable: true,
      value:
        key === 'window'
          ? window
          : (window as unknown as Record<string, unknown>)[key],
    });
  window.localStorage.setItem('calcomp_user_v2', 'null');
  window.localStorage.setItem(
    'calcomp_profile_v2',
    JSON.stringify({
      age: 61,
      weightKg: 111,
      heightCm: 191,
      goal: 'recomp',
      injuries: ['injury_neck'],
    })
  );
  window.localStorage.setItem(
    'calcomp_workouts_v2',
    JSON.stringify(
      Array.from({ length: 987 }, (_, i) => ({
        id: `private-${i}`,
        date: '2026-12-01',
        title: 'PRIVATE-WORKOUT',
        completed: true,
        durationMin: 15,
        mode: 'circle',
        exercises: [],
      }))
    )
  );
  // Exercise the real local reward loader keys, not only empty fixture state.
  const { saveRewards } = await import('../src/services/socialRewardsStore.ts');
  saveRewards(rewards);
  try {
    const html = renderToStaticMarkup(
      createElement(CommunityProvider, {
        readOnly: true,
        children: createElement(App),
      })
    );
    assert.doesNotMatch(
      html,
      /Firebase|Firestore|[Ww]ebhook|localStorage|PRIVATE-|private-friend|private-recipient|987 logged|Account ·|Rules &amp; webhook/
    );
    assert.match(html, /See what your member dashboard includes/);
    assert.match(html, /SAMPLE DATA/);
    assert.doesNotMatch(html, /id="schema"|id="timer"|id="workout-calendar"/);
    assert.match(html, /Dashboard/);
    assert.doesNotMatch(html, /value="61"/);
    assert.ok(
      window.localStorage.getItem('calcomp_profile_v2')!.includes('61')
    );
  } finally {
    await window.happyDOM.close();
  }
});

test('public account dialog explains preview limits without Firebase or architecture internals in any language', () => {
  for (const locale of ['en', 'sv', 'fr', 'de'] as const) {
    const html = renderToStaticMarkup(
      localized(
        locale,
        createElement(AuthModal, {
          open: true,
          user: null,
          plan: 'basic',
          members: [],
          onClose: () => {},
          onLoginMember: () => {},
          onRegisterMember: () => {
            throw new Error('Not used');
          },
          onGoogleSignIn: async () => {},
          onSignOut: () => {},
          onSwitchPlan: () => {},
          onOpenAdmin: () => {},
          onSimulateRestorePayment: () => {},
        })
      )
    );
    assert.doesNotMatch(
      html,
      /Firebase|Firestore|localStorage|[Ww]ebhook|Custom Claims/
    );
    assert.match(html, /Google/);
  }
});
