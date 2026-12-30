import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement, act } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Window } from 'happy-dom';
import { GymWorkouts } from '../src/components/GymWorkouts';
import { MemberOfferCard } from '../src/components/MemberOffer';
import { DEFAULT_MEMBER_OFFER } from '../functions/commercePolicy.js';
import {
  appendWorkoutSafely,
  gymLog,
  exportGymCsv,
} from '../src/utils/gymWorkouts';
test('manual gym form queues only own entered records, with no fabricated saved history', async () => {
  const window = new Window({ url: 'https://example.invalid' });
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
  const logs: any[] = [];
  try {
    await act(async () =>
      root.render(
        createElement(GymWorkouts, {
          workouts: [],
          weightKg: 92,
          onLogWorkout: (entry) => logs.push(entry),
        })
      )
    );
    assert.equal(logs.length, 0);
    assert.match(host.textContent!, /Download blank template/);
    async function input(label: string, value: string) {
      await act(async () => {
        const field = [...host.querySelectorAll('label')]
          .find((l) => l.textContent?.startsWith(label))!
          .querySelector('input')!;
        Object.getOwnPropertyDescriptor(
          window.HTMLInputElement.prototype,
          'value'
        )!.set!.call(field, value);
        field.dispatchEvent(new window.Event('input', { bubbles: true }));
      });
    }
    await input('Workout title', 'My gym session');
    await input('Exercise name', 'Bench press');
    await input('Load (kg)', '40');
    await act(async () => {
      host
        .querySelector('form')!
        .dispatchEvent(
          new window.Event('submit', { bubbles: true, cancelable: true })
        );
    });
    assert.equal(logs.length, 1);
    assert.equal(logs[0].source, 'gym');
    assert.equal(logs[0].bodyWeightKg, 92);
    assert.equal(logs[0].exercises[0].loadKg, 40);
    assert.match(host.textContent!, /queued for account saving/);
    assert.doesNotMatch(host.textContent!, /saved on server/);
  } finally {
    await act(async () => root.unmount());
    await window.happyDOM.close();
  }
});
test('batch log appends retain every workout and never overwrite existing duplicate IDs', () => {
  const make = (id: string) =>
    gymLog(
      {
        sourceId: id,
        date: '2026-12-29',
        title: 'Gym',
        minutes: 30,
        notes: '',
        rows: [{ exercise: 'Press', sets: 3, reps: 8, loadKg: 40, rpe: 7 }],
      },
      '2026-12-29'
    );
  let saved = [make('existing')];
  for (const log of [
    make('one'),
    make('two'),
    { ...make('existing'), title: 'Should not overwrite' },
  ])
    saved = appendWorkoutSafely(saved, log);
  assert.equal(saved.length, 3);
  assert.equal(saved.find((w) => w.id === 'gym_existing')?.title, 'Gym');
});
test('member mat CTA is full-width, paid by default, configurable without points or fake fulfillment', () => {
  const today = '2026-12-29';
  assert.equal(
    renderToStaticMarkup(
      createElement(MemberOfferCard, {
        offer: DEFAULT_MEMBER_OFFER as any,
        today,
      })
    ),
    ''
  );
  const offer = {
    ...DEFAULT_MEMBER_OFFER,
    enabled: true,
    stock: 20,
    body: 'Real campaign',
    terms: 'Confirmed conditions',
    shippingTerms: 'Reviewed shipping',
  };
  const html = renderToStaticMarkup(
    createElement(MemberOfferCard, { offer: offer as any, today })
  );
  assert.match(html, /w-full/);
  assert.match(html, /Paid membership required/);
  assert.match(html, /No partner points or automatic shipment/);
  assert.doesNotMatch(html, /Redeem|1 points|Partner reward/);
  assert.match(
    renderToStaticMarkup(
      createElement(MemberOfferCard, {
        offer: { ...offer, requiresPaid: false } as any,
        today,
      })
    ),
    /Paid membership not required/
  );
  assert.equal(
    renderToStaticMarkup(
      createElement(MemberOfferCard, {
        offer: { ...offer, stock: 0 } as any,
        today,
      })
    ),
    ''
  );
});

test('gym actions separate manual entry and reviewed import, with templates inside import and export count', () => {
  const html = renderToStaticMarkup(
    createElement(GymWorkouts, {
      workouts: [],
      weightKg: 92,
      onLogWorkout: () => {},
    })
  );
  assert.match(html, /Log gym workouts/);
  assert.match(html, /Log workout manually/);
  assert.match(html, /Import from Excel \/ CSV/);
  assert.match(html, /Choose CSV file/);
  assert.match(html, /XLSX\/XLS are not supported/);
  assert.match(html, /Existing duplicates are skipped/);
  assert.match(html, /Export gym workouts \(0\)/);
});

test('CSV selection only previews; explicit confirmation queues logs and duplicate IDs cannot import twice', async () => {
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
  const logs: any[] = [];
  const source = gymLog(
    {
      sourceId: 'csv-1',
      date: '2026-12-29',
      title: 'Imported strength',
      minutes: 30,
      notes: '',
      rows: [{ exercise: 'Row', sets: 3, reps: 8, loadKg: 25, rpe: 6 }],
    },
    '2026-12-30'
  );
  const render = (workouts: any[]) =>
    act(async () =>
      root.render(
        createElement(GymWorkouts, {
          workouts,
          weightKg: 92,
          onLogWorkout: (e) => logs.push(e),
        })
      )
    );
  async function select() {
    await act(async () => {
      const field = host.querySelector('input[type="file"]')!;
      Object.defineProperty(field, 'files', {
        configurable: true,
        value: [
          {
            name: 'my-workouts.csv',
            size: 300,
            text: async () => exportGymCsv([source]),
          },
        ],
      });
      field.dispatchEvent(new window.Event('change', { bubbles: true }));
    });
  }
  try {
    await render([]);
    await select();
    assert.equal(logs.length, 0);
    assert.match(host.textContent!, /my-workouts.csv/);
    assert.match(host.textContent!, /Review before import/);
    const confirm = [...host.querySelectorAll('button')].find(
      (b) => b.textContent === 'Add 1 workouts'
    )!;
    assert.ok(confirm);
    await act(async () => confirm.click());
    assert.equal(logs.length, 1);
    assert.equal(logs[0].importId, source.id);
    await render([source]);
    await select();
    const duplicate = [...host.querySelectorAll('button')].find(
      (b) => b.textContent === 'Add 0 workouts'
    )!;
    assert.equal(duplicate.disabled, true);
    assert.equal(logs.length, 1);
  } finally {
    await act(async () => root.unmount());
    await window.happyDOM.close();
  }
});
