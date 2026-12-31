import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  mealInsights,
  servingNutrition,
  shiftMealDate,
  mealIntakeReceiptMatches,
} from '../src/utils/mealInsights';
import type { Meal } from '../src/types/wellness';
export const sampleMeal = (patch: Partial<Meal> = {}): Meal => ({
  id: 'meal',
  date: '2026-12-30',
  name: 'Rice recipe',
  servings: 4,
  ingredients: [
    {
      id: 'i',
      name: 'Ingredient',
      grams: 200,
      source: 'manual',
      foodId: null,
      per100: { kcal: 200, protein: 10, carbohydrate: 20, fat: 5, fibre: 2 },
    },
  ],
  ...patch,
});
test('old recipes remain planned; eaten portion math divides recipe yield and never counts full recipe by default', () => {
  const old = sampleMeal(),
    eaten = sampleMeal({ id: 'eaten', status: 'eaten', consumedServings: 1.5 });
  const before = JSON.stringify([old, eaten]);
  assert.equal(servingNutrition(old).kcal, 100);
  const result = mealInsights([old, eaten], '2026-12-29', 7, '2026-12-31');
  assert.equal(result.eatenCount, 1);
  assert.equal(result.plannedCount, 1);
  assert.equal(result.loggedDays, 1);
  assert.equal(result.daily[1].kcal, 150);
  assert.equal(result.daily[1].protein, 7.5);
  assert.equal(result.daily[0].kcal, null);
  assert.equal(JSON.stringify([old, eaten]), before);
});
test('missing nutrients stay unknown for a logged day, no-log day is not zero and partial totals are labelled', () => {
  const a = sampleMeal({ status: 'eaten', consumedServings: 1 }),
    b = sampleMeal({
      id: 'missing',
      date: '2026-12-31',
      status: 'eaten',
      consumedServings: 1,
    });
  b.ingredients[0].per100.protein = null;
  const result = mealInsights([a, b], '2026-12-29', 7, '2026-12-31');
  assert.equal(result.daily[2].protein, null);
  assert.equal(result.daily[2].kcal, 100);
  assert.equal(result.daily[0].count, 0);
  assert.equal(result.known.protein.sum, 5);
  assert.equal(result.known.protein.missingDays, 1);
  assert.equal(result.known.protein.completeDays, 1);
});
test('range spans year/leap boundaries; only valid non-future eaten quantities count; editing grams or undoing eaten updates totals', () => {
  assert.equal(shiftMealDate('2026-12-31', 1), '2027-01-01');
  assert.equal(shiftMealDate('2028-02-28', 1), '2028-02-29');
  const a = sampleMeal({ status: 'eaten', consumedServings: 2 }),
    future = sampleMeal({
      id: 'future',
      status: 'eaten',
      consumedServings: 1,
      date: '2027-01-01',
    }),
    bad = sampleMeal({ id: 'bad', status: 'eaten', consumedServings: 20 });
  const r = mealInsights([a, future, bad], '2026-12-29', 7, '2026-12-31');
  assert.equal(r.eatenCount, 1);
  assert.equal(r.known.kcal.sum, 200);
  a.ingredients[0].grams = 100;
  assert.equal(
    mealInsights([a], '2026-12-29', 7, '2026-12-31').known.kcal.sum,
    100
  );
  a.status = 'planned';
  assert.equal(mealInsights([a], '2026-12-29', 7, '2026-12-31').eatenCount, 0);
  assert.equal(mealInsights([], '2026-12-01', 30).daily.length, 30);
});

test('old backend stripping intake metadata is not accepted as saved, while legacy meals remain backwards compatible', () => {
  const eaten = sampleMeal({ status: 'eaten', consumedServings: 0.5 });
  assert.equal(mealIntakeReceiptMatches([eaten], [sampleMeal()]), false);
  assert.equal(
    mealIntakeReceiptMatches([eaten], [{ ...eaten, consumedServings: 1 }]),
    false
  );
  assert.equal(mealIntakeReceiptMatches([eaten], [eaten]), true);
  assert.equal(mealIntakeReceiptMatches([sampleMeal()], [sampleMeal()]), true);
});

test('import provenance must round-trip before save can be acknowledged',()=>{const recipe=sampleMeal({recipeNote:'Source note'});assert.equal(mealIntakeReceiptMatches([recipe],[sampleMeal()]),false);assert.equal(mealIntakeReceiptMatches([recipe],[recipe]),true);});
