import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement, act } from 'react';
import { Window } from 'happy-dom';
import { progressTrends } from '../src/utils/progressTrends';
import { ProgressionDashboard } from '../src/components/ProgressionDashboard';
import { DEFAULT_PROFILE } from '../src/services/localStore';
import type { WorkoutLog, BodyMeasurement } from '../src/types/calcomp';
const workout = (
  id: string,
  date: string,
  weight?: number,
  completed = true
): WorkoutLog => ({
  id,
  date,
  title: `Workout ${id}`,
  mode: 'circle',
  durationMin: 15,
  completed,
  exercises: [],
  ...(weight == null ? {} : { bodyWeightKg: weight }),
});
test('weight trend includes logged workout weight and prioritizes explicit same-day measurements without mutating history', () => {
  const workouts = [
      workout('new', '2026-12-30', 92),
      workout('old', '2026-12-29'),
    ],
    measurements: BodyMeasurement[] = [
      { id: 'm', date: '2026-12-29', weightKg: 93 },
    ];
  const before = JSON.stringify({ workouts, measurements });
  const p = progressTrends(workouts, measurements, '2026-12-30');
  assert.deepEqual(p.weights, [
    { date: '2026-12-29', vikt: 93, source: 'measurement' },
    { date: '2026-12-30', vikt: 92, source: 'workout' },
  ]);
  assert.deepEqual(p.months, [{ month: '2026-12', pass: 2 }]);
  measurements.push({ id: 'm2', date: '2026-12-30', weightKg: 91.5 });
  assert.equal(
    progressTrends(workouts, measurements, '2026-12-30').weights.at(-1)?.vikt,
    91.5
  );
  measurements.pop();
  assert.equal(JSON.stringify({ workouts, measurements }), before);
});
test('trend counts every completed session once across months, including gym/calendar; excludes incomplete, invalid, future and duplicate IDs', () => {
  const logs = [
    workout('two', '2026-12-30', 92),
    { ...workout('gym', '2026-12-30', 93), source: 'gym' as const },
    { ...workout('calendar', '2026-11-29'), source: 'calendar' as const },
    workout('no', '2026-12-28', 88, false),
    workout('future', '2027-01-01', 87),
    workout('invalid', '2026-02-30', 86),
    workout('two', '2026-12-30', 92),
  ];
  const p = progressTrends(logs, [], '2026-12-30');
  assert.equal(p.completed.length, 3);
  assert.deepEqual(p.months, [
    { month: '2026-11', pass: 1 },
    { month: '2026-12', pass: 2 },
  ]);
  assert.equal(p.weights.length, 1);
  assert.equal(progressTrends([], [], '2026-12-30').weights.length, 0);
});
test('adding/removing workouts updates chart readback, month totals and recent history from same inputs without a reload', async () => {
  const window = new Window({ url: 'https://example.test/?page=dashboard' });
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
  const props = {
    plan: 'pro' as const,
    profile: DEFAULT_PROFILE,
    photos: [],
    onAddMeasurement: () => {},
    onAddPhoto: () => true,
    onDeletePhoto: () => {},
    onDeleteWorkout: () => {},
    onUpgradeClick: () => {},
    measurements: [{ id: 'm1', date: '2026-12-28', weightKg: 94 }],
  };
  const render = (logs: WorkoutLog[]) =>
    act(async () =>
      root.render(
        createElement(ProgressionDashboard, { ...props, workouts: logs })
      )
    );
  try {
    await render([workout('old', '2026-12-29')]);
    assert.match(host.textContent!, /1 completed workouts total/);
    await render([
      workout('new', '2026-12-30', 92),
      workout('old', '2026-12-29'),
    ]);
    assert.match(host.textContent!, /2 dates with weight/);
    assert.match(host.textContent!, /2 completed workouts total/);
    assert.match(host.textContent!, /2026-12: 2/);
    const data = [...host.querySelectorAll('details')].find(
      (d) => d.querySelector('summary')?.textContent === 'View weight data'
    )!;
    assert.match(data.textContent!, /92.*Workout body weight/);
    assert.match(host.textContent!, /Workout new/);
    await render([workout('old', '2026-12-29')]);
    assert.match(host.textContent!, /1 dates with weight/);
    assert.doesNotMatch(host.textContent!, /Workout new/);
  } finally {
    await act(async () => root.unmount());
    await window.happyDOM.close();
  }
});
