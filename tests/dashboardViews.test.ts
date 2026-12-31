import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement, act, useState, useEffect } from 'react';
import { Window } from 'happy-dom';
import { MemberDashboard } from '../src/components/MemberDashboard';
import {
  DashboardView,
  dashboardTargetView,
  viewFromUrl,
} from '../src/components/DashboardViews';
import { revealDashboardTarget } from '../src/components/DashboardPanel';
test('URL view and old section links resolve predictably with safe fallback', () => {
  assert.equal(
    viewFromUrl(new URL('https://example.test/?page=dashboard&view=meals')),
    'meals'
  );
  assert.equal(
    viewFromUrl(
      new URL(
        'https://example.test/?page=dashboard&view=meals#body-measurements'
      )
    ),
    'progress'
  );
  assert.equal(
    viewFromUrl(new URL('https://example.test/?view=invalid#unknown')),
    'overview'
  );
  assert.equal(
    viewFromUrl(new URL('https://example.test/#%E0%A4%A')),
    'overview'
  );
  assert.equal(dashboardTargetView('family-membership'), 'membership');
  assert.equal(dashboardTargetView('training-assistant'), null);
});
test('only active page is visible, draft survives navigation, section shortcut and browser history select proper page', async () => {
  const window = new Window({ url: 'https://example.test/?page=dashboard' });
  for (const key of [
    'window',
    'document',
    'navigator',
    'HTMLElement',
    'Event',
    'MouseEvent',
    'CustomEvent',
    'MutationObserver',
  ])
    Object.defineProperty(globalThis, key, {
      configurable: true,
      value: key === 'window' ? window : (window as any)[key],
    });
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  const { createRoot } = await import('react-dom/client');
  const host = window.document.createElement('div');
  window.document.body.append(host);
  const root = createRoot(host as unknown as Element);
  let unmounted = 0;
  function Editor() {
    const [text, setText] = useState('');
    useEffect(
      () => () => {
        unmounted++;
      },
      []
    );
    return createElement(
      'label',
      null,
      'Meal draft',
      createElement('input', {
        id: 'meal-planner',
        value: text,
        onChange: (e) => setText(e.target.value),
      })
    );
  }
  try {
    await act(async () =>
      root.render(
        createElement(MemberDashboard, {
          signedIn: true,
          onSignIn: () => {},
          children: [
            createElement(DashboardView, {
              key: 'overview',
              page: 'overview',
              children: createElement('p', null, 'Overview only'),
            }),
            createElement(DashboardView, {
              key: 'meals',
              page: 'meals',
              children: createElement(Editor),
            }),
            createElement(DashboardView, {
              key: 'progress',
              page: 'progress',
              children: createElement(
                'p',
                { id: 'body-measurements' },
                'Weight form'
              ),
            }),
          ],
        })
      )
    );
    const page = (key: string) =>
      host.querySelector(`[data-dashboard-view="${key}"]`)!;
    assert.equal(page('overview').hasAttribute('hidden'), false);
    assert.equal(page('meals').hasAttribute('hidden'), true);
    const link = (view: string) =>
      [...host.querySelectorAll('a')].find((a) =>
        a.href.includes('view=' + view)
      )!;
    await act(async () => link('meals').click());
    assert.equal(page('overview').hasAttribute('hidden'), true);
    assert.equal(page('meals').hasAttribute('hidden'), false);
    assert.equal(
      new URL(window.location.href).searchParams.get('view'),
      'meals'
    );
    const input = host.querySelector('input')!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        'value'
      )!.set!.call(input, 'Keep my meal draft');
      input.dispatchEvent(new window.Event('input', { bubbles: true }));
    });
    await act(async () => link('progress').click());
    await act(async () => link('meals').click());
    assert.equal(input.value, 'Keep my meal draft');
    assert.equal(unmounted, 0);
    await act(async () => revealDashboardTarget('body-measurements'));
    assert.equal(page('progress').hasAttribute('hidden'), false);
    assert.equal(page('meals').hasAttribute('hidden'), true);
    assert.equal(window.location.hash, '#body-measurements');
    await act(async () => {
      window.history.replaceState(null, '', '?page=dashboard&view=meals');
      window.dispatchEvent(new window.PopStateEvent('popstate'));
    });
    assert.equal(page('meals').hasAttribute('hidden'), false);
    assert.equal(input.value, 'Keep my meal draft');
    assert.equal(
      host.querySelector('[aria-current="page"]')?.textContent?.trim(),
      'Meals & nutrition'
    );
  } finally {
    await act(async () => root.unmount());
    await window.happyDOM.close();
  }
});
