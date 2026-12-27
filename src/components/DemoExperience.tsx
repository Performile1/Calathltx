import { useMemo, useState } from 'react';
import { DICTIONARIES, I18nContext } from '../i18n';
import { DEFAULT_PROFILE } from '../services/localStore';
import { generateWeeklySchedule } from '../utils/scheduleGenerator';
import { EXERCISES } from '../data/exerciseCatalog';
import { applyCatalogPolicy } from '../utils/catalogPolicy';
import { useExerciseMedia } from '../context/ExerciseMediaContext';
import { ExerciseLibrary } from './ExerciseLibrary';
import { WorkoutTimer } from './WorkoutTimer';
import type { Locale } from '../types/calcomp';
import type { DemoMode } from '../utils/demoMode';
export { parseDemoMode } from '../utils/demoMode';
export function DemoExperience({ mode }: { mode: DemoMode }) {
  const [locale, setLocale] = useState<Locale>('en');
  const [tab, setTab] = useState<'library' | 'train' | 'progress'>('library');
  const [notice, setNotice] = useState('');
  const [completed, setCompleted] = useState(4);
  const { records } = useExerciseMedia();
  const schedule = useMemo(
    () =>
      generateWeeklySchedule(
        DEFAULT_PROFILE,
        applyCatalogPolicy(EXERCISES, records).filter(
          (e) => mode === 'pro' || !e.isPro
        )
      ),
    [records, mode]
  );
  return (
    <I18nContext.Provider
      value={{
        locale,
        setLocale,
        t: DICTIONARIES[locale],
        formatDate: (d) => d,
        formatNumber: (n) => String(n),
      }}
    >
      <main className="min-h-screen bg-[var(--bg-canvas)] p-4 text-[var(--text-primary)]">
        <div className="mx-auto max-w-6xl space-y-4">
          <header className="experience-card">
            <a className="underline" href="/">
              ← Exit demo
            </a>
            <h1 className="my-3 text-2xl font-bold">
              {mode === 'guest'
                ? 'Signed-out guest'
                : mode === 'pro'
                  ? 'Pro member'
                  : 'Basic member'}{' '}
              demo
            </h1>
            <p>
              Sample data only. Not a real login or subscription. No Firebase
              writes, purchases, uploads or shared rewards. Changes last only
              until you leave this page; your real session and workout data are
              untouched.
            </p>
            <nav className="my-3 flex flex-wrap gap-2">
              {['guest', 'basic', 'pro'].map((m) => (
                <a
                  key={m}
                  href={`/?demo=${m}`}
                  className="experience-button secondary"
                  aria-current={mode === m ? 'page' : undefined}
                >
                  {m}
                </a>
              ))}
            </nav>
            <label>
              Language
              <select
                className="experience-input"
                value={locale}
                onChange={(e) => setLocale(e.target.value as Locale)}
              >
                {['en', 'sv', 'fr', 'de'].map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
            </label>
          </header>
          <nav className="flex flex-wrap gap-2">
            {(['library', 'train', 'progress'] as const).map((t) => (
              <button
                className="experience-button secondary"
                key={t}
                aria-pressed={tab === t}
                onClick={() => setTab(t)}
              >
                {t}
              </button>
            ))}
          </nav>
          <p role="status">{notice}</p>
          {tab === 'library' && (
            <ExerciseLibrary
              isLoggedIn={mode !== 'guest'}
              plan={mode === 'pro' ? 'pro' : 'basic'}
              userInjuries={[]}
              onUpgradeClick={() =>
                setNotice(
                  'Demo only: choose the Pro demo above to compare unlocked exercises. No payment is taken.'
                )
              }
              onOpenAuth={() =>
                setNotice('Exit the demo to sign in with your real account.')
              }
            />
          )}
          {tab === 'train' &&
            (mode === 'guest' ? (
              <p>
                Guest preview: create an account for your own workout timer and
                training log.
              </p>
            ) : (
              <WorkoutTimer
                activeDay={schedule[0]}
                startRequest={0}
                progressionPhase="week_1_2"
                bodyWeightKg={76}
                onLogWorkout={() => {
                  setCompleted((n) => n + 1);
                  setNotice(
                    'Demo workout logged in memory only. No shared points awarded.'
                  );
                }}
              />
            ))}
          {tab === 'progress' && (
            <section className="experience-card">
              <h2 className="text-xl font-bold">Sample progression</h2>
              <p>
                Completed workouts: {completed} · Sample weekly goal: 2 / 4 ·
                Streaks, XP & achievements
              </p>
              <p>
                {mode === 'guest'
                  ? 'Sign in to build your own history.'
                  : mode === 'basic'
                    ? 'Basic includes workout and weight history. Pro adds measurements, charts, photos and exports.'
                    : 'Pro preview: measurements, personal records, charts, photos and exports. No private member data is used here.'}
              </p>
            </section>
          )}
        </div>
      </main>
    </I18nContext.Provider>
  );
}
