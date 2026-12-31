import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRecipeIngredients } from './recipeIngredients.js';
import { createFoodSource } from './foodData.js';
import { validateMealPartners, mealPartnerAction } from './mealPartners.js';
import { harness } from '../tests/support/wellnessHarness.mjs';
const row = (patch = {}) => ({
  nummer: 1,
  namn: 'Ingredient',
  viktforetillagning: 200,
  vikteftertillagning: 170,
  viktforetillagningtotalt: 300,
  vikteftertillagningtotalt: 280,
  ...patch,
});
test('official repeated retention entries collapse without duplicate gram totals; before-cooking quantities kept separate from yield', () => {
  const parsed = parseRecipeIngredients([
    row(),
    row({ faktor: 0.6, naringsamnesNamn: 'Vitamin' }),
    row({ nummer: 2, namn: 'Water', viktforetillagning: 100 }),
  ]);
  assert.equal(parsed.ingredients.length, 2);
  assert.equal(parsed.ingredients[0].grams, 200);
  assert.equal(parsed.beforeTotal, 300);
  assert.equal(parsed.afterTotal, 280);
  assert.equal(parseRecipeIngredients([]).available, false);
});
test('unsupported/missing/conflicting recipe weights fail closed rather than guessing', () => {
  for (const data of [
    { ingredients: [] },
    [row({ viktforetillagning: null })],
    [row({ viktforetillagning: -1 })],
    [row(), row({ viktforetillagning: 1 })],
    [row(), row({ nummer: 2, vikteftertillagningtotalt: 999 })],
    Array.from({ length: 31 }, (_, i) => row({ nummer: i + 1 })),
  ])
    assert.throws(() => parseRecipeIngredients(data));
});
test('source recipe availability uses official ingredient link and details resolve exact ingredient nutrient IDs', async () => {
  const calls = [];
  const source = createFoodSource(async (u) => {
    calls.push(u);
    if (u.includes('/50?'))
      return Response.json({
        namn: 'Dish',
        version: '1',
        links: [{ rel: 'ingredienser' }],
      });
    if (u.includes('/50/ingredienser')) return Response.json([row()]);
    if (u.includes('/1/naringsvarden'))
      return Response.json([
        { euroFIRkod: 'ENERC', enhet: 'kcal', viktGram: 100, varde: 250 },
      ]);
    return Response.json({ namn: 'Source ingredient' });
  });
  const recipe = await source.foodRecipe(50);
  assert.equal(recipe.available, true);
  assert.equal(recipe.ingredients[0].foodId, 1);
  assert.equal(recipe.ingredients[0].grams, 200);
  assert.equal(recipe.ingredients[0].per100.kcal, 250);
  assert.ok(calls.some((u) => u.endsWith('/50/ingredienser?sprak=1')));
  const noData = createFoodSource(async () =>
    Response.json({ namn: 'Analyzed food', links: [] })
  );
  assert.equal((await noData.foodRecipe(4)).available, false);
});
const partner = () => ({
  id: 'partner',
  name: 'Meal kit',
  enabled: true,
  startsAt: '2026-01-01',
  endsAt: '2027-12-31',
  imageUrl: '',
  imageAlt: '',
  offerText: 'Reviewed offer',
  terms: 'Terms',
  affiliateUrl: 'https://example.test/?ref=calathltx',
  recipes: [
    {
      id: 'r1',
      name: 'Recipe',
      servings: 2,
      imageUrl: '',
      imageAlt: '',
      instructions: 'Cook with care',
      ingredients: [
        {
          id: 'i1',
          foodId: 5,
          name: 'Ingredient',
          grams: 100,
          source: 'Livsmedelsverket',
          per100: {
            kcal: 100,
            protein: null,
            carbohydrate: 10,
            fat: 3,
            fibre: null,
          },
        },
      ],
    },
  ],
});
test('partner recipes are bounded, credential-free HTTPS, tagged manual, no invented official nutrient claim', () => {
  const p = partner();
  const data = validateMealPartners(
    { revision: 0, partners: [p] },
    '2026-12-30'
  );
  assert.equal(data.partners[0].recipes[0].ingredients[0].foodId, null);
  assert.equal(data.partners[0].recipes[0].ingredients[0].source, 'manual');
  assert.equal(data.partners[0].recipes[0].ingredients[0].per100.protein, null);
  for (const change of [
    (p) => (p.affiliateUrl = 'javascript:alert(1)'),
    (p) => (p.affiliateUrl = 'https://user:secret@example.test'),
    (p) => (p.terms = ''),
    (p) => (p.recipes[0].ingredients = []),
    (p) => (p.imageUrl = 'https://example.test/image.png'),
  ]) {
    const p = partner();
    change(p);
    assert.throws(() =>
      validateMealPartners({ revision: 0, partners: [p] }, '2026-12-30')
    );
  }
});
test('partner catalog writes require owner, revision check and audit; members only receive enabled unexpired offers', async () => {
  const { db, store, now } = harness(),
    fail = (m) => {
      throw Error(m);
    },
    call = (action, payload = {}, admin = false) =>
      mealPartnerAction({
        action,
        payload,
        uid: admin ? 'owner' : 'alice',
        admin,
        db,
        now,
        fail,
      });
  await assert.rejects(
    call('saveMealPartners', { revision: 0, partners: [] }),
    /Administrator/
  );
  const p = partner(),
    draft = { ...partner(), id: 'draft', enabled: false },
    expired = { ...partner(), id: 'expired', endsAt: '2026-02-01' };
  const saved = await call(
    'saveMealPartners',
    { revision: 0, partners: [p, draft, expired] },
    true
  );
  assert.equal(saved.revision, 1);
  assert.deepEqual(
    (await call('listMealPartners')).partners.map((p) => p.id),
    ['partner']
  );
  await assert.rejects(
    call('saveMealPartners', { revision: 0, partners: [] }, true),
    /changed/
  );
  assert.ok(
    [...store.values()].some((v) => v.action === 'meal-partners-updated')
  );
  await assert.rejects(call('getMealPartners'), /Administrator/);
});

test('recipe fan-out reserves a larger authenticated food quota and rejects foreign targets', async () => {
  const h = harness();
  let calls = 0;
  const foods = {
    foodRecipe: async () => {
      calls++;
      return { available: false, ingredients: [] };
    },
  };
  for (let i = 0; i < 5; i++)
    await h.run('alice', 'foodRecipe', { id: 50 }, { foods });
  assert.equal(calls, 5);
  await assert.rejects(
    h.run('alice', 'foodRecipe', { id: 50 }, { foods }),
    /limit/
  );
  assert.equal(calls, 5);
  await assert.rejects(
    h.run('alice', 'foodRecipe', { id: 50, uid: 'bob' }, { foods }),
    /belongs/
  );
});
