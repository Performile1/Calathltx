import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { Window } from 'happy-dom';
import { act, createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { STARTER_ARTICLES } from '../src/data/starterArticles.ts';
import {
  articleDisplay,
  importMissingStarters,
} from '../src/utils/starterArticles.ts';
import { validateArticleSeo } from '../src/utils/articleSeo.ts';
import { BlogSection } from '../src/components/BlogSection.tsx';
import { DICTIONARIES, I18nContext } from '../src/i18n/index.ts';
import type { BlogPost } from '../src/types/calcomp.ts';

test('six sourced editorial topics in EN/SV have valid metadata, bundled covers and no fabricated coach review', () => {
  assert.equal(STARTER_ARTICLES.length, 12);
  assert.equal(new Set(STARTER_ARTICLES.map((p) => p.id)).size, 12);
  assert.equal(new Set(STARTER_ARTICLES.map((p) => p.slug)).size, 12);
  for (const locale of ['en', 'sv'])
    assert.deepEqual(
      STARTER_ARTICLES.filter((p) => p.locale === locale)
        .map((p) => p.category)
        .sort(),
      [
        'training',
        'technique',
        'injury',
        'nutrition',
        'sleep',
        'recovery',
      ].sort()
    );
  for (const post of STARTER_ARTICLES) {
    validateArticleSeo(post);
    assert.ok(post.body.length > 500);
    assert.ok(post.excerpt.length > 15);
    assert.ok(existsSync(`public${post.imageUrl}`), post.imageUrl);
    assert.ok(post.imageAlt);
    assert.ok(post.seoDescription);
    assert.ok(post.tags);
    assert.equal(post.reviewedBy, undefined);
    if (post.sourceUrl) assert.ok(post.sourceUrl.startsWith('https://'));
  }
  const rules = readFileSync('firestore.rules', 'utf8');
  assert.match(rules, /function validPositions/);
  assert.match(rules, /'positions' in data/);
});
test('built-in starters are labelled, shared published content takes precedence, import preserves edits/drafts and retry is idempotent', async () => {
  const empty = articleDisplay([]);
  assert.equal(empty.useStarters, true);
  assert.equal(empty.posts.length, 12);
  const shared = { ...STARTER_ARTICLES[0], title: 'Owner edited' };
  assert.deepEqual(articleDisplay([shared]), {
    posts: [shared],
    useStarters: false,
  });
  const records = new Map<string, BlogPost>([
    [shared.id, { ...shared, status: 'draft' }],
  ]);
  const create = async (p: BlogPost) => {
    if (records.has(p.id)) return false;
    records.set(p.id, p);
    return true;
  };
  assert.deepEqual(await importMissingStarters(create), {
    created: 11,
    preserved: 1,
  });
  assert.equal(records.get(shared.id)?.title, 'Owner edited');
  assert.equal(records.get(shared.id)?.status, 'draft');
  assert.deepEqual(await importMissingStarters(create), {
    created: 0,
    preserved: 12,
  });
  const html = renderToStaticMarkup(createElement(BlogSection, { posts: [] }));
  assert.match(html, /Starter guides/);
  assert.match(html, /not confirmed CMS publications/);
  assert.match(html, /Your first 15-minute home workout/);
  assert.doesNotMatch(html, /No published articles match/);
});
test('starter guides filter and read in English and Swedish without backend writes', async () => {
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
  const button = (text: string) =>
    [...host.querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === text
    )!;
  try {
    await act(async () =>
      root.render(createElement(BlogSection, { posts: [] }))
    );
    assert.equal(host.querySelectorAll('article').length, 6);
    await act(async () => button('Training').click());
    assert.equal(host.querySelectorAll('article').length, 1);
    await act(async () => button('Read article').click());
    assert.match(
      host.querySelector('[role=dialog]')!.textContent!,
      /150 minutes/
    );
    assert.match(host.textContent!, /Not professionally reviewed/);
    await act(async () => button('Close article').click());
    await act(async () =>
      root.render(
        createElement(I18nContext.Provider, {
          value: {
            locale: 'sv',
            t: DICTIONARIES.sv,
            setLocale: () => {},
            formatDate: (d) => d,
            formatNumber: (n) => String(n),
          },
          children: createElement(BlogSection, { posts: [] }),
        })
      )
    );
    assert.match(host.textContent!, /Ditt första 15-minuterspass hemma/);
    assert.equal(host.querySelectorAll('article').length, 6);
  } finally {
    await act(async () => root.unmount());
    await window.happyDOM.close();
  }
});
