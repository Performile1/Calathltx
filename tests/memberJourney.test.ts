import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement, act } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Window } from 'happy-dom';
import {
  needsPlanSetup,
  onboardingDestination,
} from '../src/utils/memberJourney';
import { MemberDashboard } from '../src/components/MemberDashboard';
import { MemberSetup } from '../src/components/MemberSetup';
import { AuthModal } from '../src/components/AuthModal';
import { I18nContext, DICTIONARIES } from '../src/i18n';
test('saved completion controls onboarding, never a local role; explicit public routes stay accessible', () => {
  assert.equal(needsPlanSetup({}), true);
  assert.equal(needsPlanSetup({ onboardingCompletedAt: 'bad' }), true);
  assert.equal(
    needsPlanSetup({ onboardingCompletedAt: '2026-12-30T12:00:00Z' }),
    false
  );
  const input = {
    verified: true,
    signedIn: true,
    incomplete: true,
    page: null,
    app: false,
  };
  assert.equal(onboardingDestination(input), 'dashboard');
  for (const patch of [
    { verified: false },
    { signedIn: false },
    { incomplete: false },
    { page: 'shop' },
    { page: 'privacy' },
    { page: 'dashboard' },
    { app: true },
  ])
    assert.equal(onboardingDestination({ ...input, ...patch }), null);
});
test('first-plan gate never mounts member tools; completed members keep shared workspace and menu', () => {
  const Tools = () => {
    throw Error('Should not mount before setup');
  };
  const html = renderToStaticMarkup(
    createElement(MemberDashboard, {
      signedIn: true,
      onSignIn: () => {},
      onboarding: createElement(MemberSetup, {
        children: createElement('p', null, 'Plan setup'),
      }),
      children: createElement(Tools),
    })
  );
  assert.match(html, /Plan setup/);
  assert.doesNotMatch(html, /Dashboard sections/);
  const done = renderToStaticMarkup(
    createElement(MemberDashboard, {
      signedIn: true,
      onSignIn: () => {},
      children: createElement('p', null, 'Saved member tools'),
    })
  );
  assert.match(done, /member-workspace/);
  assert.match(done, /member-content/);
  assert.match(done, /Saved member tools/);
  assert.match(done, /Dashboard sections/);
});
test('first-plan instructions are localized, preserve history and require save acknowledgment in all four languages', () => {
  for (const locale of ['sv', 'en', 'fr', 'de'] as const) {
    const html = renderToStaticMarkup(
      createElement(I18nContext.Provider, {
        value: {
          locale,
          t: DICTIONARIES[locale],
          setLocale: () => {},
          formatDate: (d) => d,
          formatNumber: (n) => String(n),
        },
        children: createElement(MemberSetup, {
          children: createElement('p', null, 'Setup form'),
        }),
      })
    );
    assert.match(html, /aria-current="step"/);
    assert.match(html, /href="\/\?page=privacy"/);
    assert.match(html, /Setup form/);
  }
});
test('registration mode opens sign-up fields and reopening sign-in does not retain the prior registration mode', async () => {
  const window = new Window({
    url: 'https://example.test/?page=dashboard&signup=1',
  });
  for (const k of [
    'window',
    'document',
    'navigator',
    'HTMLElement',
    'Event',
    'MouseEvent',
  ])
    Object.defineProperty(globalThis, k, {
      configurable: true,
      value: k === 'window' ? window : (window as any)[k],
    });
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  const { createRoot } = await import('react-dom/client');
  const host = window.document.createElement('div');
  window.document.body.append(host);
  const root = createRoot(host as unknown as Element);
  const props = {
    open: true,
    user: null,
    plan: 'basic' as const,
    members: [],
    onClose: () => {},
    onLoginMember: () => {},
    onRegisterMember: () => {
      throw Error('No local registration');
    },
    onGoogleSignIn: async () => {},
    onSignOut: () => {},
    onSwitchPlan: () => {},
    onOpenAdmin: () => {},
    onSimulateRestorePayment: () => {},
  };
  try {
    await act(async () =>
      root.render(
        createElement(AuthModal, { ...props, initialMode: 'register' })
      )
    );
    assert.ok(host.querySelector('input[autocomplete="name"]'));
    assert.ok(host.querySelector('input[autocomplete="new-password"]'));
    assert.match(host.textContent!, /eight steps/);
    await act(async () =>
      root.render(
        createElement(AuthModal, {
          ...props,
          open: false,
          initialMode: 'register',
        })
      )
    );
    await act(async () =>
      root.render(createElement(AuthModal, { ...props, initialMode: 'login' }))
    );
    assert.equal(host.querySelectorAll('input').length, 2);
    assert.ok(host.querySelector('input[autocomplete="current-password"]'));
  } finally {
    await act(async () => root.unmount());
    await window.happyDOM.close();
  }
});
