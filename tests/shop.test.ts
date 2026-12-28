import { test } from 'node:test';
import assert from 'node:assert/strict';
import { act, createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Window } from 'happy-dom';
import {
  EMPTY_PRODUCT,
  validateProduct,
  readProduct,
  productPurchasable,
  type Product,
  type SavedProduct,
} from '../src/utils/shop.ts';
import { ProductCard } from '../src/components/ProductCard.tsx';
import { ProductEditor } from '../src/components/ProductEditor.tsx';
import { ShopCatalog } from '../src/components/ShopPage.tsx';
const product: Product = {
  ...EMPTY_PRODUCT,
  title: 'Training shirt',
  description: 'A product description',
  sku: 'SHIRT-01',
  category: 'Clothing',
  priceMinor: 24900,
  currency: 'SEK',
  status: 'published',
  fulfillment: 'stock',
  stock: 4,
  leadTime: 'Ships within 3–5 working days',
  terms:
    'Seller and contact details. Shipping/tax shown in checkout; return terms apply.',
  checkoutUrl: 'https://example.com/checkout?product=shirt',
  images: [
    { url: 'https://example.com/shirt.png', alt: 'Training shirt front' },
  ],
  tags: 'shirt, clothing',
  seoTitle: 'Training shirt',
  seoDescription: 'Product information',
};
test('product schema validates publish requirements, safe images/checkout, bounded inventory and integer minor prices', () => {
  assert.deepEqual(validateProduct(product), product);
  assert.deepEqual(validateProduct({ ...EMPTY_PRODUCT, title: 'Draft' }), {
    ...EMPTY_PRODUCT,
    title: 'Draft',
  });
  for (const patch of [
    { priceMinor: 1.5 },
    { priceMinor: -1 },
    { stock: 2.3 },
    { stock: -1 },
    { stock: 1000001 },
    { currency: 'BTC' },
    { fulfillment: 'fake' },
    { status: 'active' },
    { checkoutUrl: 'javascript:alert(1)' },
    { checkoutUrl: 'https://user:password@example.com/' },
    { images: Array(7).fill(product.images[0]) },
    { images: [{ url: 'data:image/png;base64,x', alt: '' }] },
    { images: [{ url: product.images[0].url, alt: 'x'.repeat(301) }] },
    { description: '' },
    { terms: '' },
    { leadTime: '' },
    { images: [] },
    { priceMinor: 0 },
  ])
    assert.throws(
      () => validateProduct({ ...product, ...patch } as Product),
      JSON.stringify(patch)
    );
  assert.equal(readProduct('p', { ...product, revision: 1 })?.revision, 1);
  assert.equal(readProduct('p', { ...product, revision: 0 }), null);
});
test('stock/POD checkout gates and public catalog exclude draft/archived products; unsaved preview cannot buy', () => {
  assert.equal(productPurchasable(product), true);
  assert.equal(productPurchasable({ ...product, stock: 0 }), false);
  assert.equal(
    productPurchasable({ ...product, fulfillment: 'pod', stock: 0 }),
    true
  );
  assert.equal(productPurchasable({ ...product, checkoutUrl: '' }), false);
  assert.equal(productPurchasable({ ...product, status: 'draft' }), false);
  const html = renderToStaticMarkup(
    createElement(ShopCatalog, {
      products: [
        { ...product, id: 'live', revision: 1 },
        {
          ...product,
          id: 'draft',
          title: 'Private draft',
          status: 'draft',
          revision: 1,
        },
        {
          ...product,
          id: 'archived',
          title: 'Archived private',
          status: 'archived',
          revision: 1,
        },
      ],
    })
  );
  assert.match(html, /Training shirt/);
  assert.doesNotMatch(html, /Private draft|Archived private/);
  assert.match(html, /Buy at external checkout/);
  assert.match(html, /does not reserve stock/);
  const empty = renderToStaticMarkup(
    createElement(ProductCard, {
      product: { ...product, stock: 0 },
      swedish: true,
    })
  );
  assert.match(empty, /Slut i lager/);
  assert.doesNotMatch(empty, /href="https:\/\/example.com\/checkout/);
  const pod = renderToStaticMarkup(
    createElement(ProductCard, {
      product: { ...product, fulfillment: 'pod', stock: 0 },
    })
  );
  assert.match(pod, /made after ordering/);
  assert.match(pod, /Buy at external checkout/);
  const preview = renderToStaticMarkup(
    createElement(ProductCard, { product, preview: true })
  );
  assert.doesNotMatch(preview, /Buy at external checkout/);
});
async function harness() {
  const window = new Window({ url: 'https://example.com/?page=shop' });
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
  return { window, host, root };
}
test('product editor retains failed drafts, saves explicit fields, exposes uploads/gallery and restores baseline', async () => {
  const { window, host, root } = await harness();
  let reject = true;
  let written: Product | undefined;
  let dirty = false;
  try {
    await act(async () =>
      root.render(
        createElement(ProductEditor, {
          saved: { ...product, id: 'shirt', revision: 1 },
          onDirtyChange: (value) => {
            dirty = value;
          },
          onSave: async (draft) => {
            if (reject) throw new Error('permission-denied');
            written = draft;
            return { ...draft, id: 'shirt', revision: 2 };
          },
        })
      )
    );
    assert.match(host.textContent!, /Upload product image/);
    assert.ok(host.querySelector('input[multiple]'));
    assert.match(host.textContent!, /Add to product images/);
    const title = host.querySelector('input')!;
    async function change(value: string) {
      await act(async () => {
        Object.getOwnPropertyDescriptor(
          window.HTMLInputElement.prototype,
          'value'
        )!.set!.call(title, value);
        title.dispatchEvent(new window.Event('input', { bubbles: true }));
      });
    }
    async function submit() {
      await act(async () =>
        host
          .querySelector('form')!
          .dispatchEvent(
            new window.Event('submit', { bubbles: true, cancelable: true })
          )
      );
    }
    await change('Updated shirt');
    assert.equal(dirty, true);
    await submit();
    assert.match(host.textContent!, /permission-denied/);
    assert.equal(title.value, 'Updated shirt');
    assert.equal(written, undefined);
    reject = false;
    await submit();
    assert.equal((written as Product | undefined)?.title, 'Updated shirt');
    assert.equal(dirty, false);
    await change('Temporary');
    await act(async () =>
      [...host.querySelectorAll('button')]
        .find((b) => b.textContent === 'Discard unsaved changes')!
        .click()
    );
    assert.equal(title.value, 'Updated shirt');
    assert.equal(dirty, false);
  } finally {
    await act(async () => root.unmount());
    await window.happyDOM.close();
  }
});
test('shop catalog search and POD filter work without member/admin login or payment side effects', async () => {
  const { window, host, root } = await harness();
  try {
    const products: SavedProduct[] = [
      { ...product, id: 'stock', revision: 1 },
      {
        ...product,
        id: 'pod',
        revision: 1,
        title: 'POD poster',
        fulfillment: 'pod',
        stock: 0,
      },
    ];
    await act(async () =>
      root.render(createElement(ShopCatalog, { products }))
    );
    assert.equal(host.querySelectorAll('article').length, 2);
    await act(async () => {
      const select = host.querySelector('select')!;
      Object.getOwnPropertyDescriptor(
        window.HTMLSelectElement.prototype,
        'value'
      )!.set!.call(select, 'pod');
      select.dispatchEvent(new window.Event('change', { bubbles: true }));
    });
    assert.equal(host.querySelectorAll('article').length, 1);
    assert.match(host.textContent!, /POD poster/);
    await act(async () => {
      const input = host.querySelector('input')!;
      Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        'value'
      )!.set!.call(input, 'nonexistent');
      input.dispatchEvent(new window.Event('input', { bubbles: true }));
    });
    assert.equal(host.querySelectorAll('article').length, 0);
    assert.match(host.textContent!, /No products to show/);
  } finally {
    await act(async () => root.unmount());
    await window.happyDOM.close();
  }
});
