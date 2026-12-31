import { useMealCopy } from '../i18n/meals';
import { DemoRecipeImport } from './RecipeImport';
import { DemoPartnerRecipes } from './MealPartnerCatalog';
import { DashboardView } from './DashboardViews';
import { mealIntakeReceiptMatches } from '../utils/mealInsights';
import { DemoFoodSearch } from './FoodSearch';
import { FloatingAssistant } from './FloatingAssistant';
import { useEffect, useState } from 'react';
import { communityAction } from '../services/community';
import { WELLNESS_DEFAULT, goalCheckIn } from '../../functions/wellnessDomain';
import type { Wellness } from '../types/wellness';
import { MealsEditor } from './MealPlanner';
import { RecoveryEditor } from './RecoveryGoals';
import { FamilyMembership } from './FamilyMembership';
import { CoachChat } from './TrainingAssistant';
const today = () => new Date().toLocaleDateString('sv-SE');
function download(name: string, data: unknown) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  );
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function MemberWellness({
  workouts = [],
  onNavigate,
  appMode = false,
}: {
  workouts?: { date: string; completed: boolean }[];
  onNavigate?: (id: string) => void;
  appMode?: boolean;
}) {
  const mt = useMealCopy();
  const [foodBusy, setFoodBusy] = useState(false);
  const [state, setState] = useState<Wellness | null>(null),
    [baseline, setBaseline] = useState(''),
    [revision, setRevision] = useState(0),
    [notice, setNotice] = useState(''),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [attempt, setAttempt] = useState(0);
  const dirty = !!state && JSON.stringify(state) !== baseline;
  useEffect(() => {
    let alive = true;
    communityAction<{ state: Wellness; revision: number }>('readWellness')
      .then((d) => {
        if (alive) {
          setState(d.state);
          setBaseline(JSON.stringify(d.state));
          setRevision(d.revision);
          setError('');
        }
      })
      .catch((e) => {
        if (alive) setError(e.message);
      });
    return () => {
      alive = false;
    };
  }, [attempt]);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty || busy || foodBusy) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty, busy, foodBusy]);
  async function saveWellness() {
    if (!state || busy || foodBusy) return;

    setBusy(true);
    setError('');
    setNotice('');
    try {
      const d = await communityAction<{
        state: Wellness;
        revision: number;
      }>('saveWellness', { state, revision });
      if (!mealIntakeReceiptMatches(state.meals, d.state.meals))
        throw Error(
          mt(
            'Meal status not confirmed. Update community and reload saved version before retrying. Export this retained draft first.'
          )
        );
      setState(d.state);
      setBaseline(JSON.stringify(d.state));
      setRevision(d.revision);
      setNotice(mt('Saved on server.'));
    } catch (e) {
      setError(
        e instanceof Error ? e.message : mt('Save failed; draft retained.')
      );
    } finally {
      setBusy(false);
    }
  }
  if (!state)
    return (
      <DashboardView page={['meals', 'recovery', 'membership', 'account']}>
        <section className="experience-card">
          <h2>{mt('Meals, recovery, family and assistant')}</h2>
          <div className="flex flex-wrap gap-3 text-xs">
            {[
              ['meal-planner', mt('Meals')],
              ['recovery-days', mt('Recovery')],
              ['family-membership', mt('Family')],
              ['training-assistant', mt('Coach')],
              ['account-data', mt('Your data')],
            ].map(([id, label]) => (
              <p key={id} id={id} className="scroll-mt-48">
                {label}
              </p>
            ))}
          </div>
          <p role={error ? 'alert' : 'status'}>
            {error || mt('Loading your private account…')}
          </p>
          {error && (
            <button
              className="experience-button secondary"
              onClick={() => setAttempt((v) => v + 1)}
            >
              {mt('Retry')}
            </button>
          )}
        </section>
      </DashboardView>
    );
  return (
    <div className="mx-auto max-w-6xl px-4 space-y-4">
      {error && (
        <p role="alert" className="experience-card text-sm">
          {error}{' '}
          <a href="#meal-planner" className="underline">
            {mt('Open meals & save')}
          </a>
        </p>
      )}
      {dirty && (
        <p role="status" className="text-xs text-[var(--text-secondary)]">
          {mt('Unsaved meal/goal draft retained when switching pages.')}{' '}
          <a href="#meal-planner" className="underline">
            {mt('Open')}
          </a>
        </p>
      )}
      <DashboardView page="recovery">
        {goalCheckIn(state, workouts, today()) && (
          <aside
            className="experience-card space-y-2"
            aria-label="Goal check-in"
          >
            <h2 className="font-bold">{mt('Your next step')}</h2>
            <p>
              {mt(
                goalCheckIn(state, workouts, today())!.kind === 'recovery'
                  ? state.recovery.some(
                      (r) => r.date === today() && r.kind === 'sick'
                    )
                    ? 'Rest while sick; do not exercise for a streak.'
                    : 'Recovery day. Follow recovery instead of chasing points.'
                  : goalCheckIn(state, workouts, today())!.kind === 'achieved'
                    ? 'You reached your weekly goal. Make room for recovery and choose the next step when ready.'
                    : 'A small step is enough. Choose a workout when well, or plan your next training day. Do not train through pain.'
              )}
            </p>
            <p>
              {goalCheckIn(state, workouts, today())!.kind !== 'recovery' &&
                `${goalCheckIn(state, workouts, today())!.done} / ${state.goal.daysPerWeek} ${mt('training days in the last 7 days')}`}
            </p>
            <a
              className="underline"
              onClick={(e) => {
                if (onNavigate) {
                  e.preventDefault();
                  onNavigate(
                    goalCheckIn(state, workouts, today())!.destination.slice(1)
                  );
                }
              }}
              href={goalCheckIn(state, workouts, today())!.destination}
            >
              {mt('Open next step')}
            </a>
            <p className="text-xs">
              {mt(
                'Based on displayed workout history; unsaved workouts may count until server confirmation. No background push.'
              )}
            </p>
          </aside>
        )}
      </DashboardView>
      <DashboardView page={['meals', 'recovery']}>
        <section className="experience-card space-y-8">
          <fieldset disabled={busy || foodBusy} className="space-y-8">
            <DashboardView page="meals">
              <MealsEditor
                state={state}
                onChange={setState}
                onBusy={setFoodBusy}
              />
            </DashboardView>
            <DashboardView page="recovery">
              <RecoveryEditor state={state} onChange={setState} />
            </DashboardView>
          </fieldset>
          <p className="font-semibold">
            {dirty
              ? mt('Unsaved changes')
              : `${mt('Server revision')}: ${revision}`}
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              className="experience-button"
              disabled={busy || foodBusy || !dirty}
              onClick={() => void saveWellness()}
            >
              {mt('Save meals, goals and consent')}
            </button>
            <button
              className="experience-button secondary"
              disabled={busy || foodBusy}
              onClick={() =>
                download('calathltx-wellness-draft.json', { revision, state })
              }
            >
              {mt('Export draft')}
            </button>
            <button
              className="underline"
              disabled={busy || foodBusy}
              onClick={() => {
                if (
                  !dirty ||
                  confirm(
                    mt(
                      'Export the draft first. Replace it with the saved version?'
                    )
                  )
                )
                  setAttempt((v) => v + 1);
              }}
            >
              {mt('Reload saved')}
            </button>
          </div>
          <p role="status">{notice}</p>
          {error && (
            <p role="alert">
              {error} · {mt('Draft retained.')}
            </p>
          )}
        </section>
      </DashboardView>
      <FloatingAssistant appMode={appMode} dirty={dirty}>
        <CoachChat
          consent={state.coachConsent}
          dirty={dirty}
          compact
          onNavigate={(id) => {
            window.dispatchEvent(new Event('member-coach-minimize'));
            if (onNavigate) onNavigate(id);
            else {
              window.location.hash = id;
              document
                .getElementById(id)
                ?.scrollIntoView({ behavior: 'smooth' });
            }
          }}
        />
        <label className="flex gap-2">
          <input
            type="checkbox"
            disabled={busy || foodBusy}
            checked={state.coachConsent}
            onChange={(e) =>
              setState({ ...state, coachConsent: e.target.checked })
            }
          />
          {mt(
            'I consent to the described AI processing of my question and limited summary. I can withdraw consent here.'
          )}
        </label>

        <p className="text-xs font-semibold" role="status">
          {dirty ? mt('Unsaved changes') : notice || mt('No unsaved changes')}
        </p>
        <button
          type="button"
          className="experience-button"
          disabled={busy || foodBusy || !dirty}
          onClick={() => void saveWellness()}
        >
          {busy ? mt('Saving…') : mt('Save consent & changes')}
        </button>
        {dirty && (
          <p className="text-xs">
            {mt('Also saves meal and goal edits in this draft.')}
          </p>
        )}
        {error && (
          <p role="alert">
            {error} · {mt('Draft retained.')}
          </p>
        )}
      </FloatingAssistant>
      <DashboardView page="membership">
        <FamilyMembership />
      </DashboardView>
      <DashboardView page="account">
        <AccountDataTools />
      </DashboardView>
    </div>
  );
}
export function AccountDataTools() {
  const mt = useMealCopy();
  const [status, setStatus] = useState(''),
    [busy, setBusy] = useState(false);
  return (
    <section
      id="account-data"
      className="experience-card space-y-3 scroll-mt-48"
    >
      <h2 className="text-xl font-bold">{mt('Your data')}</h2>
      <p>
        {mt(
          'Export includes saved profile, workouts, measurements, photo references, meals and recovery. It excludes image files, messages, billing history and survey responses. Contact the owner for complete access or deletion after identity verification.'
        )}
      </p>
      <button
        className="experience-button secondary"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setStatus('');
          try {
            const [member, wellness] = await Promise.all([
              communityAction('readMemberData'),
              communityAction('readWellness'),
            ]);
            download('calathltx-saved-training-meals.json', {
              exportedAt: new Date().toISOString(),
              member,
              wellness,
            });
            setStatus(mt('Server data export created'));
          } catch (e) {
            setStatus(e instanceof Error ? e.message : mt('Export failed'));
          } finally {
            setBusy(false);
          }
        }}
      >
        {mt('Export saved training and meal data')}
      </button>
      <button
        className="underline block"
        disabled={busy}
        onClick={async () => {
          if (
            !confirm(
              mt(
                'Request account deletion? This sends a request to the owner, not immediate deletion.'
              )
            )
          )
            return;
          setBusy(true);
          try {
            await communityAction('requestAccountDeletion', { confirm: true });
            setStatus(
              mt(
                'Deletion request recorded. Account not deleted; contact the owner for processing.'
              )
            );
          } catch (e) {
            setStatus(e instanceof Error ? e.message : mt('Request failed'));
          } finally {
            setBusy(false);
          }
        }}
      >
        {mt('Request account deletion')}
      </button>
      <p role="status">{status}</p>
    </section>
  );
}

export function DemoMealPlanner() {
  const mt = useMealCopy();
  const [state, setState] = useState<Wellness>(() =>
    structuredClone(WELLNESS_DEFAULT)
  );
  return (
    <div className="experience-card space-y-6">
      <p>
        {mt(
          'Isolated preview: no saving, AI, food search, family activation or payment. Use manual ingredients; changes disappear when you leave.'
        )}
      </p>
      <DemoFoodSearch />
      <DemoRecipeImport />
      <DemoPartnerRecipes />
      <MealsEditor state={state} onChange={setState} lookupEnabled={false} />
      <RecoveryEditor state={state} onChange={setState} />
      <FloatingAssistant dirty={state.coachConsent}>
        <CoachChat compact consent={false} dirty={false} />
        <label className="flex gap-2">
          <input
            type="checkbox"
            checked={state.coachConsent}
            onChange={(e) =>
              setState({ ...state, coachConsent: e.target.checked })
            }
          />
          {mt(
            'I consent to the described AI processing of my question and limited summary. I can withdraw consent here.'
          )}
        </label>
        <p role="status">
          {state.coachConsent
            ? mt('Unsaved changes')
            : mt('Consent is not saved in this demo.')}
        </p>
        <button className="experience-button" disabled>
          {mt('Save consent (demo)')}
        </button>
        <p className="text-xs">
          {mt('Isolated demo: no saving or model request.')}
        </p>
      </FloatingAssistant>
    </div>
  );
}
