import {DemoRecipeImport} from './RecipeImport';
import {DemoPartnerRecipes} from './MealPartnerCatalog';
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
          'Måltidsstatus kunde inte bekräftas. Publicera senaste community-funktionen och läs serverversionen innan nytt försök. Exportera utkastet först; det är kvar här. / Meal status not confirmed. Update community and reload saved version before retrying. Export this retained draft first.'
        );
      setState(d.state);
      setBaseline(JSON.stringify(d.state));
      setRevision(d.revision);
      setNotice('Sparat på servern. / Saved on server.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Save failed; draft retained');
    } finally {
      setBusy(false);
    }
  }
  if (!state)
    return (
      <DashboardView page={['meals', 'recovery', 'membership', 'account']}>
        <section className="experience-card">
          <h2>Måltider, återhämtning, familj och assistent</h2>
          <div className="flex flex-wrap gap-3 text-xs">
            {[
              ['meal-planner', 'Måltider / Meals'],
              ['recovery-days', 'Återhämtning / Recovery'],
              ['family-membership', 'Familj / Family'],
              ['training-assistant', 'Assistent / Coach'],
              ['account-data', 'Dina uppgifter / Your data'],
            ].map(([id, label]) => (
              <p key={id} id={id} className="scroll-mt-48">
                {label}
              </p>
            ))}
          </div>
          <p role={error ? 'alert' : 'status'}>
            {error || 'Laddar ditt privata konto… / Loading…'}
          </p>
          {error && (
            <button
              className="experience-button secondary"
              onClick={() => setAttempt((v) => v + 1)}
            >
              Försök igen / Retry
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
            Öppna måltider och sparning / Open meals & save
          </a>
        </p>
      )}
      {dirty && (
        <p role="status" className="text-xs text-[var(--text-secondary)]">
          Osparat måltids-/målutkast behålls vid sidbyte. / Unsaved meal/goal
          draft retained when switching pages.{' '}
          <a href="#meal-planner" className="underline">
            Öppna / Open
          </a>
        </p>
      )}
      <DashboardView page="recovery">
        {goalCheckIn(state, workouts, today()) && (
          <aside
            className="experience-card space-y-2"
            aria-label="Goal check-in"
          >
            <h2 className="font-bold">Ditt nästa steg / Your next step</h2>
            <p>{goalCheckIn(state, workouts, today())!.text}</p>
            <p>
              {goalCheckIn(state, workouts, today())!.kind !== 'recovery' &&
                `${goalCheckIn(state, workouts, today())!.done} / ${state.goal.daysPerWeek} träningsdagar senaste 7 dagarna`}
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
              Öppna nästa steg / Open next step
            </a>
            <p className="text-xs">
              Baserat på visad träningshistorik; osparade pass kan ingå tills
              servern bekräftat. Ingen bakgrundspush.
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
              ? 'Osparade ändringar / Unsaved changes'
              : `Bekräftad serverversion / Server revision: ${revision}`}
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              className="experience-button"
              disabled={busy || foodBusy || !dirty}
              onClick={() => void saveWellness()}
            >
              Spara måltider, mål och samtycke / Save wellness
            </button>
            <button
              className="experience-button secondary"
              disabled={busy || foodBusy}
              onClick={() =>
                download('calathltx-wellness-draft.json', { revision, state })
              }
            >
              Exportera utkast / Export draft
            </button>
            <button
              className="underline"
              disabled={busy || foodBusy}
              onClick={() => {
                if (
                  !dirty ||
                  confirm(
                    'Exportera utkastet först. Läsa serverversion och ersätta utkast? / Replace draft with saved version?'
                  )
                )
                  setAttempt((v) => v + 1);
              }}
            >
              Läs serverversion / Reload saved
            </button>
          </div>
          <p role="status">{notice}</p>
          {error && (
            <p role="alert">{error} · Utkastet är kvar. / Draft retained.</p>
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
          Jag samtycker till den beskrivna AI-behandlingen av min fråga och den
          begränsade sammanfattningen. Kan återkallas här. / I consent to the
          described AI processing.
        </label>

        <p className="text-xs font-semibold" role="status">
          {dirty
            ? 'Osparade ändringar / Unsaved changes'
            : notice || 'Inga osparade ändringar / No unsaved changes'}
        </p>
        <button
          type="button"
          className="experience-button"
          disabled={busy || foodBusy || !dirty}
          onClick={() => void saveWellness()}
        >
          {busy
            ? 'Sparar… / Saving…'
            : 'Spara samtycke och ändringar / Save consent & changes'}
        </button>
        {dirty && (
          <p className="text-xs">
            Sparar även måltids- och måländringar i detta utkast. / Also saves
            meal and goal edits in this draft.
          </p>
        )}
        {error && (
          <p role="alert">{error} · Utkastet behålls. / Draft retained.</p>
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
  const [status, setStatus] = useState(''),
    [busy, setBusy] = useState(false);
  return (
    <section
      id="account-data"
      className="experience-card space-y-3 scroll-mt-48"
    >
      <h2 className="text-xl font-bold">Dina uppgifter / Your data</h2>
      <p>
        Exporten innehåller sparad profil, pass, mått, bildreferenser, måltider
        och återhämtning. Den innehåller inte själva bildfilerna,
        vänmeddelanden, betalningshistorik eller enkätsvar. Fullständig
        registerexport/radering hanteras av ägaren efter identifiering. /
        Contact the owner for a complete access request.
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
            setStatus(
              'Export av serverdata skapad / Server data export created'
            );
          } catch (e) {
            setStatus(e instanceof Error ? e.message : 'Export failed');
          } finally {
            setBusy(false);
          }
        }}
      >
        Exportera sparad tränings- och måltidsdata
      </button>
      <button
        className="underline block"
        disabled={busy}
        onClick={async () => {
          if (
            !confirm(
              'Begär radering av kontot? Detta skapar en begäran till ägaren, inte omedelbar radering.'
            )
          )
            return;
          setBusy(true);
          try {
            await communityAction('requestAccountDeletion', { confirm: true });
            setStatus(
              'Raderingsbegäran registrerad. Kontot är inte raderat; kontakta ägaren för handläggning.'
            );
          } catch (e) {
            setStatus(e instanceof Error ? e.message : 'Request failed');
          } finally {
            setBusy(false);
          }
        }}
      >
        Begär kontoradering / Request account deletion
      </button>
      <p role="status">{status}</p>
    </section>
  );
}

export function DemoMealPlanner() {
  const [state, setState] = useState<Wellness>(() =>
    structuredClone(WELLNESS_DEFAULT)
  );
  return (
    <div className="experience-card space-y-6">
      <p>
        Isolerad förhandsvisning / Isolated preview. Ingen sparning, AI-anrop,
        livsmedelssökning, familjeaktivering eller betalning. Använd egna
        manuella ingredienser; allt försvinner när du lämnar sidan.
      </p>
      <DemoFoodSearch />
      <DemoRecipeImport/>
      <DemoPartnerRecipes/>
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
          Jag samtycker till beskriven AI-behandling / I consent to the
          described AI processing (demo)
        </label>
        <p role="status">
          {state.coachConsent
            ? 'Osparade ändringar (demo) / Unsaved demo changes'
            : 'Demo: samtycke sparas inte. / Consent is not saved.'}
        </p>
        <button className="experience-button" disabled>
          Spara samtycke / Save consent (demo)
        </button>
        <p className="text-xs">
          Isolerad demo: ingen sparning eller modellbegäran.
        </p>
      </FloatingAssistant>
    </div>
  );
}
