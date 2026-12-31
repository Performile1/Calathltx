import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement, act, useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Window } from 'happy-dom';
import { MealsEditor } from '../src/components/MealPlanner';
import { MealNutritionCharts } from '../src/components/MealNutritionCharts';
import { MealJournal } from '../src/components/MealJournal';
import type { Wellness, Meal } from '../src/types/wellness';
const day = () => new Date().toLocaleDateString('sv-SE');
const recipe = (patch: Partial<Meal> = {}): Meal => ({
  id: 'recipe',
  date: day(),
  name: 'Lunch recipe',
  servings: 2,
  ingredients: [
    {
      id: 'ingredient',
      name: 'Cream',
      grams: 200,
      source: 'manual',
      foodId: null,
      per100: { kcal: 300, protein: 2, carbohydrate: 3, fat: 30, fibre: 0 },
    },
  ],
  ...patch,
});
test('nutrition overview never treats planned old recipes as eaten and offers accessible missing-data readback', () => {
  const html = renderToStaticMarkup(
    createElement(MealNutritionCharts, {
      meals: [recipe()],
      start: day(),
      days: 7,
    })
  );
  assert.match(html, /No eaten meals logged/);
  assert.match(html, /Planned recipes are excluded/);
  assert.match(html, /not zero food/);
  assert.match(html, /View nutrition data/);
  assert.doesNotMatch(html, /recharts-wrapper/);
});
test('meal cards show date, planned/eaten amount, per-serving sources and explicit edit control without making save claims', () => {
  const html = renderToStaticMarkup(
    createElement(MealJournal, {
      meals: [
        recipe(),
        recipe({
          id: 'logged',
          name: 'Dinner',
          status: 'eaten',
          consumedServings: 0.5,
        }),
      ],
      start: day(),
      end: day(),
      selected: '',
      onEdit: () => {},
    })
  );
  assert.match(html, /Planned/);
  assert.match(html, /Eaten/);
  assert.match(html, /0.5 serving/);
  assert.match(html, /Cream \(200 g\)/);
  assert.match(html, /Edit meal: Dinner/);
  assert.doesNotMatch(html, /Saved on server/);
});
test('journal filter/edit, eaten quantity and undo recalculate graphs in draft while legacy recipe is initially planned', async () => {
  const window = new Window({
    url: 'https://example.test/?demo=pro&tab=wellness',
  });
  for (const k of [
    'window',
    'document',
    'navigator',
    'HTMLElement',
    'Event',
    'MouseEvent',
    'ResizeObserver',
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
  let saved: Wellness;
  function Harness() {
    const [s, setS] = useState<Wellness>({
      meals: [recipe()],
      recovery: [],
      goal: { daysPerWeek: 3, focus: 'consistency', encouragement: false },
      coachConsent: false,
    });
    saved = s;
    return createElement(MealsEditor, {
      state: s,
      onChange: setS,
      lookupEnabled: false,
    });
  }
  try {
    await act(async () => root.render(createElement(Harness)));
    assert.match(host.textContent!, /No eaten meals logged/);
    assert.equal(saved!.meals[0].status, undefined);
    await act(async () =>
      host
        .querySelector<import('happy-dom').HTMLButtonElement>(
          'button[aria-label="Edit meal: Lunch recipe"]'
        )!
        .click()
    );
    const eat = () =>
      [...host.querySelectorAll('button')].find((b) =>
        b.textContent?.includes('Log 1 serving as eaten')
      )!;
    await act(async () => eat().click());
    assert.equal(saved!.meals[0].status, 'eaten');
    assert.equal(saved!.meals[0].consumedServings, 1);
    assert.match(host.textContent!, /Marked as eaten/);
    const amount = [...host.querySelectorAll('label')]
      .find((l) => l.textContent?.startsWith('Servings I ate'))!
      .querySelector('input')!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        'value'
      )!.set!.call(amount, '0.5');
      amount.dispatchEvent(new window.Event('input', { bubbles: true }));
    });
    assert.equal(saved!.meals[0].consumedServings, 0.5);
    const row = [...host.querySelectorAll('table tbody tr')].find((r) =>
      r.textContent?.includes(day())
    )!;
    assert.match(row.textContent!, /150/);
    await act(async () =>
      [...host.querySelectorAll('button')]
        .find((b) => b.textContent?.includes('Undo: planned only'))!
        .click()
    );
    assert.equal(saved!.meals[0].status, 'planned');
    assert.match(host.textContent!, /No eaten meals logged/);
    assert.equal(saved!.meals[0].ingredients[0].grams, 200);
  } finally {
    await act(async () => root.unmount());
    await window.happyDOM.close();
  }
});
