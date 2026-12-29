import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  gymLog,
  parseGymCsv,
  exportGymCsv,
  gymDuplicates,
  GYM_TEMPLATE,
} from '../src/utils/gymWorkouts';
import {
  PRIVATE_DEFAULT,
  validateMemberData,
} from '../functions/memberData.js';
const input = {
  sourceId: 'workout-1',
  date: '2026-12-29',
  title: 'Gym strength',
  minutes: 45,
  bodyWeightKg: 92,
  notes: 'No health information',
  rows: [
    { exercise: 'Bench press', sets: 3, reps: 10, loadKg: 40, rpe: 7 },
    { exercise: 'Row', sets: 3, reps: 8, loadKg: 25, rpe: 6 },
  ],
};
test('blank Excel-compatible template has no fabricated data; manual gym values round-trip in CSV and server schema', () => {
  assert.equal(
    readFileSync(
      new URL('../public/templates/workouts.csv', import.meta.url),
      'utf8'
    ),
    GYM_TEMPLATE
  );
  const log = gymLog(input, '2026-12-29');
  assert.equal(log.source, 'gym');
  assert.equal(log.exercises[0].loadKg, 40);
  assert.match(log.exercises[0].repsOrSec, /3 × 10 reps/);
  const parsed = parseGymCsv(exportGymCsv([log]), '2026-12-29');
  assert.deepEqual(parsed, [log]);
  const state = { ...structuredClone(PRIVATE_DEFAULT), workouts: [log] };
  const saved = validateMemberData(state, 'alice', '2026-12-29');
  assert.equal(saved.workouts[0].source, 'gym');
  assert.equal(saved.workouts[0].exercises[0].sets, 3);
  assert.equal(saved.workouts[0].exercises[0].reps, 10);
  assert.equal(saved.workouts[0].exercises[0].loadKg, 40);
  assert.equal(saved.workouts[0].bodyWeightKg, 92);
});
test('CSV handles quoted multiline notes, semicolon/comma delimiter and decimal comma with bounded validation', () => {
  const log = gymLog(
    {
      ...input,
      notes: 'Line 1; extra\nLine "2"',
      rows: [{ ...input.rows[0], loadKg: 12.5 }],
    },
    '2026-12-29'
  );
  assert.deepEqual(parseGymCsv(exportGymCsv([log]), '2026-12-29'), [log]);
  const csv = exportGymCsv([log]).replace('12.5', '12,5');
  assert.equal(parseGymCsv(csv, '2026-12-29')[0].exercises[0].loadKg, 12.5);
  const comma =
    'workout_id,date,title,duration_minutes,body_weight_kg,exercise,sets,reps,load_kg,rpe,notes\nabc,2026-12-28,Gym,30,,Press,3,8,40,7,';
  assert.equal(parseGymCsv(comma, '2026-12-29').length, 1);
  for (const csv of [
    GYM_TEMPLATE,
    'bad;columns\na;b',
    'x'.repeat(1000001),
    exportGymCsv([log]).replace('2026-12-29', '2030-01-01'),
    exportGymCsv([log]) + '"unclosed',
  ])
    assert.throws(() => parseGymCsv(csv, '2026-12-29'));
  for (const patch of [
    { minutes: 0 },
    { sourceId: '../bad' },
    { date: '2026-02-30' },
    { rows: [] },
    { rows: [{ ...input.rows[0], sets: 1.5 }] },
    { rows: [{ ...input.rows[0], loadKg: -1 }] },
  ])
    assert.throws(() => gymLog({ ...input, ...patch }, '2026-12-29'));
});
test('CSV duplicate preview never needs an overwrite, detects ID or equivalent log, export neutralizes formula injection', () => {
  const log = gymLog(input, '2026-12-29');
  assert.deepEqual(gymDuplicates([log], [log]), [log.id]);
  assert.deepEqual(gymDuplicates([{ ...log, id: 'another' }], [log]), [
    'another',
  ]);
  const malicious = gymLog(
    { ...input, title: '=HYPERLINK("bad")' },
    '2026-12-29'
  );
  assert.match(exportGymCsv([malicious]), /'=HYPERLINK/);
});
