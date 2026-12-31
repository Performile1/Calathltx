import { newRecipeMeal, recipeShoppingList } from '../utils/recipePlanning';
import { MealPartnerCatalog } from './MealPartnerCatalog';
import { MealJournal } from './MealJournal';
import { MealNutritionCharts } from './MealNutritionCharts';
import { shiftMealDate } from '../utils/mealInsights';
import { useI18n } from '../i18n';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  CheckCircle2,
  ArrowLeft,
} from 'lucide-react';
import { FoodSearch } from './FoodSearch';
import { useEffect, useRef, useState } from 'react';
import { mealTotals } from '../../functions/wellnessDomain';
import type { Wellness, Meal, Ingredient, Nutrients } from '../types/wellness';
const today = () => new Date().toLocaleDateString('sv-SE');
export function NutrientSummary({
  ingredients,
  servings = 1,
}: {
  ingredients: Ingredient[];
  servings?: number;
}) {
  const totals = ingredients.length
    ? mealTotals(ingredients)
    : { kcal: null, protein: null, carbohydrate: null, fat: null, fibre: null };
  return (
    <dl className="flex flex-wrap gap-4 text-sm">
      {Object.entries(totals).map(([key, value]) => (
        <div key={key}>
          <dt>
            {key === 'kcal'
              ? 'Energi (kcal)'
              : key === 'protein'
                ? 'Protein (g)'
                : key === 'carbohydrate'
                  ? 'Kolhydrater / carbs (g)'
                  : key === 'fat'
                    ? 'Fett / fat (g)'
                    : 'Fiber (g)'}
          </dt>
          <dd className="font-bold">
            {value == null ? '—' : Math.round((value / servings) * 10) / 10}
          </dd>
        </div>
      ))}
    </dl>
  );
}
export function MealsEditor({
  state,
  onChange,
  onBusy = () => {},
  lookupEnabled = true,
  catalogMode = false,
}: {
  state: Wellness;
  onChange: (s: Wellness) => void;
  onBusy?: (b: boolean) => void;
  lookupEnabled?: boolean;
  catalogMode?: boolean;
}) {
  const { locale } = useI18n(),
    sv = locale === 'sv';
  const editor = useRef<HTMLDivElement>(null);
  const [periodDays, setPeriodDays] = useState<7 | 30>(7);
  const [selected, setSelected] = useState('');
  const setBusy = (b: boolean) => {
    onBusy(b);
  };
  const [planStart, setPlanStart] = useState(() => shiftMealDate(today(), -6));
  const planEnd = Number.isFinite(Date.parse(planStart))
    ? new Date(Date.parse(planStart) + (periodDays - 1) * 864e5)
        .toISOString()
        .slice(0, 10)
    : '';
  const weekMeals = state.meals
    .filter((m) => m.date >= planStart && m.date <= planEnd)
    .sort((a, b) => a.date.localeCompare(b.date));
  const active = state.meals.find((m) => m.id === selected);
  useEffect(() => {
    if (selected && editor.current) {
      editor.current.focus({ preventScroll: true });
      editor.current.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    }
  }, [selected]);
  const validEaten =
    !!active &&
    active.ingredients.length > 0 &&
    active.date <= today() &&
    active.servings >= 1 &&
    active.servings <= 20;
  function openMeal(id: string) {
    const meal = state.meals.find((m) => m.id === id);
    if (meal && (meal.date < planStart || meal.date > planEnd))
      setPlanStart(shiftMealDate(meal.date, -(periodDays - 1)));
    setSelected(id);
    if (id === selected)
      editor.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  }
  const change = (patch: Partial<Meal>) =>
    onChange({
      ...state,
      meals: state.meals.map((m) =>
        m.id === selected ? { ...m, ...patch } : m
      ),
    });
  const update = (id: string, patch: Partial<Ingredient>) =>
    change({
      ingredients: active!.ingredients.map((i) =>
        i.id === id ? { ...i, ...patch } : i
      ),
    });
  const [excluded, setExcluded] = useState<string[]>([]),
    [shoppingStatus, setShoppingStatus] = useState('');
  function addRecipe(
    recipe: Pick<Meal, 'name' | 'ingredients' | 'servings' | 'recipeNote'>
  ) {
    if (state.meals.length >= 60) return;
    const meal = newRecipeMeal(recipe, today());
    onChange({ ...state, meals: [...state.meals, meal] });
    if (meal.date < planStart || meal.date > planEnd)
      setPlanStart(shiftMealDate(meal.date, -(periodDays - 1)));
    setSelected(meal.id);
  }
  const shopping = recipeShoppingList(weekMeals, excluded);
  return (
    <section id="meal-planner" className="space-y-4 scroll-mt-48">
      <h2 className="text-2xl font-bold">Måltidsplanerare / Meal planner</h2>
      <p>
        Sök livsmedel eller maträtt, bekräfta valet och ange gram. En maträtt är
        ett databasgenomsnitt, inte ditt exakta recept. För egna recept: lägg
        varje ingrediens och justera t.ex. grädden. Rå/kokt vikt och allergener
        måste kontrolleras. Inga automatiska kalorimål.
      </p>
      <a
        className="underline"
        href="https://www.livsmedelsverket.se/om-oss/psidata/livsmedelsdatabasen/"
        target="_blank"
        rel="noreferrer"
      >
        Källa: Livsmedelsverket · CC BY 4.0 · per 100 g ätlig del
      </a>
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 space-y-3">
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-sm">
            {sv ? 'Periodens start' : 'Period starts'}
            <input
              className="experience-input"
              type="date"
              value={planStart}
              onChange={(e) => {
                if (e.target.value) setPlanStart(e.target.value);
              }}
            />
          </label>
          <label className="text-sm">
            {sv ? 'Period' : 'Period'}
            <select
              className="experience-input"
              value={periodDays}
              onChange={(e) => setPeriodDays(Number(e.target.value) as 7 | 30)}
            >
              <option value={7}>{sv ? '7 dagar' : '7 days'}</option>
              <option value={30}>{sv ? '30 dagar' : '30 days'}</option>
            </select>
          </label>
          <div className="flex gap-2">
            <button
              type="button"
              className="experience-button secondary"
              aria-label={sv ? 'Föregående period' : 'Previous period'}
              onClick={() =>
                setPlanStart(shiftMealDate(planStart, -periodDays))
              }
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              className="experience-button secondary"
              onClick={() =>
                setPlanStart(shiftMealDate(today(), -(periodDays - 1)))
              }
            >
              {sv ? 'Till idag' : 'Through today'}
            </button>
            <button
              type="button"
              className="experience-button secondary"
              aria-label={sv ? 'Nästa period' : 'Next period'}
              onClick={() => setPlanStart(shiftMealDate(planStart, periodDays))}
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
        <p className="text-xs text-[var(--text-muted)]">
          {planStart} – {planEnd} ·{' '}
          {sv
            ? 'Listan, graferna och inköpslistan följer samma period.'
            : 'List, charts and shopping list use the same period.'}
        </p>
      </div>
      <MealNutritionCharts
        meals={state.meals}
        start={planStart}
        days={periodDays}
      />
      <MealJournal
        meals={state.meals}
        start={planStart}
        end={planEnd}
        selected={selected}
        onEdit={openMeal}
      />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="experience-button"
          disabled={state.meals.length >= 60}
          onClick={() => {
            const meal = {
              id: crypto.randomUUID(),
              date: today(),
              name: sv ? 'Ny måltid' : 'New meal',
              servings: 1,
              ingredients: [],
            };
            onChange({ ...state, meals: [...state.meals, meal] });
            if (meal.date < planStart || meal.date > planEnd)
              setPlanStart(shiftMealDate(meal.date, -(periodDays - 1)));
            setSelected(meal.id);
          }}
        >
          Lägg till måltid / Add meal
        </button>
        <label>
          {sv ? 'Öppna annan sparad måltid' : 'Open another saved meal'}
          <select
            className="experience-input"
            value={selected}
            onChange={(e) => {
              openMeal(e.target.value);
            }}
          >
            <option value="">Välj / Select</option>
            {state.meals.map((m) => (
              <option key={m.id} value={m.id}>
                {m.date} · {m.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      {active && (
        <div
          id="meal-editor"
          ref={editor}
          tabIndex={-1}
          className="scroll-mt-48 space-y-4 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-xl font-bold">
              {sv ? 'Redigera måltid' : 'Edit meal'}
            </h3>
            <button
              type="button"
              className="experience-button secondary gap-2"
              onClick={() => setSelected('')}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {sv ? 'Stäng redigering' : 'Close editor'}
            </button>
          </div>
          <p className="text-xs text-[var(--text-secondary)]">
            {sv
              ? 'Ändringar ligger i ditt utkast tills du sparar måltider nedan. Att stänga redigeringen tar inte bort dem.'
              : 'Edits stay in your draft until you save wellness below. Closing the editor keeps them.'}
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            <label>
              Namn / Name
              <input
                className="experience-input"
                maxLength={120}
                value={active.name}
                onChange={(e) => change({ name: e.target.value })}
              />
            </label>
            <label>
              Datum / Date
              <input
                className="experience-input"
                type="date"
                value={active.date}
                onChange={(e) => change({ date: e.target.value })}
              />
            </label>
            <label>
              Portioner i receptet / Recipe servings
              <input
                className="experience-input"
                type="number"
                min={1}
                max={20}
                value={active.servings}
                onChange={(e) => change({ servings: Number(e.target.value) })}
              />
            </label>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-3">
            <h4 className="font-semibold">
              {sv ? 'Har du ätit måltiden?' : 'Have you eaten this meal?'}
            </h4>
            <p className="text-sm text-[var(--text-secondary)]">
              {sv
                ? 'Receptportioner beskriver hela receptet. Endast de portioner du markerar som ätna räknas i graferna.'
                : 'Recipe servings describe the whole recipe. Only portions you explicitly log as eaten count in charts.'}
            </p>
            {active.status === 'eaten' ? (
              <>
                <p className="flex items-center gap-2 text-sm font-semibold text-[var(--accent-success)]">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  {sv ? 'Markerad som äten' : 'Marked as eaten'}
                </p>
                <label className="block text-sm">
                  {sv ? 'Portioner jag åt' : 'Servings I ate'}
                  <input
                    className="experience-input"
                    type="number"
                    min={0.1}
                    max={active.servings}
                    step="0.1"
                    value={active.consumedServings ?? 1}
                    onChange={(e) =>
                      change({ consumedServings: Number(e.target.value) })
                    }
                  />
                </label>
                {(!validEaten ||
                  !Number.isFinite(active.consumedServings) ||
                  active.consumedServings! < 0.1 ||
                  active.consumedServings! > active.servings) && (
                  <p role="alert">
                    {sv
                      ? 'Ange en giltig mängd (0,1 till receptets antal portioner), ingredienser och ett datum som inte ligger i framtiden.'
                      : 'Use a valid amount (0.1 to recipe servings), ingredients and a non-future date.'}
                  </p>
                )}
                <button
                  type="button"
                  className="experience-button secondary"
                  onClick={() =>
                    change({ status: 'planned', consumedServings: undefined })
                  }
                >
                  {sv ? 'Ångra: endast planerad' : 'Undo: planned only'}
                </button>
              </>
            ) : (
              <button
                type="button"
                className="experience-button gap-2"
                disabled={!validEaten}
                onClick={() => change({ status: 'eaten', consumedServings: 1 })}
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {sv ? 'Markera 1 portion som äten' : 'Log 1 serving as eaten'}
              </button>
            )}
            {!validEaten && active.status !== 'eaten' && (
              <p className="text-xs">
                {sv
                  ? 'Lägg till ingredienser och välj dagens eller ett tidigare datum innan du registrerar intag.'
                  : 'Add ingredients and use today or a past date before logging intake.'}
              </p>
            )}
          </div>
          {active.recipeNote && (
            <p className="rounded-lg bg-[var(--bg-canvas)] p-3 text-xs whitespace-pre-wrap">
              {active.recipeNote}
            </p>
          )}
          <FoodSearch
            key={active.id}
            lookupEnabled={lookupEnabled}
            disabled={active.ingredients.length >= 30}
            onBusy={setBusy}
            onRecipe={state.meals.length < 60 ? addRecipe : undefined}
            onAdd={(food) =>
              change({ ingredients: [...active.ingredients, food] })
            }
          />
          {active.ingredients.map((i) => (
            <div className="border rounded p-3 space-y-2" key={i.id}>
              <div className="flex flex-wrap gap-2 items-end">
                <label className="flex-1 min-w-0">
                  Livsmedel / Food
                  <input
                    className="experience-input"
                    value={i.name}
                    maxLength={180}
                    disabled={i.foodId !== null}
                    onChange={(e) => update(i.id, { name: e.target.value })}
                  />
                </label>
                <label>
                  Gram
                  <input
                    className="experience-input"
                    type="number"
                    min={0.1}
                    max={10000}
                    step="0.1"
                    value={i.grams}
                    onChange={(e) =>
                      update(i.id, { grams: Number(e.target.value) })
                    }
                  />
                </label>
                <button
                  className="underline"
                  type="button"
                  onClick={() =>
                    change({
                      ingredients: active.ingredients.filter(
                        (x) => x.id !== i.id
                      ),
                    })
                  }
                >
                  Ta bort / Remove
                </button>
              </div>
              <p className="text-xs">
                {i.source} · näringsvärden per 100 g / nutrients per 100 g
              </p>
              {i.foodId === null && (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {Object.keys(i.per100).map((k) => (
                    <label key={k}>
                      {k}
                      <input
                        className="experience-input"
                        type="number"
                        min={0}
                        max={k === 'kcal' ? 1000 : 100}
                        step="0.1"
                        value={i.per100[k as keyof Nutrients] ?? ''}
                        onChange={(e) =>
                          update(i.id, {
                            per100: {
                              ...i.per100,
                              [k]:
                                e.target.value === ''
                                  ? null
                                  : Number(e.target.value),
                            },
                          })
                        }
                      />
                    </label>
                  ))}
                </div>
              )}
            </div>
          ))}
          <button
            className="experience-button secondary"
            type="button"
            disabled={active.ingredients.length >= 30}
            onClick={() =>
              change({
                ingredients: [
                  ...active.ingredients,
                  {
                    id: crypto.randomUUID(),
                    name: 'Eget livsmedel',
                    grams: 100,
                    foodId: null,
                    source: 'manual',
                    per100: {
                      kcal: null,
                      protein: null,
                      carbohydrate: null,
                      fat: null,
                      fibre: null,
                    },
                  },
                ],
              })
            }
          >
            Lägg till eget livsmedel / Manual food
          </button>
          <h3 className="font-bold">
            Per portion / Per serving (uppskattning / estimate)
          </h3>
          <NutrientSummary
            ingredients={active.ingredients}
            servings={active.servings || 1}
          />
          <p className="text-xs">
            — = uppgift saknas, inte noll. Egna värden är självrapporterade. /
            Missing is not zero.
          </p>
          <button
            className="underline"
            type="button"
            onClick={() => {
              onChange({
                ...state,
                meals: state.meals.filter((m) => m.id !== selected),
              });
              setSelected('');
            }}
          >
            Ta bort måltid / Remove meal
          </button>
        </div>
      )}
      <MealPartnerCatalog
        enabled={lookupEnabled && !catalogMode}
        onUse={addRecipe}
        disabled={state.meals.length >= 60}
      />
      <details className="rounded-xl border border-[var(--border-subtle)] p-4">
        <summary className="font-semibold cursor-pointer">
          {sv ? 'Inköpslista för perioden' : 'Shopping list for period'}
        </summary>
        <p className="my-2 text-xs text-[var(--text-secondary)]">
          {planStart} – {planEnd} ·{' '}
          {sv
            ? 'Ingredienser för hela recepten, både planerade och ätna. Inte en summering av intag.'
            : 'Whole recipe ingredients, planned and eaten. Not a record of intake.'}
        </p>
        <fieldset className="mb-4 space-y-2">
          <legend className="text-sm font-semibold">
            {sv ? 'Välj recept att handla till' : 'Choose recipes to shop for'}
          </legend>
          {weekMeals.map((m) => (
            <label className="flex gap-2 text-sm" key={m.id}>
              <input
                type="checkbox"
                checked={!excluded.includes(m.id)}
                onChange={(e) =>
                  setExcluded((old) =>
                    e.target.checked
                      ? old.filter((id) => id !== m.id)
                      : [...old, m.id]
                  )
                }
              />
              {m.date} · {m.name} · {m.servings}{' '}
              {sv ? 'portion(er)' : 'serving(s)'}
            </label>
          ))}
        </fieldset>
        <ul className="space-y-2 text-sm">
          {[...shopping.entries()].map(([key, i]) => (
            <li
              className="flex justify-between gap-3 border-t border-[var(--border-subtle)] pt-2"
              key={key}
            >
              <span>{i.name}</span>
              <strong className="shrink-0">
                {Math.round(i.grams * 10) / 10} g
              </strong>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="experience-button secondary mt-4"
          disabled={!shopping.size}
          onClick={() => {
            const text = [
              `Calathltx ${planStart} – ${planEnd}`,
              ...[...shopping.values()].map(
                (i) => `${i.name}: ${Math.round(i.grams * 10) / 10} g`
              ),
            ].join('\n');
            const url = URL.createObjectURL(
              new Blob([text], { type: 'text/plain;charset=utf-8' })
            );
            const a = document.createElement('a');
            a.href = url;
            a.download = 'calathltx-shopping-list.txt';
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            setShoppingStatus(
              sv
                ? 'Inköpslista skapad. Ingen beställning skickad.'
                : 'Shopping list created. No order sent.'
            );
          }}
        >
          {sv ? 'Ladda ner inköpslista' : 'Download shopping list'}
        </button>
        <p role="status" className="mt-2 text-xs">
          {shoppingStatus}
        </p>
        {!shopping.size && (
          <p className="text-sm">
            {sv
              ? 'Inga ingredienser i perioden.'
              : 'No ingredients in this period.'}
          </p>
        )}
      </details>
    </section>
  );
}
