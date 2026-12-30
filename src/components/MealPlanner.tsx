import { useState } from 'react';
import { communityAction } from '../services/community';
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
  const totals = mealTotals(ingredients);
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
}: {
  state: Wellness;
  onChange: (s: Wellness) => void;
  onBusy?: (b: boolean) => void;
  lookupEnabled?: boolean;
}) {
  const [selected, setSelected] = useState(''),
    [query, setQuery] = useState(''),
    [results, setResults] = useState<{ id: number; name: string }[]>([]),
    [busy, setLocalBusy] = useState(false),
    [error, setError] = useState('');
  const setBusy = (b: boolean) => {
    setLocalBusy(b);
    onBusy(b);
  };
  const [planStart, setPlanStart] = useState(today());
  const planEnd = Number.isFinite(Date.parse(planStart))
    ? new Date(Date.parse(planStart) + 6 * 864e5).toISOString().slice(0, 10)
    : '';
  const weekMeals = state.meals
    .filter((m) => m.date >= planStart && m.date <= planEnd)
    .sort((a, b) => a.date.localeCompare(b.date));
  const active = state.meals.find((m) => m.id === selected);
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
  const shopping = new Map<string, { name: string; grams: number }>();
  for (const m of weekMeals)
    for (const i of m.ingredients) {
      const key = i.foodId ? String(i.foodId) : i.name.toLowerCase();
      const old = shopping.get(key);
      shopping.set(key, { name: i.name, grams: (old?.grams || 0) + i.grams });
    }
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
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="experience-button"
          disabled={state.meals.length >= 60}
          onClick={() => {
            const meal = {
              id: crypto.randomUUID(),
              date: today(),
              name: 'Ny måltid / New meal',
              servings: 1,
              ingredients: [],
            };
            onChange({ ...state, meals: [...state.meals, meal] });
            setSelected(meal.id);
          }}
        >
          Lägg till måltid / Add meal
        </button>
        <label>
          Måltid / Meal
          <select
            className="experience-input"
            value={selected}
            onChange={(e) => {
              setSelected(e.target.value);
              setResults([]);
              setError('');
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
        <div className="space-y-4 rounded border p-3">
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
          <div className="flex flex-wrap items-end gap-2">
            <label className="flex-1 min-w-0">
              Sök livsmedel / maträtt (svenska)
              <input
                className="experience-input"
                value={query}
                maxLength={80}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <button
              type="button"
              className="experience-button secondary"
              disabled={!lookupEnabled || busy || query.trim().length < 2}
              onClick={async () => {
                setBusy(true);
                setError('');
                try {
                  const r = await communityAction<{ items: typeof results }>(
                    'foodSearch',
                    { query }
                  );
                  setResults(r.items);
                  if (!r.items.length) setError('Inga träffar / No matches');
                } catch (e) {
                  setError(
                    e instanceof Error ? e.message : 'Food lookup failed'
                  );
                } finally {
                  setBusy(false);
                }
              }}
            >
              Sök / Search
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
          {busy && <p role="status">Hämtar livsmedelsdata… / Loading…</p>}
          <ul className="space-y-2 max-h-64 overflow-auto">
            {results.map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  className="underline text-left"
                  disabled={busy || active.ingredients.length >= 30}
                  onClick={async () => {
                    const mealId = selected;
                    setBusy(true);
                    setError('');
                    try {
                      const food = await communityAction<
                        Omit<Ingredient, 'id' | 'grams'>
                      >('foodDetails', { id: r.id });
                      if (mealId !== selected) return;
                      change({
                        ingredients: [
                          ...active.ingredients,
                          { ...food, id: crypto.randomUUID(), grams: 100 },
                        ],
                      });
                      setResults([]);
                    } catch (e) {
                      setError(
                        e instanceof Error ? e.message : 'Lookup failed'
                      );
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  {r.name} · Lägg till 100 g / Add 100 g
                </button>
              </li>
            ))}
          </ul>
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
      <details>
        <summary>
          Veckoplan och inköpslista / Weekly plan & shopping list
        </summary>
        <label>
          Veckan börjar / Week starts
          <input
            className="experience-input"
            type="date"
            value={planStart}
            onChange={(e) => setPlanStart(e.target.value)}
          />
        </label>
        <p>
          {planStart} – {planEnd}
        </p>
        <ul>
          {weekMeals.map((m) => (
            <li key={m.id}>
              {m.date} · {m.name} · {m.servings} portion(er)
            </li>
          ))}
        </ul>
        <h3 className="font-bold mt-3">
          Ingredienser för hela recepten / Whole recipe ingredients
        </h3>
        <ul>
          {[...shopping.values()].map((i) => (
            <li key={i.name}>
              {i.name}: {Math.round(i.grams * 10) / 10} g
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}
