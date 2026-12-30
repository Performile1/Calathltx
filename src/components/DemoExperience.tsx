import {MemberSetup} from './MemberSetup';
import {OnboardingBuilder} from './OnboardingBuilder';
import {DemoMealPlanner} from './MemberWellness';
import { DemoProgress } from './DemoProgress';
import { sampleWorkouts } from '../utils/demoProgress';
import type { WorkoutLog } from '../types/calcomp';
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
  const [demoProfile,setDemoProfile]=useState(()=>structuredClone(DEFAULT_PROFILE));
  const [tab, setTab] = useState<'library' | 'train' | 'progress' | 'wellness' | 'setup'>(() =>
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('tab') === 'progress'
      ? 'progress'
      : typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('tab') === 'wellness' ? 'wellness' : typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('tab')==='setup' ? 'setup' : 'library'
  );
  const [notice, setNotice] = useState('');
  const [demoWorkouts, setDemoWorkouts] =
    useState<WorkoutLog[]>(sampleWorkouts);
  function logDemo(entry: Omit<WorkoutLog, 'id'>) {
    setDemoWorkouts((previous) =>
      previous.some((w) => w.completed && w.date === entry.date) &&
      entry.source === 'calendar'
        ? previous
        : [...previous, { ...entry, id: crypto.randomUUID() }]
    );
  }
  const { records } = useExerciseMedia();
  const schedule = useMemo(
    () =>
      generateWeeklySchedule(
        demoProfile,
        applyCatalogPolicy(EXERCISES, records).filter(
          (e) => mode === 'pro' || !e.isPro
        )
      ),
    [records, mode, demoProfile]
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
      <main className="member-workspace member-content min-h-screen bg-[var(--bg-canvas)] p-4 text-[var(--text-primary)]">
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
            {(['setup', 'library', 'train', 'progress', 'wellness'] as const).map((t) => (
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
          {tab==='setup'&&(mode==='guest'?<p>Sign in to build your own saved plan. This demo does not create an account.</p>:<MemberSetup><OnboardingBuilder profile={demoProfile} schedule={schedule} onSaveProfile={setDemoProfile} onStartDay={()=>{setTab('train');setNotice('Demo plan in memory only; no account data saved.');}}/></MemberSetup>)}
          {tab === 'wellness' && (mode==='guest'?<p>Sign in to manage your own meals, family and assistant.</p>:<DemoMealPlanner/>)}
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
                onLogWorkout={(entry) => {
                  logDemo(entry);
                  setNotice(
                    'Demo workout logged in memory only. No shared points awarded.'
                  );
                }}
              />
            ))}
          {tab === 'progress' &&
            (mode === 'guest' ? (
              <section className="experience-card space-y-3">
                <h2 className="text-xl font-bold">Member progress preview</h2>
                <p>
                  Sign in for your own workout calendar, achievements and
                  history, or try the isolated member demos with sample data.
                </p>
                <div className="flex flex-wrap gap-2">
                  <a
                    className="experience-button"
                    href="/?demo=basic&tab=progress"
                  >
                    Try Basic progress demo
                  </a>
                  <a
                    className="experience-button"
                    href="/?demo=pro&tab=progress"
                  >
                    Try Pro progress demo
                  </a>
                </div>
              </section>
            ) : (
              <DemoProgress
                plan={mode}
                workouts={demoWorkouts}
                onLogWorkout={logDemo}
                onDeleteWorkout={(id) =>
                  setDemoWorkouts((items) => items.filter((w) => w.id !== id))
                }
              />
            ))}
        </div>
      </main>
    </I18nContext.Provider>
  );
}
