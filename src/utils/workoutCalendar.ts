import type { WorkoutLog } from '../types/calcomp';
export const STREAK_MILESTONES = [3, 5, 7, 14, 30] as const;
const DAY_MS = 86_400_000;
/** Date-only arithmetic avoids DST and timezone shifts in YYYY-MM-DD logs. */
export function dayNumber(iso: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [year, month, day] = iso.split('-').map(Number);
  if (year < 1900 || year > 9999) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  )
    return null;
  return Math.floor(date.getTime() / DAY_MS);
}
export function offsetDay(iso: string, offset: number): string {
  const day = dayNumber(iso);
  if (day === null) throw new Error('Invalid workout date');
  return new Date((day + offset) * DAY_MS).toISOString().slice(0, 10);
}
export function completedWorkoutDays(
  workouts: WorkoutLog[],
  today: string
): Set<string> {
  return new Set(
    workouts
      .filter(
        (w) => w.completed && dayNumber(w.date) !== null && w.date <= today
      )
      .map((w) => w.date)
  );
}
export function workoutMonthDays(
  year: number,
  month: number
): { date: string; inMonth: boolean }[] {
  if (
    !Number.isInteger(year) ||
    year < 1900 ||
    year > 9998 ||
    !Number.isInteger(month) ||
    month < 0 ||
    month > 11
  )
    throw new Error('Invalid calendar month');
  const first = new Date(Date.UTC(year, month, 1));
  const mondayOffset = (first.getUTCDay() + 6) % 7;
  const iso = first.toISOString().slice(0, 10);
  return Array.from({ length: 42 }, (_, index) => {
    const date = offsetDay(iso, index - mondayOffset);
    return { date, inMonth: Number(date.slice(5, 7)) === month + 1 };
  });
}
export function canMarkWorkout(
  workouts: WorkoutLog[],
  date: string,
  today: string
): boolean {
  return (
    dayNumber(date) !== null &&
    date <= today &&
    !completedWorkoutDays(workouts, today).has(date)
  );
}
export function calendarWorkout(
  date: string,
  minutes: number,
  title: string,
  today: string
): Omit<WorkoutLog, 'id'> {
  if (
    dayNumber(date) === null ||
    date > today ||
    !Number.isInteger(minutes) ||
    minutes < 1 ||
    minutes > 180
  )
    throw new Error('Choose a past/today date and 1–180 whole minutes');
  return {
    date,
    title,
    mode: 'circle',
    durationMin: minutes,
    exercises: [],
    completed: true,
    source: 'calendar',
    notes: 'Self-reported calendar entry; no shared participation points.',
  };
}
