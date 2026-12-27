import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Window } from 'happy-dom';
import { act, createElement } from 'react';
import {
  PageMetadata,
  type PageMeta,
} from '../src/components/PageMetadata.tsx';

test('exercise/article metadata updates browser fields and restores prior page metadata on close', async () => {
  const window = new Window({ url: 'https://example.com' });
  for (const key of ['window', 'document', 'navigator', 'HTMLElement', 'Event'])
    Object.defineProperty(globalThis, key, {
      configurable: true,
      value:
        key === 'window'
          ? window
          : (window as unknown as Record<string, unknown>)[key],
    });
  (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
  window.document.title = 'Home';
  window.document.head.insertAdjacentHTML(
    'beforeend',
    '<meta name="description" content="Home description"><link rel="canonical" href="https://example.com/">'
  );
  const { createRoot } = await import('react-dom/client');
  const host = window.document.createElement('div');
  window.document.body.append(host);
  const root = createRoot(host as unknown as Element);
  const data: PageMeta = {
    title: 'Push-ups | calathltx',
    description: 'Use controlled form.',
    tags: ['push-up', 'bodyweight'],
    canonical: 'https://example.com/?exercise=pushup_standard',
    image: 'https://example.com/start.jpg',
    alt: 'Start position',
  };
  try {
    await act(async () => {
      root.render(createElement(PageMetadata, { data }));
    });
    assert.equal(window.document.title, data.title);
    assert.equal(
      window.document.head
        .querySelector('meta[name=description]')
        ?.getAttribute('content'),
      data.description
    );
    assert.equal(
      window.document.head
        .querySelector('meta[name=keywords]')
        ?.getAttribute('content'),
      'push-up, bodyweight'
    );
    assert.equal(
      window.document.head
        .querySelector('meta[property="og:image:alt"]')
        ?.getAttribute('content'),
      'Start position'
    );
    assert.equal(
      window.document.head
        .querySelector('link[rel=canonical]')
        ?.getAttribute('href'),
      data.canonical
    );
    await act(async () => {
      root.render(createElement(PageMetadata, { data: null }));
    });
    assert.equal(window.document.title, 'Home');
    assert.equal(
      window.document.head
        .querySelector('meta[name=description]')
        ?.getAttribute('content'),
      'Home description'
    );
    assert.equal(
      window.document.head.querySelector('meta[name=keywords]'),
      null
    );
    assert.equal(
      window.document.head
        .querySelector('link[rel=canonical]')
        ?.getAttribute('href'),
      'https://example.com/'
    );
  } finally {
    await act(async () => {
      root.unmount();
    });
    await window.happyDOM.close();
  }
});
