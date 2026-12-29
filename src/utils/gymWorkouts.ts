import type { WorkoutLog } from '../types/calcomp';
export interface GymRow {
  exercise: string;
  sets: number;
  reps: number;
  loadKg: number;
  rpe: number;
}
export interface GymWorkout {
  sourceId: string;
  date: string;
  title: string;
  minutes: number;
  bodyWeightKg?: number;
  notes: string;
  rows: GymRow[];
}
export const GYM_COLUMNS = [
  'workout_id',
  'date',
  'title',
  'duration_minutes',
  'body_weight_kg',
  'exercise',
  'sets',
  'reps',
  'load_kg',
  'rpe',
  'notes',
] as const;
export const GYM_TEMPLATE = '\ufeff' + GYM_COLUMNS.join(';') + '\r\n';
const finite = (v: number, min: number, max: number, integer = false) => {
  if (
    !Number.isFinite(v) ||
    v < min ||
    v > max ||
    (integer && !Number.isInteger(v))
  )
    throw Error(`Invalid gym number (${min}–${max})`);
  return v;
};
const bounded = (v: string, max: number) => {
  if (typeof v !== 'string' || !v.trim() || v.length > max)
    throw Error('Missing/too long workout text');
  return v.trim();
};
export function gymLog(
  input: GymWorkout,
  today = new Date().toISOString().slice(0, 10)
): WorkoutLog {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(input.date) ||
    !Number.isFinite(Date.parse(input.date)) ||
    new Date(input.date + 'T00:00:00Z').toISOString().slice(0, 10) !==
      input.date ||
    input.date > today ||
    input.date < '1900-01-01'
  )
    throw Error('Use a valid non-future date (YYYY-MM-DD)');
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,99}$/.test(input.sourceId))
    throw Error('workout_id must use letters/numbers/_/- (max 100)');
  if (!input.rows.length || input.rows.length > 60)
    throw Error('Use 1–60 exercise rows per workout');
  if (input.notes.length > 1000)
    throw Error('Workout notes: maximum 1000 characters');
  return {
    id: `gym_${input.sourceId}`,
    date: input.date,
    title: bounded(input.title, 140),
    mode: 'circle',
    source: 'gym',
    durationMin: finite(input.minutes, 1, 180),
    completed: true,
    notes: input.notes,
    ...(input.bodyWeightKg === undefined
      ? {}
      : { bodyWeightKg: finite(input.bodyWeightKg, 20, 500) }),
    exercises: input.rows.map((r, i) => {
      const sets = finite(r.sets, 1, 100, true),
        reps = finite(r.reps, 1, 1000, true),
        loadKg = finite(r.loadKg, 0, 1000),
        rpe = finite(r.rpe, 0, 10);
      return {
        id: `gymexercise_${i}`,
        name: bounded(r.exercise, 140),
        sets,
        reps,
        loadKg,
        rpe,
        repsOrSec: `${sets} × ${reps} reps · ${loadKg} kg`,
      };
    }),
  };
}
function table(text: string): string[][] {
  if (text.length > 1000000) throw Error('CSV maximum 1 MB');
  text = text.replace(/^\ufeff/, '');
  const delimiter = text.slice(0, text.indexOf('\n') + 1).includes(';')
    ? ';'
    : ',';
  const rows: string[][] = [];
  let row: string[] = [],
    cell = '',
    quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quoted && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (quoted || cell === '') quoted = !quoted;
      else throw Error('Invalid CSV quotes');
    } else if (!quoted && (c === delimiter || c === '\n' || c === '\r')) {
      row.push(cell);
      cell = '';
      if (c !== delimiter) {
        if (c === '\r' && text[i + 1] === '\n') i++;
        if (row.some((v) => v.trim())) rows.push(row);
        row = [];
        if (rows.length > 2001) throw Error('Maximum 2000 CSV rows');
      }
    } else cell += c;
  }
  if (quoted) throw Error('Unclosed CSV quote');
  if (cell || row.length) {
    row.push(cell);
    if (row.some((v) => v.trim())) rows.push(row);
  }
  return rows;
}
export function parseGymCsv(text: string, today?: string): WorkoutLog[] {
  const [header, ...rows] = table(text);
  if (
    !header ||
    GYM_COLUMNS.some((v, i) => v !== header[i]?.trim()) ||
    header.length !== GYM_COLUMNS.length
  )
    throw Error('Use the downloadable CSV column template');
  if (!rows.length) throw Error('CSV contains no workouts');
  const groups = new Map<string, GymWorkout>();
  for (const row of rows) {
    if (row.length !== GYM_COLUMNS.length)
      throw Error('CSV column count mismatch');
    const [
      sourceId,
      date,
      title,
      minutes,
      weight,
      exercise,
      sets,
      reps,
      loadKg,
      rpe,
      notes,
    ] = row;
    const num = (v: string) => {
      if (!v.trim()) throw Error('Required numeric column is empty');
      return Number(v.replace(',', '.'));
    };
    const entry: GymWorkout = {
      sourceId,
      date,
      title,
      minutes: num(minutes),
      bodyWeightKg: weight.trim() ? num(weight) : undefined,
      notes,
      rows: [],
    };
    const prior = groups.get(sourceId);
    if (
      prior &&
      JSON.stringify({ ...prior, rows: [] }) !== JSON.stringify(entry)
    )
      throw Error(`Conflicting workout metadata for ${sourceId}`);
    const group = prior || entry;
    group.rows.push({
      exercise,
      sets: num(sets),
      reps: num(reps),
      loadKg: num(loadKg),
      rpe: num(rpe),
    });
    groups.set(sourceId, group);
    if (groups.size > 100) throw Error('Maximum 100 workouts per import');
  }
  return [...groups.values()].map((v) => gymLog(v, today));
}
export function gymDuplicates(incoming: WorkoutLog[], existing: WorkoutLog[]) {
  return incoming
    .filter((w) =>
      existing.some(
        (old) =>
          old.id === w.id ||
          (old.date === w.date &&
            old.title === w.title &&
            old.durationMin === w.durationMin &&
            JSON.stringify(old.exercises.map((e) => [e.name, e.repsOrSec])) ===
              JSON.stringify(w.exercises.map((e) => [e.name, e.repsOrSec])))
      )
    )
    .map((w) => w.id);
}
const csvCell = (value: unknown) => {
  let text = String(value ?? '');
  if (/^[=+@\-\t\r]/.test(text)) text = "'" + text;
  return /[;"\r\n]/.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text;
};
export function exportGymCsv(logs: WorkoutLog[]) {
  const rows = logs
    .filter((w) => w.source === 'gym')
    .flatMap((w) =>
      w.exercises.map((e) =>
        [
          w.id.replace(/^gym_/, ''),
          w.date,
          w.title,
          w.durationMin,
          w.bodyWeightKg ?? '',
          e.name,
          e.sets ?? '',
          e.reps ?? '',
          e.loadKg ?? '',
          e.rpe,
          w.notes ?? '',
        ]
          .map(csvCell)
          .join(';')
      )
    );
  return '\ufeff' + [GYM_COLUMNS.join(';'), ...rows].join('\r\n') + '\r\n';
}
export function downloadGymCsv(text: string, name: string) {
  const url = URL.createObjectURL(
    new Blob([text], { type: 'text/csv;charset=utf-8' })
  );
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export function appendWorkoutSafely(
  previous: WorkoutLog[],
  log: WorkoutLog
): WorkoutLog[] {
  return previous.some((w) => w.id === log.id) ? previous : [log, ...previous];
}
