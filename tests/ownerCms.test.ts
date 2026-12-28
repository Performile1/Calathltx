import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { Window } from 'happy-dom';
import { createElement, act } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AuthModal } from '../src/components/AuthModal.tsx';
import { Header } from '../src/components/Header.tsx';
import { CommunityProvider } from '../src/context/CommunityContext.tsx';
import type { AppUser } from '../src/types/calcomp.ts';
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
const forged: AppUser = {
  uid: 'spoof',
  email: 'wigrund81@gmail.com',
  displayName: 'Spoofed owner',
  role: 'admin',
  status: 'active',
  plan: 'pro',
  authSource: 'local',
  theme: 'day',
  locale: 'en',
  updatedAt: '2026-12-28',
};
const authProps = {
  open: true,
  plan: 'basic' as const,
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
};

test('signed-out and forged local admin identities have no owner preview or CMS controls; Google member login remains', () => {
  for (const user of [null, forged]) {
    const auth = renderToStaticMarkup(
      createElement(AuthModal, { ...authProps, user })
    );
    assert.doesNotMatch(auth, /Open Admin CMS|owner preview|ownerQuickBtn/);
    const header = renderToStaticMarkup(
      createElement(Header, {
        user,
        theme: 'day',
        onToggleTheme: () => {},
        onPrimaryAction: () => {},
        onOpenAuth: () => {},
        onOpenAdmin: () => {},
        onOpenAppMode: () => {},
      })
    );
    assert.doesNotMatch(header, /Admin CMS/);
  }
  assert.match(
    renderToStaticMarkup(
      createElement(AuthModal, { ...authProps, user: null })
    ),
    /Continue with Google/
  );
  const ownerHeader = renderToStaticMarkup(
    createElement(Header, {
      user: { ...forged, authSource: 'firebase' },
      canOpenAdmin: true,
      theme: 'day',
      onToggleTheme: () => {},
      onPrimaryAction: () => {},
      onOpenAuth: () => {},
      onOpenAdmin: () => {},
      onOpenAppMode: () => {},
    })
  );
  assert.match(ownerHeader, /Admin CMS/);
});
test('full App never mounts CMS for forged localStorage role, even matching owner email and admin URL parameters', async () => {
  const window = new Window({ url: 'https://example.com/?admin=true#admin' });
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
  window.localStorage.setItem('calcomp_user_v2', JSON.stringify(forged));
  try {
    const html = renderToStaticMarkup(
      createElement(CommunityProvider, {
        readOnly: true,
        children: createElement(App),
      })
    );
    assert.doesNotMatch(
      html,
      /calathltx.com Admin CMS|Open Admin CMS|Billing &amp; Log|Save &amp; publish exercise|Notification CMS|Admin CMS<\/button>/
    );
    const { loadUser } = await import('../src/services/localStore.ts');
    assert.equal(loadUser()?.role, 'member');
  } finally {
    await window.happyDOM.close();
  }
});
test('UI local owner email/password cannot reuse a seeded admin record as a CMS sign-in', async () => {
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
  let logins = 0;
  try {
    // No seeded member needed: the public preview button itself must be absent.
    await act(async () =>
      root.render(
        createElement(AuthModal, {
          ...authProps,
          user: null,
          onLoginMember: () => {
            logins++;
          },
        })
      )
    );
    assert.doesNotMatch(host.textContent!, /Open Admin CMS|owner preview/);
    assert.equal(logins, 0);
    const actions = [...host.querySelectorAll('button')].map(
      (b) => b.textContent
    );
    assert.ok(actions.some((s) => s?.includes('Google')));
  } finally {
    await act(async () => root.unmount());
    await window.happyDOM.close();
  }
});
