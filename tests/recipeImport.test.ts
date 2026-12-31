import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement, act } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Window } from 'happy-dom';
import { RecipeImport, type RecipeDraft } from '../src/components/RecipeImport';
import { MealPartnerCatalog } from '../src/components/MealPartnerCatalog';
const data: RecipeDraft = {
  available: true,
  name: 'Dish',
  beforeTotal: 200,
  afterTotal: 170,
  ingredients: [
    {
      foodId: 1,
      name: 'Ingredient',
      grams: 200,
      source: 'Livsmedelsverket',
      per100: { kcal: 100, protein: 5, carbohydrate: 5, fat: 3, fibre: 0 },
    },
  ],
};
test('official recipe review requires user yield and confirmation and does not overwrite original food/meal', async () => {
  const window = new Window({ url: 'https://example.test' });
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
  const imported: any[] = [];
  try {
    await act(async () =>
      root.render(
        createElement(RecipeImport, {
          foodId: 50,
          onImport: (r) => imported.push(r),
          load: async () => structuredClone(data),
        })
      )
    );
    await act(async () => host.querySelector('button')!.click());
    assert.match(host.textContent!, /before cooking/);
    assert.match(host.textContent!, /200 g \/ 170 g/);
    const use = [...host.querySelectorAll('button')].find(
      (b) => b.textContent === 'Use as new recipe'
    )!;
    assert.equal(use.disabled, true);
    await act(async () => {
      const count = host.querySelector('input[type="number"]')!;
      Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        'value'
      )!.set!.call(count, '4');
      count.dispatchEvent(new window.Event('input', { bubbles: true }));
    });
    assert.equal(use.disabled, true);
    await act(async () =>
      host
        .querySelector('input[type="checkbox"]')!
        .dispatchEvent(new window.MouseEvent('click', { bubbles: true }))
    );
    await act(async () => use.click());
    assert.equal(imported.length, 1);
    assert.equal(imported[0].servings, 4);
    assert.equal(imported[0].ingredients[0].grams, 200);
    assert.ok(imported[0].ingredients[0].id);
    assert.match(imported[0].recipeNote, /retentions/);
    assert.equal(data.ingredients[0].grams, 200);
  } finally {
    await act(async () => root.unmount());
    await window.happyDOM.close();
  }
});
test('empty source recipe and disabled partner catalog do not invent recipe suggestions or partnerships', () => {
  const html = renderToStaticMarkup(
    createElement(RecipeImport, { foodId: 1, onImport: () => {} })
  );
  assert.match(html, /Review ingredient recipe/);
  assert.doesNotMatch(html, /Dish|200 g/);
  assert.equal(
    renderToStaticMarkup(
      createElement(MealPartnerCatalog, { enabled: false, onUse: () => {} })
    ),
    ''
  );
});

test('recipe copies are independent planned records and shopping list sums selected before-cooking ingredient quantities', async () => {
  const { newRecipeMeal, recipeShoppingList } =
    await import('../src/utils/recipePlanning');
  const source = {
    name: 'Source',
    servings: 4,
    recipeNote: 'Before cooking',
    ingredients: data.ingredients.map((i, n) => ({ ...i, id: String(n) })),
  };
  const a = newRecipeMeal(source, '2026-12-31'),
    b = newRecipeMeal(source, '2027-01-01');
  assert.equal(a.status, 'planned');
  assert.notEqual(a.id, b.id);
  assert.notEqual(a.ingredients[0].id, b.ingredients[0].id);
  assert.equal(recipeShoppingList([a, b]).get('1')?.grams, 400);
  assert.equal(recipeShoppingList([a, b], [b.id]).get('1')?.grams, 200);
  a.ingredients[0].grams = 50;
  assert.equal(source.ingredients[0].grams, 200);
  assert.equal(b.ingredients[0].grams, 200);
  assert.equal(recipeShoppingList([a, b]).get('1')?.grams, 250);
});

test('partner catalog labels affiliate links and imports only a reviewed independent manual recipe', async () => {
  const window = new Window({ url: 'https://example.test' });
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
  const copied: any[] = [];
  const partner = {
    id: 'p',
    name: 'Test partner',
    enabled: true,
    startsAt: '2026-01-01',
    endsAt: '2027-01-01',
    imageUrl: '',
    imageAlt: '',
    offerText: 'Offer',
    terms: 'Terms',
    affiliateUrl: 'https://example.test/?affiliate=1',
    recipes: [
      {
        id: 'r',
        name: 'Partner recipe',
        servings: 2,
        imageUrl: '',
        imageAlt: '',
        instructions: 'Check cooking',
        ingredients: data.ingredients.map((i, n) => ({ ...i, id: String(n) })),
      },
    ],
  };
  const load = async () => ({ partners: [partner] });
  try {
    await act(async () =>
      root.render(
        createElement(MealPartnerCatalog, {
          enabled: true,
          onUse: (r) => copied.push(r),
          load,
        })
      )
    );
    assert.match(host.textContent!, /affiliate link/);
    const link = host.querySelector('a')!;
    assert.match(link.rel, /sponsored/);
    assert.match(link.rel, /noreferrer/);
    assert.equal(copied.length, 0);
    await act(async () =>
      [...host.querySelectorAll('button')]
        .find((b) => b.textContent === 'Review recipe')!
        .click()
    );
    const use = [...host.querySelectorAll('button')].find(
      (b) => b.textContent === 'Add to meal plan'
    )!;
    assert.equal(use.disabled, true);
    await act(async () =>
      host
        .querySelector('input[type="checkbox"]')!
        .dispatchEvent(new window.MouseEvent('click', { bubbles: true }))
    );
    await act(async () => use.click());
    assert.equal(copied.length, 1);
    assert.equal(copied[0].ingredients[0].foodId, null);
    assert.equal(copied[0].ingredients[0].source, 'manual');
    assert.equal(partner.recipes[0].ingredients[0].foodId, 1);
    assert.match(copied[0].recipeNote, /Test partner/);
  } finally {
    await act(async () => root.unmount());
    await window.happyDOM.close();
  }
});

test('owner catalog editor creates disabled partner/recipe drafts with images/instructions controls and confirms server save', async () => {
  const { AdminMealPartners } =
    await import('../src/components/AdminMealPartners');
  const window = new Window({ url: 'https://example.test' });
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
  let changed = false,
    saved: any;
  const load = async () => ({ revision: 0, partners: [] });
  const save = async (d: any) => {
    saved = structuredClone(d);
    return { ...d, revision: d.revision + 1 };
  };
  try {
    await act(async () =>
      root.render(
        createElement(AdminMealPartners, {
          onDirtyChange: (d) => {
            changed = d;
          },
          load,
          save,
        })
      )
    );
    const button = (label: string) =>
      [...host.querySelectorAll('button')].find((b) =>
        b.textContent?.includes(label)
      )!;
    await act(async () => button('Lägg till partner').click());
    assert.equal(changed, true);
    assert.match(host.textContent!, /Affiliatelänk/);
    assert.match(host.textContent!, /Ladda upp partnerbild/);
    await act(async () => button('Add meal').click());
    assert.match(host.textContent!, /receptbild och instruktioner/);
    await act(async () => button('Spara partnerkatalog').click());
    assert.equal(saved.partners.length, 1);
    assert.equal(saved.partners[0].enabled, false);
    assert.equal(saved.partners[0].recipes.length, 1);
    assert.equal(changed, false);
    assert.match(host.textContent!, /Katalog sparad på servern/);
  } finally {
    await act(async () => root.unmount());
    await window.happyDOM.close();
  }
});
