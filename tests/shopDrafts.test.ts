import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createElement, act } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Window } from 'happy-dom';
import { SHOP_PRODUCT_DRAFTS } from '../src/data/shopProductDrafts.ts';
import { importShopDrafts } from '../src/utils/importShopDrafts.ts';
import {
  validateProduct,
  productPurchasable,
  type Product,
} from '../src/utils/shop.ts';
import { ShopCatalog } from '../src/components/ShopPage.tsx';
import { ShopDraftImport } from '../src/components/ShopDraftImport.tsx';

test('nine owner-supplied concepts preserve SKU/prices/SEO and only the four supplied images are attached', () => {
  const skus = [
    'CAL-TS-001',
    'CAL-WB-001',
    'CAL-MT-001',
    'CAL-TW-001',
    'CAL-RB-001',
    'CAL-GB-001',
    'CAL-JR-001',
    'CAL-PC-IP17',
    'CAL-PC-S26',
  ];
  assert.equal(SHOP_PRODUCT_DRAFTS.length, 9);
  assert.equal(new Set(SHOP_PRODUCT_DRAFTS.map((p) => p.id)).size, 9);
  assert.deepEqual(
    SHOP_PRODUCT_DRAFTS.map((p) => p.sku),
    skus
  );
  assert.deepEqual(
    SHOP_PRODUCT_DRAFTS.map((p) => p.priceMinor),
    [2990, 2490, 3990, 1490, 1290, 1990, 1490, 2490, 2490]
  );
  assert.deepEqual(
    SHOP_PRODUCT_DRAFTS.filter((p) => p.images.length).map((p) => p.sku),
    ['CAL-WB-001', 'CAL-MT-001', 'CAL-TW-001', 'CAL-GB-001']
  );
  for (const concept of SHOP_PRODUCT_DRAFTS) {
    const { id, ...draft } = concept;
    assert.deepEqual(validateProduct(draft), draft);
    assert.equal(draft.status, 'draft');
    assert.equal(draft.stock, 0);
    assert.equal(draft.currency, 'EUR');
    assert.equal(draft.checkoutUrl, '');
    assert.equal(draft.leadTime, '');
    assert.equal(draft.terms, '');
    assert.equal(productPurchasable(draft), false);
    assert.match(draft.description, /proposed and unverified/);
    assert.match(draft.description, /VAT/);
    assert.match(draft.description, /Planned product URL/);
    assert.ok(draft.seoTitle && draft.seoDescription);
    for (const image of draft.images) {
      assert.ok(existsSync(`public${image.url}`));
      const bytes = readFileSync(`public${image.url}`);
      assert.equal(bytes.subarray(8, 12).toString(), 'WEBP');
      assert.match(image.alt, /Concept illustration/);
    }
  }
  const html = renderToStaticMarkup(
    createElement(ShopCatalog, {
      products: SHOP_PRODUCT_DRAFTS.map((p) => ({ ...p, revision: 1 })),
    })
  );
  assert.doesNotMatch(html, /CALATHLTX Performance|Buy at external/);
  assert.match(html, /No products to show/);
});
test('draft import is idempotent, preserves existing same-ID or SKU products and is safe after a partial failure', async () => {
  const records = new Map<string, Product>();
  const first = SHOP_PRODUCT_DRAFTS[0];
  records.set('custom-owner-id', {
    ...first,
    title: 'Owner edited',
    status: 'published',
    stock: 12,
    checkoutUrl: 'https://example.com/buy',
  });
  const create = async (id: string, p: Product) => {
    if (records.has(id)) return false;
    records.set(id, p);
    return true;
  };
  const existing = () => [...records].map(([id, p]) => ({ id, sku: p.sku }));
  assert.deepEqual(await importShopDrafts(existing(), create), {
    created: 8,
    preserved: 1,
  });
  assert.equal(records.get('custom-owner-id')?.title, 'Owner edited');
  assert.equal(records.get('custom-owner-id')?.stock, 12);
  assert.deepEqual(await importShopDrafts(existing(), create), {
    created: 0,
    preserved: 9,
  });
  records.clear();
  let writes = 0;
  await assert.rejects(
    importShopDrafts([], async (id, p) => {
      if (++writes === 4) throw new Error('permission-denied');
      return create(id, p);
    })
  );
  assert.equal(records.size, 3);
  assert.deepEqual(await importShopDrafts(existing(), create), {
    created: 6,
    preserved: 3,
  });
  assert.equal(records.size, 9);
  for (const p of records.values()) {
    assert.equal(p.status, 'draft');
    assert.equal(p.stock, 0);
    assert.equal(p.checkoutUrl, '');
  }
});
test('import controls explicitly confirm draft-only operation and do not report success on rejected backend writes', async () => {
  const window = new Window({ url: 'https://example.com' });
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
  let confirmed = false;
  Object.defineProperty(window, 'confirm', {
    value: () => confirmed,
    configurable: true,
  });
  const { createRoot } = await import('react-dom/client');
  const host = window.document.createElement('div');
  window.document.body.append(host);
  const root = createRoot(host as unknown as Element);
  let calls = 0,
    reject = true,
    busy = false;
  try {
    await act(async () =>
      root.render(
        createElement(ShopDraftImport, {
          swedish: true,
          onBusy: (v) => {
            busy = v;
          },
          run: async () => {
            calls++;
            if (reject) throw new Error('denied');
            return { created: 9, preserved: 0 };
          },
        })
      )
    );
    assert.match(host.textContent!, /lager 0/);
    assert.match(host.textContent!, /CAL-PC-S26/);
    await act(async () => host.querySelector('button')!.click());
    assert.equal(calls, 0);
    confirmed = true;
    await act(async () => host.querySelector('button')!.click());
    assert.equal(calls, 1);
    assert.match(host.textContent!, /kunde inte slutföras/);
    assert.equal(busy, false);
    assert.doesNotMatch(host.textContent!, /9 produktutkast skapade/);
    reject = false;
    await act(async () => host.querySelector('button')!.click());
    assert.match(host.textContent!, /9 produktutkast skapade/);
    assert.match(host.textContent!, /Inga produkter publicerades/);
    assert.equal(busy, false);
  } finally {
    await act(async () => root.unmount());
    await window.happyDOM.close();
  }
});
