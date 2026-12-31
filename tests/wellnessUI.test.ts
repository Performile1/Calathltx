import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement, act } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Window } from 'happy-dom';
import { DemoMealPlanner } from '../src/components/MemberWellness';
import { CoachChat } from '../src/components/TrainingAssistant';
import { NutrientSummary } from '../src/components/MealPlanner';
test('meal source attribution and consent-gated coach are clear without fake family billing or notifications', () => {
  const html = renderToStaticMarkup(createElement(DemoMealPlanner));
  assert.match(html, /Livsmedelsverket/);
  assert.match(html, /CC BY 4.0/);
  assert.match(html, /no saving/);
  assert.doesNotMatch(
    html,
    /Chef-approved|automatically charged|payment successful/
  );
  const chat = renderToStaticMarkup(
    createElement(CoachChat, { consent: false, dirty: false })
  );
  assert.match(chat, /disabled/);
  assert.match(chat, /Vercel AI Gateway/);
  assert.match(chat, /Spara samtycke/);
  assert.match(chat, /inte automatiskt/);
});
test('meal calories use grams and serving divisor without treating unknown values as zero', () => {
  const html = renderToStaticMarkup(
    createElement(NutrientSummary, {
      ingredients: [
        {
          id: 'cream',
          foodId: null,
          name: 'cream',
          source: 'manual',
          grams: 200,
          per100: {
            kcal: 300,
            protein: null,
            carbohydrate: 3,
            fat: 30,
            fibre: 0,
          },
        },
      ],
      servings: 2,
    })
  );
  assert.match(html, />300</);
  assert.match(html, />30</);
  assert.match(html, /—/);
});
test('manual meal editor can add and resize ingredients in isolated memory with no lookup or save', async () => {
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
  try {
    await act(async () => root.render(createElement(DemoMealPlanner)));
    const button = (text: string) =>
      [...host.querySelectorAll('button')].find((b) =>
        b.textContent?.includes(text)
      )!;
    await act(async () => button('Add meal').click());
    assert.match(host.textContent!, /Recipe servings/);
    await act(async () => button('Add manual food').click());
    assert.match(host.textContent!, /manual/);
    const input = (text: string) =>
      [...host.querySelectorAll('label')]
        .find((l) => l.textContent?.trim().startsWith(text))
        ?.querySelector('input')!;
    async function change(label: string, value: string) {
      await act(async () => {
        const field = input(label);
        Object.getOwnPropertyDescriptor(
          window.HTMLInputElement.prototype,
          'value'
        )!.set!.call(field, value);
        field.dispatchEvent(new window.Event('input', { bubbles: true }));
      });
    }
    await change('Gram', '50');
    await change('Energy (kcal)', '200');
    assert.match(host.querySelector('#meal-editor dl')!.textContent!, /100/);
    assert.equal(
      host
        .querySelector('#meal-planner input[role="combobox"]')!
        .hasAttribute('disabled'),
      true
    );
    assert.equal(host.querySelector('button[type="submit"]'), null);
  } finally {
    await act(async () => root.unmount());
    window.happyDOM.abort();
  }
});
