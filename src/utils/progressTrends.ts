import type { BodyMeasurement, WorkoutLog } from '../types/calcomp';
const validDay = (d: string, today: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(d) &&
  Number.isFinite(Date.parse(d)) &&
  new Date(d + 'T00:00:00Z').toISOString().slice(0, 10) === d &&
  d <= today;
const validWeight = (v: unknown): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v >= 20 && v <= 500;
/** Derived view only. Never creates a measurement or changes saved workout history. */
export function progressTrends(
  workouts: WorkoutLog[],
  measurements: BodyMeasurement[],
  today = new Date().toISOString().slice(0, 10)
) {
  const unique = new Map<string, WorkoutLog>();
  for (const w of workouts)
    if (w.completed && validDay(w.date, today)) unique.set(w.id, w);
  const completed = [...unique.values()].sort((a, b) =>
    a.date.localeCompare(b.date)
  );
  const weights = new Map<
    string,
    { date: string; vikt: number; source: 'measurement' | 'workout' }
  >();
  // Incoming workout arrays are newest first; first valid entry for a date wins.
  for (const w of completed)
    if (validWeight(w.bodyWeightKg) && !weights.has(w.date))
      weights.set(w.date, {
        date: w.date,
        vikt: w.bodyWeightKg,
        source: 'workout',
      });
  // Measurements are chronological in the saved list. Last explicit entry wins for the day.
  for (const m of measurements)
    if (validDay(m.date, today) && validWeight(m.weightKg))
      weights.set(m.date, {
        date: m.date,
        vikt: m.weightKg,
        source: 'measurement',
      });
  const months = new Map<string, number>();
  for (const w of completed) {
    const m = w.date.slice(0, 7);
    months.set(m, (months.get(m) || 0) + 1);
  }
  return {
    completed,
    weights: [...weights.values()].sort((a, b) => a.date.localeCompare(b.date)),
    months: [...months]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, pass]) => ({ month, pass })),
  };
}
