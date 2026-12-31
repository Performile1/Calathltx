import { test } from 'node:test';
import assert from 'node:assert/strict';
import { act, createElement, useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Window } from 'happy-dom';
import {
  I18nContext,
  DICTIONARIES,
  formatLocaleDate,
  formatLocaleNumber,
} from '../src/i18n';
import { MEAL_COPY, mealText, type MealTextKey } from '../src/i18n/meals';
import type { Locale } from '../src/types/calcomp';
import { MealsEditor, NutrientSummary } from '../src/components/MealPlanner';
import { RecipeImport } from '../src/components/RecipeImport';
import { MemberWellness } from '../src/components/MemberWellness';
import { foodSearchError } from '../src/components/FoodSearch';
import { DashboardViews } from '../src/components/DashboardViews';
import { DashboardQuickNav } from '../src/components/DashboardQuickNav';
import { WELLNESS_DEFAULT } from '../functions/wellnessDomain.js';
import type { Wellness } from '../src/types/wellness';
const locales: Locale[] = ['sv', 'en', 'fr', 'de'];
function provider(locale: Locale, children: ReturnType<typeof createElement>) {
  return createElement(I18nContext.Provider, {
    value: {
      locale,
      t: DICTIONARIES[locale],
      setLocale: () => {},
      formatDate: (d) => formatLocaleDate(d, locale),
      formatNumber: (n, d) => formatLocaleNumber(n, locale, d),
    },
    children,
  });
}
test('meal catalog supplies every supported locale and retains interpolation placeholders', () => {
  for (const [key, translations] of Object.entries(MEAL_COPY)) {
    for (const locale of locales) {
      assert.ok(translations[locale].trim(), `${key}/${locale}`);
      assert.deepEqual(
        [...translations[locale].matchAll(/\{(\w+)\}/g)]
          .map((m) => m[1])
          .sort(),
        [...key.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort()
      );
    }
  }
});
for (const locale of locales)
  test(`meal lists, charts, source hint, recipe controls and save/loading navigation follow ${locale}`, () => {
    const state = structuredClone(WELLNESS_DEFAULT) as Wellness;
    const html = renderToStaticMarkup(
      provider(
        locale,
        createElement(MealsEditor, {
          state,
          onChange: () => {},
          lookupEnabled: false,
        })
      )
    );
    for (const key of [
      'Meal planner',
      'Add meal',
      'Your meals',
      'Your logged eating',
      'View nutrition data and missing values',
    ] as MealTextKey[])
      assert.ok(html.includes(mealText(locale, key)), key);
    assert.doesNotMatch(
      html,
      /Måltidsplanerare \/ Meal planner|Kolhydrater \/ carbs|Livsmedel \/ Food/
    );
    const recipe = renderToStaticMarkup(
      provider(
        locale,
        createElement(RecipeImport, { foodId: 1, onImport: () => {} })
      )
    );
    assert.ok(recipe.includes(mealText(locale, 'Review ingredient recipe')));
    const loading = renderToStaticMarkup(
      provider(locale, createElement(MemberWellness))
    );
    assert.ok(
      loading.includes(mealText(locale, 'Loading your private account…'))
    );
    const nav = renderToStaticMarkup(
      provider(
        locale,
        createElement(DashboardViews, {
          children: createElement(DashboardQuickNav),
        })
      )
    );
    assert.ok(nav.includes(mealText(locale, 'Meals & nutrition').replaceAll('&', '&amp;')));
    assert.equal(
      foodSearchError({ code: 'functions/unauthenticated' }, locale),
      mealText(locale, 'Sign in again to search. Your meal draft is retained.')
    );
    assert.equal(
      foodSearchError(new Error('private server detail'), locale),
      mealText(
        locale,
        'Search could not finish. Retry or add a manual food below.'
      )
    );
    const nutrients = renderToStaticMarkup(
      provider(
        locale,
        createElement(NutrientSummary, { ingredients: [], servings: 1 })
      )
    );
    for (const key of [
      'Energy (kcal)',
      'Protein (g)',
      'Carbs (g)',
      'Fat (g)',
      'Fibre (g)',
    ] as MealTextKey[])
      assert.ok(nutrients.includes(mealText(locale, key)));
  });
test('switching EN→FR→DE→SV preserves edited meal/amount/source names and updates editor and shopping labels', async () => {
  const window = new Window({
    url: 'https://example.test/?demo=pro&tab=wellness',
  });
  for (const key of [
    'window',
    'document',
    'navigator',
    'HTMLElement',
    'Event',
    'MouseEvent',
    'ResizeObserver',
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
  let current: Wellness;
  function Harness() {
    const [state, setState] = useState<Wellness>(() =>
      structuredClone(WELLNESS_DEFAULT)
    );
    current = state;
    return createElement(MealsEditor, {
      state,
      onChange: setState,
      lookupEnabled: false,
    });
  }
  const render = (locale: Locale) =>
    root.render(provider(locale, createElement(Harness)));
  const click = (label: string) =>
    [...host.querySelectorAll('button')]
      .find((b) => b.textContent?.trim() === label)!
      .click();
  try {
    await act(async () => render('en'));
    await act(async () => click('Add meal'));
    await act(async () => click('Add manual food'));
    const editor = host.querySelector('#meal-editor')!;
    const input = (label: string) =>
      [...editor.querySelectorAll('label')]
        .find((l) => l.textContent?.trim().startsWith(label))!
        .querySelector('input')!;
    const change = async (field: ReturnType<typeof input>, value: string) =>
      act(async () => {
        Object.getOwnPropertyDescriptor(
          window.HTMLInputElement.prototype,
          'value'
        )!.set!.call(field, value);
        field.dispatchEvent(new window.Event('input', { bubbles: true }));
      });
    await change(input('Name'), 'Mitt eget recept');
    await change(input('Food'), 'Korv');
    await change(input('Grams'), '75');
    const before = JSON.stringify(current!);
    for (const locale of ['fr', 'de', 'sv', 'en'] as Locale[]) {
      await act(async () => render(locale));
      assert.equal(
        JSON.stringify(current!),
        before,
        'language switching must not write meals'
      );
      assert.ok(
        host.textContent!.includes(mealText(locale, 'Recipe servings'))
      );
      assert.ok(
        host.textContent!.includes(mealText(locale, 'Download shopping list'))
      );
      assert.ok(host.textContent!.includes(mealText(locale, 'Food')));
      assert.equal(
        editor.querySelector('input')!.value,
        'Mitt eget recept'
      );
      assert.ok(host.textContent!.includes('Korv'));
      assert.doesNotMatch(
        editor.textContent!,
        /Namn \/ Name|Livsmedel \/ Food|Ta bort \/ Remove|Per portion \/ Per serving/
      );
    }
  } finally {
    await act(async () => root.unmount());
    await window.happyDOM.close();
  }
});
