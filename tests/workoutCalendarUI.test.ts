import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Window } from 'happy-dom';
import { act, createElement, useState } from 'react';
import { WorkoutCalendar } from '../src/components/WorkoutCalendar.tsx';
import type { WorkoutLog } from '../src/types/calcomp.ts';
import { offsetDay } from '../src/utils/workoutCalendar.ts';

test('calendar automatically marks logs, adds one manual day, unlocks five days and removes only its manual entry', async () => {
  const window = new Window({ url: 'https://example.com' });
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
  const today = '2026-12-27';
  let logs: WorkoutLog[] = [];
  function Harness() {
    const [workouts, setWorkouts] = useState<WorkoutLog[]>(() =>
      Array.from({ length: 4 }, (_, i) => ({
        id: `timer-${i}`,
        date: offsetDay(today, -(i + 1)),
        title: 'Timer workout',
        mode: 'circle',
        durationMin: 15,
        exercises: [],
        completed: true,
      }))
    );
    logs = workouts;
    return createElement(WorkoutCalendar, {
      today,
      workouts,
      onLogWorkout: (entry) =>
        setWorkouts((previous) => [
          ...previous,
          { ...entry, id: 'manual-test' },
        ]),
      onDeleteWorkout: (id) =>
        setWorkouts((previous) => previous.filter((w) => w.id !== id)),
    });
  }
  try {
    await act(async () => {
      root.render(createElement(Harness));
    });
    assert.equal(
      host.querySelectorAll('button[aria-label$="Workout completed"]').length,
      4
    );
    assert.equal(
      host.querySelectorAll(
        'button[aria-label$="No completed workout logged"][disabled]'
      ).length > 0,
      true
    );
    assert.match(host.textContent!, /Current streak: 4 days/);
    await act(async () => {
      host
        .querySelector('form')!
        .dispatchEvent(
          new window.Event('submit', { bubbles: true, cancelable: true })
        );
    });
    assert.equal(logs.length, 5);
    assert.equal(logs.find((w) => w.id === 'manual-test')?.source, 'calendar');
    assert.equal(
      host.querySelectorAll('button[aria-label$="Workout completed"]').length,
      5
    );
    assert.equal(host.querySelector('form'), null);
    assert.match(host.textContent!, /Current streak: 5 days/);
    assert.match(host.textContent!, /★ 5 days · Unlocked/);
    Object.defineProperty(window, 'confirm', {
      configurable: true,
      value: () => true,
    });
    await act(async () => {
      [...host.querySelectorAll('button')]
        .find((b) => b.textContent === 'Remove manual calendar entry')!
        .click();
    });
    assert.equal(logs.length, 4);
    assert.ok(logs.every((w) => w.id.startsWith('timer-')));
    assert.match(host.textContent!, /Current streak: 4 days/);
    await act(async () => {
      host
        .querySelector('button[aria-label="Previous month"]')!
        .dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    });
    assert.match(host.textContent!, /November 2026/);
  } finally {
    await act(async () => {
      root.unmount();
    });
    await window.happyDOM.close();
  }
});
