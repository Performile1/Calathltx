import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement, act } from 'react';
import { Window } from 'happy-dom';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  DashboardQuickNav,
  DASHBOARD_SECTIONS,
} from '../src/components/DashboardQuickNav';
import { DICTIONARIES, I18nContext } from '../src/i18n';
test('Dashboard menu offers all progress/workout sections as keyboard-accessible links and a mobile selector', async () => {
  const window = new Window({ url: 'https://example.invalid/?page=dashboard' });
  for (const key of ['window', 'document', 'navigator', 'HTMLElement', 'Event'])
    Object.defineProperty(globalThis, key, {
      configurable: true,
      value: key === 'window' ? window : (window as any)[key],
    });
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  const { createRoot } = await import('react-dom/client');
  const host = window.document.createElement('div');
  window.document.body.append(host);
  const root = createRoot(host as unknown as Element);
  const target = window.document.createElement('section');
  target.id = 'progress-photos';
  target.textContent = 'Photo panel';
  window.document.body.append(target);
  try {
    await act(async () => root.render(createElement(DashboardQuickNav)));
    assert.equal(host.querySelectorAll('a').length, DASHBOARD_SECTIONS.length);
    assert.equal(
      new Set(DASHBOARD_SECTIONS.map(([id]) => id)).size,
      DASHBOARD_SECTIONS.length
    );
    const select = host.querySelector('select')!;
    assert.match(host.textContent!, /Jump to section/);
    await act(async () => {
      select.value = 'progress-photos';
      select.dispatchEvent(new window.Event('change', { bubbles: true }));
    });
    assert.equal(window.location.hash, '#progress-photos');
    assert.equal(window.document.activeElement, target);
    const swedish = renderToStaticMarkup(
      createElement(I18nContext.Provider, {
        value: {
          locale: 'sv',
          t: DICTIONARIES.sv,
          setLocale: () => {},
          formatDate: (d) => d,
          formatNumber: (n) => String(n),
        },
        children: createElement(DashboardQuickNav),
      })
    );
    assert.match(swedish, /Gå till avsnitt/);
    assert.match(swedish, /XP och prestationer/);
    assert.match(swedish, /Progressbilder/);
  } finally {
    await act(async () => root.unmount());
    await window.happyDOM.close();
  }
});
