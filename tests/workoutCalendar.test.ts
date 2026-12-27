import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  dayNumber,
  offsetDay,
  workoutMonthDays,
  completedWorkoutDays,
  canMarkWorkout,
  calendarWorkout,
  STREAK_MILESTONES,
} from '../src/utils/workoutCalendar.ts';
import {
  computeStreaks,
  computeGamification,
  getTodayIso,
} from '../src/services/gamificationStore.ts';
import { GAMIFICATION_COPY } from '../src/data/gamificationI18n.ts';
import type { WorkoutLog } from '../src/types/calcomp.ts';
const workout = (date: string, completed = true): WorkoutLog => ({
  id: `test-${date}`,
  date,
  title: 'Test workout',
  mode: 'circle',
  durationMin: 15,
  exercises: [],
  completed,
});

test('calendar date arithmetic validates leap years and crosses month/year boundaries without timezone shifts', () => {
  assert.notEqual(dayNumber('2028-02-29'), null);
  for (const invalid of [
    '2026-02-29',
    '2026-04-31',
    '2026-13-01',
    '2026-01-00',
    '2026-1-01',
    'today',
    '2026-12-27T00:00:00Z',
  ])
    assert.equal(dayNumber(invalid), null, invalid);
  assert.equal(offsetDay('2027-01-01', -1), '2026-12-31');
  assert.equal(offsetDay('2028-02-28', 1), '2028-02-29');
  assert.equal(offsetDay('2026-03-29', 1), '2026-03-30');
  const feb = workoutMonthDays(2028, 1);
  assert.equal(feb.length, 42);
  assert.equal(feb.filter((d) => d.inMonth).length, 29);
  assert.equal(new Date(`${feb[0].date}T12:00:00Z`).getUTCDay(), 1);
  assert.throws(() => workoutMonthDays(2026, 12));
});
test('only completed valid non-future days count; duplicates do not lengthen streaks', () => {
  const logs = [
    workout('2026-12-25'),
    workout('2026-12-25'),
    workout('2026-12-26'),
    workout('2026-12-27', false),
    workout('2026-12-28'),
    workout('2026-02-31'),
  ];
  assert.deepEqual(
    [...completedWorkoutDays(logs, '2026-12-27')],
    ['2026-12-25', '2026-12-26']
  );
  assert.deepEqual(computeStreaks(logs, '2026-12-27'), {
    currentStreak: 2,
    bestStreak: 2,
  });
  assert.deepEqual(computeStreaks(logs, '2026-12-30'), {
    currentStreak: 0,
    bestStreak: 2,
  });
  assert.deepEqual(
    computeStreaks(
      [workout('2026-12-31'), workout('2027-01-01')],
      '2027-01-01'
    ),
    { currentStreak: 2, bestStreak: 2 }
  );
  assert.deepEqual(computeStreaks([], '2026-12-27'), {
    currentStreak: 0,
    bestStreak: 0,
  });
});
test('manual calendar entries are explicit, bounded and cannot double-mark or mark future dates', () => {
  const today = '2026-12-27';
  assert.equal(canMarkWorkout([workout(today)], today, today), false);
  assert.equal(canMarkWorkout([], '2026-12-28', today), false);
  assert.equal(canMarkWorkout([], '2026-12-26', today), true);
  const entry = calendarWorkout(today, 20, 'Manual workout', today);
  assert.equal(entry.source, 'calendar');
  assert.equal(entry.completed, true);
  assert.equal(entry.durationMin, 20);
  assert.match(entry.notes!, /Self-reported/);
  for (const minutes of [0, 181, 15.5, NaN])
    assert.throws(() => calendarWorkout(today, minutes, 'Test', today));
  assert.throws(() => calendarWorkout('2026-12-28', 15, 'Test', today));
});
test('3,5,7,14,30-day milestones unlock on distinct consecutive days and recalculate after removal', () => {
  const today = getTodayIso();
  assert.deepEqual(STREAK_MILESTONES, [3, 5, 7, 14, 30]);
  for (const target of STREAK_MILESTONES) {
    const logs = Array.from({ length: target }, (_, index) =>
      workout(offsetDay(today, -index))
    );
    const summary = computeGamification(logs, 0, 0);
    const badge = summary.badges.find((b) => b.id === `streak_${target}`)!;
    assert.equal(badge.unlocked, true);
    assert.equal(badge.target, target);
    assert.equal(
      computeGamification(logs.slice(1), 0, 0).badges.find(
        (b) => b.id === `streak_${target}`
      )?.unlocked,
      false
    );
    for (const locale of ['en', 'sv', 'fr', 'de'] as const)
      assert.ok(GAMIFICATION_COPY[locale].badges[badge.id].title);
  }
  const invalid = computeGamification(
    [workout(offsetDay(today, 1)), workout('2026-02-31')],
    0,
    0
  );
  assert.equal(invalid.totalXp, 0);
});
