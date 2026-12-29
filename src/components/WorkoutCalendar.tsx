import { useMemo, useState } from 'react';
import { useI18n } from '../i18n';
import { computeStreaks, getTodayIso } from '../services/gamificationStore';
import {
  STREAK_MILESTONES,
  calendarWorkout,
  canMarkWorkout,
  completedWorkoutDays,
  workoutMonthDays,
} from '../utils/workoutCalendar';
import type { WorkoutLog } from '../types/calcomp';

const COPY = {
  en: {
    title: 'Workout calendar',
    previous: 'Previous month',
    next: 'Next month',
    today: 'Today',
    done: 'Workout completed',
    empty: 'No completed workout logged',
    mark: 'Mark workout completed',
    remove: 'Remove manual calendar entry',
    minutes: 'Workout minutes',
    current: 'Current streak',
    best: 'Best streak',
    days: 'days',
    milestone: 'Consecutive-day milestones',
    earned: 'Unlocked',
    locked: 'Not yet unlocked',
    note: 'Completed logs are marked automatically. Manual entries are self-reported and saved with your existing device-local workout history; they earn local XP, never shared reward points. Rest and recovery matter—do not train through pain to keep a streak.',
    logged: 'Workout marked completed.',
    removed: 'Manual entry removed.',
    confirm:
      'Remove this manual entry? Its local XP and streak contribution will be recalculated.',
    manual: 'Manually logged workout',
  },
  sv: {
    title: 'Träningskalender',
    previous: 'Föregående månad',
    next: 'Nästa månad',
    today: 'Idag',
    done: 'Träningspass genomfört',
    empty: 'Inget genomfört pass loggat',
    mark: 'Markera pass som genomfört',
    remove: 'Ta bort manuell kalenderpost',
    minutes: 'Träningsminuter',
    current: 'Nuvarande svit',
    best: 'Bästa svit',
    days: 'dagar',
    milestone: 'Milstolpar för dagar i rad',
    earned: 'Upplåst',
    locked: 'Inte upplåst än',
    note: 'Genomförda pass markeras automatiskt. Manuella poster är självrapporterade och sparas i enhetens befintliga träningslogg; de ger lokal XP, aldrig delade belöningspoäng. Vila och återhämtning är viktiga—träna inte genom smärta för en svit.',
    logged: 'Pass markerat som genomfört.',
    removed: 'Manuell post borttagen.',
    confirm: 'Ta bort den manuella posten? Lokal XP och svit räknas om.',
    manual: 'Manuellt loggat träningspass',
  },
  fr: {
    title: 'Calendrier des séances',
    previous: 'Mois précédent',
    next: 'Mois suivant',
    today: 'Aujourd’hui',
    done: 'Séance terminée',
    empty: 'Aucune séance terminée',
    mark: 'Marquer la séance terminée',
    remove: 'Supprimer la saisie manuelle',
    minutes: 'Minutes de séance',
    current: 'Série actuelle',
    best: 'Meilleure série',
    days: 'jours',
    milestone: 'Jalons de jours consécutifs',
    earned: 'Débloqué',
    locked: 'Pas encore débloqué',
    note: 'Les séances terminées sont marquées automatiquement. Les saisies manuelles restent dans l’historique local et donnent de l’XP local, pas de points partagés. Respectez le repos et la récupération; ne vous entraînez pas malgré la douleur pour une série.',
    logged: 'Séance enregistrée.',
    removed: 'Saisie manuelle supprimée.',
    confirm: 'Supprimer cette saisie et recalculer l’XP et la série ?',
    manual: 'Séance saisie manuellement',
  },
  de: {
    title: 'Trainingskalender',
    previous: 'Vorheriger Monat',
    next: 'Nächster Monat',
    today: 'Heute',
    done: 'Training abgeschlossen',
    empty: 'Kein abgeschlossenes Training',
    mark: 'Training als abgeschlossen markieren',
    remove: 'Manuellen Eintrag entfernen',
    minutes: 'Trainingsminuten',
    current: 'Aktuelle Serie',
    best: 'Beste Serie',
    days: 'Tage',
    milestone: 'Meilensteine aufeinanderfolgender Tage',
    earned: 'Freigeschaltet',
    locked: 'Noch nicht freigeschaltet',
    note: 'Abgeschlossene Trainings werden automatisch markiert. Manuelle Einträge bleiben im lokalen Verlauf und geben lokale XP, keine geteilten Belohnungspunkte. Ruhe und Erholung sind wichtig—trainiere nicht trotz Schmerzen für eine Serie.',
    logged: 'Training markiert.',
    removed: 'Manueller Eintrag entfernt.',
    confirm: 'Manuellen Eintrag entfernen und XP und Serie neu berechnen?',
    manual: 'Manuell erfasstes Training',
  },
};

export function WorkoutCalendar({
  workouts,
  onLogWorkout,
  onDeleteWorkout,
  today = getTodayIso(),
  demo = false,
}: {
  workouts: WorkoutLog[];
  onLogWorkout: (entry: Omit<WorkoutLog, 'id'>) => void;
  onDeleteWorkout: (id: string) => void;
  today?: string;
  demo?: boolean;
}) {
  const { locale } = useI18n();
  const copy = COPY[locale];
  const [view, setView] = useState(() => ({
    year: Number(today.slice(0, 4)),
    month: Number(today.slice(5, 7)) - 1,
  }));
  const [selected, setSelected] = useState(today);
  const [minutes, setMinutes] = useState('15');
  const [notice, setNotice] = useState('');
  const days = useMemo(() => workoutMonthDays(view.year, view.month), [view]);
  const completed = completedWorkoutDays(workouts, today);
  const streak = computeStreaks(workouts, today);
  const selectedWorkouts = workouts.filter(
    (w) => w.completed && w.date === selected
  );
  const month = new Intl.DateTimeFormat(locale, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(view.year, view.month, 1)));
  const fullDate = (iso: string) =>
    new Intl.DateTimeFormat(locale, {
      dateStyle: 'full',
      timeZone: 'UTC',
    }).format(new Date(`${iso}T12:00:00Z`));
  function move(delta: number) {
    const date = new Date(Date.UTC(view.year, view.month + delta, 1));
    setView({ year: date.getUTCFullYear(), month: date.getUTCMonth() });
    setNotice('');
  }
  return (
    <section
      id="workout-calendar"
      style={{scrollMarginTop:'12rem'}}
      className="mx-auto max-w-6xl space-y-4 px-4 py-8"
    >
      <h2 className="text-2xl font-bold">{copy.title}</h2>
      <p className="text-sm text-[var(--text-secondary)]">
        {demo ? 'Demo — sample data, edits last only on this page. ' : ''}
        {copy.note}
      </p>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="experience-card min-w-0 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              className="experience-button secondary"
              aria-label={copy.previous}
              disabled={view.year === 1900 && view.month === 0}
              onClick={() => move(-1)}
            >
              ←
            </button>
            <h3 className="font-semibold" aria-live="polite">
              {month}
            </h3>
            <button
              type="button"
              className="experience-button secondary"
              aria-label={copy.next}
              disabled={view.year === 9998 && view.month === 11}
              onClick={() => move(1)}
            >
              →
            </button>
          </div>
          <button
            className="text-sm underline"
            type="button"
            onClick={() => {
              setView({
                year: Number(today.slice(0, 4)),
                month: Number(today.slice(5, 7)) - 1,
              });
              setSelected(today);
            }}
          >
            {copy.today}
          </button>
          <div
            className="grid grid-cols-7 text-center text-xs"
            aria-hidden="true"
          >
            {Array.from({ length: 7 }, (_, i) => (
              <span key={i}>
                {new Intl.DateTimeFormat(locale, {
                  weekday: 'short',
                  timeZone: 'UTC',
                }).format(new Date(Date.UTC(2026, 11, 21 + i)))}
              </span>
            ))}
          </div>
          <div
            className="grid grid-cols-7 gap-1"
            role="group"
            aria-label={month}
          >
            {days.map(({ date, inMonth }) => (
              <button
                key={date}
                type="button"
                disabled={!inMonth || date > today}
                aria-pressed={date === selected}
                aria-current={date === today ? 'date' : undefined}
                aria-label={`${fullDate(date)} — ${completed.has(date) ? copy.done : copy.empty}`}
                className={`relative min-h-11 rounded-lg border p-1 text-sm ${date === selected ? 'ring-2 ring-[var(--accent-primary)]' : ''} ${completed.has(date) ? 'border-emerald-700 bg-emerald-100 text-emerald-950' : 'border-[var(--border-subtle)]'} ${!inMonth || date > today ? 'opacity-35' : ''}`}
                onClick={() => {
                  setSelected(date);
                  setNotice('');
                }}
              >
                <span>{Number(date.slice(8))}</span>
                {completed.has(date) && (
                  <span aria-hidden="true" className="block text-[10px]">
                    ✓
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
        <div className="experience-card min-w-0 space-y-3">
          <h3 className="font-semibold">{fullDate(selected)}</h3>
          {selectedWorkouts.length ? (
            <ul className="space-y-2 text-sm">
              {selectedWorkouts.map((w) => (
                <li key={w.id}>
                  {w.title} · {w.durationMin} min
                  {w.source === 'calendar' && (
                    <button
                      type="button"
                      className="mt-1 block underline"
                      onClick={() => {
                        if (!window.confirm(copy.confirm)) return;
                        onDeleteWorkout(w.id);
                        setNotice(copy.removed);
                      }}
                    >
                      {copy.remove}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm">{copy.empty}</p>
          )}
          {canMarkWorkout(workouts, selected, today) && (
            <form
              className="space-y-2"
              onSubmit={(e) => {
                e.preventDefault();
                try {
                  onLogWorkout(
                    calendarWorkout(
                      selected,
                      Number(minutes),
                      copy.manual,
                      today
                    )
                  );
                  setNotice(copy.logged);
                } catch (e) {
                  setNotice(e instanceof Error ? e.message : 'Invalid entry');
                }
              }}
            >
              <label className="block text-sm">
                {copy.minutes}
                <input
                  className="experience-input"
                  type="number"
                  min={1}
                  max={180}
                  step={1}
                  required
                  value={minutes}
                  onChange={(e) => setMinutes(e.target.value)}
                />
              </label>
              <button type="submit" className="experience-button">
                {copy.mark}
              </button>
            </form>
          )}
          <p role="status" aria-live="polite">
            {notice}
          </p>
          <p className="text-sm">
            {copy.current}:{' '}
            <strong>
              {streak.currentStreak} {copy.days}
            </strong>{' '}
            · {copy.best}:{' '}
            <strong>
              {streak.bestStreak} {copy.days}
            </strong>
          </p>
          <h4 className="font-semibold">{copy.milestone}</h4>
          <ul className="flex flex-wrap gap-2">
            {STREAK_MILESTONES.map((target) => (
              <li
                key={target}
                className={`rounded-xl border px-3 py-2 text-xs ${streak.bestStreak >= target ? 'border-emerald-700 bg-emerald-100 text-emerald-950' : 'border-[var(--border-subtle)]'}`}
              >
                {streak.bestStreak >= target ? '★' : '☆'} {target} {copy.days} ·{' '}
                {streak.bestStreak >= target
                  ? copy.earned
                  : `${Math.min(target, streak.bestStreak)} / ${target}`}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
