import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemberOnly } from '../src/components/MemberOnly.tsx';
import { DailyReminderBanner } from '../src/components/DailyReminderBanner.tsx';
import { GAMIFICATION_COPY } from '../src/data/gamificationI18n.ts';
import { I18nContext, DICTIONARIES } from '../src/i18n/index.ts';
import type { Locale } from '../src/types/calcomp.ts';
import type { DailyReminderState } from '../src/hooks/useDailyReminder.ts';

const render = (locale: Locale, element: ReturnType<typeof createElement>) =>
  renderToStaticMarkup(
    createElement(I18nContext.Provider, {
      value: {
        locale,
        t: DICTIONARIES[locale],
        setLocale: () => {},
        formatDate: (d) => d,
        formatNumber: (n) => String(n),
      },
      children: element,
    })
  );

test('signed-out member boundaries do not render or execute private workout/service children', () => {
  let rendered = 0;
  function PrivateTools() {
    rendered++;
    return createElement(
      'div',
      null,
      'Built-in 15-minute timer / Your daily focus / No partner offers yet / Create a real friend challenge'
    );
  }
  assert.equal(
    render(
      'en',
      createElement(MemberOnly, {
        signedIn: false,
        children: createElement(PrivateTools),
      })
    ),
    ''
  );
  const guestApp = render(
    'en',
    createElement(MemberOnly, {
      signedIn: false,
      onSignIn: () => {},
      children: createElement(PrivateTools),
    })
  );
  assert.match(guestApp, /Sign in to use your workout tools/);
  assert.doesNotMatch(
    guestApp,
    /Built-in 15-minute timer|Your daily focus|No partner offers yet|Create a real friend challenge/
  );
  assert.equal(rendered, 0);
  const member = render(
    'en',
    createElement(MemberOnly, {
      signedIn: true,
      children: createElement(PrivateTools),
    })
  );
  assert.match(member, /Built-in 15-minute timer/);
  assert.equal(rendered, 1);
});

test('all locales offer a sign-in prompt and gentle logging reminder without fixed XP pressure', () => {
  const reminder: DailyReminderState = {
    settings: { enabled: false, reminderTime: '18:00' },
    permission: 'default',
    trainedToday: false,
    bannerVisible: true,
    testFeedback: null,
    enableOrToggle: async () => {},
    setReminderTime: () => {},
    sendTestNow: async () => {},
    dismissBannerToday: () => {},
  };
  for (const locale of ['en', 'sv', 'fr', 'de'] as const) {
    const guest = render(
      locale,
      createElement(MemberOnly, {
        signedIn: false,
        onSignIn: () => {},
        children: 'Private',
      })
    );
    assert.match(guest, /<button/);
    assert.doesNotMatch(guest, /Private/);
    const html = render(
      locale,
      createElement(MemberOnly, {
        signedIn: true,
        children: createElement(DailyReminderBanner, {
          reminder,
          onStartWorkout: () => {},
        }),
      })
    );
    assert.ok(html.includes(GAMIFICATION_COPY[locale].bannerTitle));
    assert.doesNotMatch(html, /140|protects your streak|räddar din svit/);
  }
  assert.equal(
    GAMIFICATION_COPY.en.bannerTitle,
    'Have you logged your workout?'
  );
  assert.equal(GAMIFICATION_COPY.en.bannerStartBtn, 'Open workout calendar');
});
