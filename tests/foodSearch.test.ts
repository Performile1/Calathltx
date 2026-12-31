import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement, act } from 'react';
import { Window } from 'happy-dom';
import { FoodSearch, foodSearchError } from '../src/components/FoodSearch';
async function harness(lookup: any) {
  const window = new Window({ url: 'https://example.test' });
  for (const k of [
    'window',
    'document',
    'navigator',
    'HTMLElement',
    'Event',
    'MouseEvent',
    'KeyboardEvent',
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
  const added: any[] = [];
  await act(async () =>
    root.render(
      createElement(FoodSearch, { lookup, onAdd: (f) => added.push(f) })
    )
  );
  const input = host.querySelector('input[role="combobox"]')!;
  return {
    window,
    host,
    root,
    added,
    input,
    type: async (value: string) => {
      await act(async () => {
        Object.getOwnPropertyDescriptor(
          window.HTMLInputElement.prototype,
          'value'
        )!.set!.call(input, value);
        input.dispatchEvent(new window.Event('input', { bubbles: true }));
      });
    },
    wait: async () =>
      act(async () => {
        await new Promise((r) => setTimeout(r, 560));
      }),
    close: async () => {
      await act(async () => root.unmount());
      await window.happyDOM.close();
    },
  };
}
const food = {
  foodId: 3,
  name: 'Grädde',
  source: 'Livsmedelsverket',
  per100: { kcal: 300, protein: 2, carbohydrate: 3, fat: 30, fibre: 0 },
};
test('debounced suggestions support keyboard choice and require explicit grams confirmation before adding', async () => {
  const queries: string[] = [];
  const h = await harness({
    search: async (q: string) => {
      queries.push(q);
      return [{ id: 3, name: 'Grädde' }];
    },
    details: async () => food,
  });
  try {
    await h.type('g');
    await h.wait();
    assert.equal(queries.length, 0);
    await h.type('gr');
    await h.type('gradde');
    await h.wait();
    assert.deepEqual(queries, ['gradde']);
    assert.ok(h.host.querySelector('[role="option"]'));
    await act(async () => {
      h.input.dispatchEvent(
        new h.window.KeyboardEvent('keydown', {
          key: 'ArrowDown',
          bubbles: true,
        })
      );
    });
    await act(async () => {
      h.input.dispatchEvent(
        new h.window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true })
      );
    });
    assert.equal(h.added.length, 0);
    assert.match(h.host.textContent!, /No ingredient added yet/);
    const grams = h.host.querySelector('input[inputmode="decimal"]')!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(
        h.window.HTMLInputElement.prototype,
        'value'
      )!.set!.call(grams, '50');
      grams.dispatchEvent(new h.window.Event('input', { bubbles: true }));
    });
    const add = [...h.host.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Add ingredient')
    )!;
    await act(async () => add.click());
    assert.equal(h.added.length, 1);
    assert.equal(h.added[0].grams, 50);
    assert.equal(h.added[0].foodId, 3);
    assert.equal((h.input as any).value, '');
  } finally {
    await h.close();
  }
});
test('late earlier results cannot replace newer suggestions or add an item to an unmounted meal', async () => {
  let older: (v: any) => void = () => {};
  const h = await harness({
    search: (q: string) =>
      q === 'gr'
        ? new Promise((r) => {
            older = r;
          })
        : Promise.resolve([{ id: 4, name: 'Kyckling kokt' }]),
    details: async () => food,
  });
  try {
    await h.type('gr');
    await h.wait();
    await h.type('kyckling');
    await h.wait();
    assert.match(h.host.textContent!, /Kyckling kokt/);
    await act(async () => older([{ id: 3, name: 'Grädde' }]));
    assert.doesNotMatch(h.host.textContent!, /Grädde/);
    await act(async () => {
      h.input.dispatchEvent(
        new h.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
      );
    });
    assert.equal(
      h.host.querySelector('[role="listbox"]')!.hasAttribute('hidden'),
      true
    );
    assert.equal(h.added.length, 0);
  } finally {
    await h.close();
  }
});
test('lookup failures retain query and present retry rather than pretend no matches', async () => {
  let calls = 0;
  const h = await harness({
    search: async () => {
      calls++;
      if (calls === 1) throw Error('internal');
      return [];
    },
    details: async () => food,
  });
  try {
    await h.type('gradde');
    await h.wait();
    assert.ok(h.host.querySelector('[role="alert"]'));
    assert.equal((h.input as any).value, 'gradde');
    const retry = [...h.host.querySelectorAll('button')].find(
      (b) => b.textContent === 'Retry search'
    )!;
    await act(async () => retry.click());
    await h.wait();
    assert.equal(calls, 2);
    assert.match(h.host.textContent!, /No matches/);
    assert.equal(h.added.length, 0);
  } finally {
    await h.close();
  }
});
test('error feedback distinguishes missing backend and login without leaking arbitrary server messages', () => {
  assert.match(foodSearchError(Error('Unknown operation.'), true), /community/);
  assert.match(
    foodSearchError({ code: 'functions/unauthenticated' }, false),
    /Sign in again/
  );
  assert.doesNotMatch(
    foodSearchError(Error('private raw payload'), false),
    /private raw/
  );
});

test('pending nutrient selection cannot append to a meal after its search unmounts', async () => {
  let finish: (v: any) => void = () => {};
  const h = await harness({
    search: async () => [{ id: 3, name: 'Grädde' }],
    details: () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  });
  try {
    await h.type('gr');
    await h.wait();
    const option = h.host.querySelector('[role="option"] button')!;
    await act(async () =>
      option.dispatchEvent(new h.window.MouseEvent('click', { bubbles: true }))
    );
    await act(async () => h.root.render(null));
    await act(async () => finish(food));
    assert.equal(h.added.length, 0);
    assert.equal(h.host.textContent, '');
  } finally {
    await h.close();
  }
});
