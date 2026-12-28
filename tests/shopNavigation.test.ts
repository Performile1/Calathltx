import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { Window } from 'happy-dom';
import { act, createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Header } from '../src/components/Header.tsx';
import { CommunityProvider } from '../src/context/CommunityContext.tsx';
import { shopAccessFeedback } from '../src/utils/shopFeedback.ts';
registerHooks({
  load(url, context, next) {
    if (/\.(jpg|jpeg|png|webp)$/.test(url))
      return {
        format: 'module',
        source: `export default ${JSON.stringify(url)};`,
        shortCircuit: true,
      };
    return next(url, context);
  },
});
const { default: ApplicationRoot } = await import('../src/ApplicationRoot.tsx');
const props = {
  theme: 'day' as const,
  user: null,
  onToggleTheme: () => {},
  onPrimaryAction: () => {},
  onOpenAuth: () => {},
  onOpenAdmin: () => {},
  onOpenAppMode: () => {},
};
test('same header links are used for main and shop with correct cross-page anchors and no public CMS entry', () => {
  const main = renderToStaticMarkup(createElement(Header, props));
  const shop = renderToStaticMarkup(
    createElement(Header, { ...props, homeLinkPrefix: '/' })
  );
  for (const section of [
    'schema',
    'timer',
    'ovningar',
    'blogg',
    'medlemskap',
    'top',
  ]) {
    assert.ok(main.includes(`href="#${section}"`));
    assert.ok(shop.includes(`href="/#${section}"`));
  }
  for (const text of [
    'Schedule',
    'Timer',
    'Exercises',
    'Blog',
    'Membership',
    'Shop',
    'Account',
    'Open App',
  ]) {
    assert.ok(main.includes(text));
    assert.ok(shop.includes(text));
  }
  assert.doesNotMatch(shop, /Admin CMS/);
});
test('shop mobile menu opens, cross-page links close it and account/theme/app callbacks remain shared', async () => {
  const window = new Window({ url: 'https://example.com/?page=shop' });
  for (const key of [
    'window',
    'document',
    'navigator',
    'HTMLElement',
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
  let account = 0,
    theme = 0,
    app = 0;
  try {
    await act(async () =>
      root.render(
        createElement(Header, {
          ...props,
          homeLinkPrefix: '/',
          onOpenAuth: () => {
            account++;
          },
          onToggleTheme: () => {
            theme++;
          },
          onOpenAppMode: () => {
            app++;
          },
        })
      )
    );
    await act(async () =>
      host
        .querySelector('button[aria-label="Open menu"]')!
        .dispatchEvent(new window.MouseEvent('click', { bubbles: true }))
    );
    const nav = host.querySelector('nav[aria-label="Mobile navigation"]')!;
    assert.ok(nav);
    assert.equal(nav.querySelector('a')!.getAttribute('href'), '/#schema');
    await act(async () =>
      nav
        .querySelector('a')!
        .dispatchEvent(new window.MouseEvent('click', { bubbles: true }))
    );
    assert.equal(
      host.querySelector('nav[aria-label="Mobile navigation"]'),
      null
    );
    for (const label of ['Account', 'Switch to Night Mode', 'Open App'])
      await act(async () =>
        host
          .querySelector(`button[aria-label="${label}"]`)!
          .dispatchEvent(new window.MouseEvent('click', { bubbles: true }))
      );
    assert.deepEqual([account, theme, app], [1, 1, 1]);
  } finally {
    await act(async () => root.unmount());
    await window.happyDOM.close();
  }
});
test('shop route renders the actual main App header and footer, not a separate account/navigation implementation', async () => {
  const window = new Window({ url: 'https://example.com/?page=shop' });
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
  try {
    const html = renderToStaticMarkup(createElement(ApplicationRoot));
    assert.match(html, /Main navigation/);
    assert.match(html, /href="\/#schema"/);
    assert.match(html, /href="\/#medlemskap"/);
    assert.match(html, /Product catalog/);
    assert.match(html, /<footer/);
    assert.equal((html.match(/<header/g) || []).length, 1);
    assert.doesNotMatch(html, /Back to training|calathltx.com Admin CMS/);
  } finally {
    await window.happyDOM.close();
  }
});
test('permission diagnostics identify shopProducts and do not expose backend/raw errors to visitors', () => {
  const error = Object.assign(new Error('private auth details'), {
    code: 'permission-denied',
  });
  const owner = shopAccessFeedback(error, true, true);
  assert.match(owner, /shopProducts/);
  assert.match(owner, /\(default\)/);
  assert.match(owner, /permission-denied/);
  assert.doesNotMatch(owner, /private auth details/);
  const visitor = shopAccessFeedback(error, false, false);
  assert.match(visitor, /permission-denied/);
  assert.doesNotMatch(visitor, /firestore.rules|private auth|verified Google/);
  assert.match(
    shopAccessFeedback({ code: 'unavailable' }, false, true),
    /connectivity/
  );
  assert.match(
    shopAccessFeedback({ code: 'unauthenticated' }, false, true),
    /Renew/
  );
});
