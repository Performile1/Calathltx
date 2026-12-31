import { useRef, useEffect, useState } from 'react';
import { BookOpen, ShoppingBasket } from 'lucide-react';
import { useI18n } from '../i18n';
import { communityAction } from '../services/community';
import type { Ingredient, Meal } from '../types/wellness';
export interface RecipeDraft {
  available: boolean;
  name: string;
  sourceId?: number;
  sourceUrl?: string;
  ingredients: Omit<Ingredient, 'id'>[];
  beforeTotal?: number | null;
  afterTotal?: number | null;
}
export const recipeLookup = (id: number) =>
  communityAction<RecipeDraft>('foodRecipe', { id });
export function RecipeImport({
  foodId,
  onImport,
  onBusy = () => {},
  load = recipeLookup,
  sourceLabel = 'Livsmedelsverket (CC BY 4.0)',
}: {
  foodId: number;
  onImport: (
    recipe: Pick<Meal, 'name' | 'servings' | 'ingredients' | 'recipeNote'>
  ) => void;
  onBusy?: (v: boolean) => void;
  load?: (id: number) => Promise<RecipeDraft>;
  sourceLabel?: string;
}) {
  const { locale } = useI18n(),
    sv = locale === 'sv';
  const [draft, setDraft] = useState<RecipeDraft | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [servings, setServings] = useState(''),
    [confirmed, setConfirmed] = useState(false);
  const alive = useRef(true),
    callback = useRef(onBusy);
  callback.current = onBusy;
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      callback.current(false);
    };
  }, []);
  async function read() {
    setBusy(true);
    callback.current(true);
    setError('');
    setConfirmed(false);
    try {
      const d = await load(foodId);
      if (alive.current) setDraft(d);
    } catch {
      if (alive.current)
        setError(
          sv
            ? 'Receptet kunde inte hämtas eller saknar säkra mängder. Försök igen eller skapa eget recept.'
            : 'Recipe unavailable or quantities unsupported. Retry or create your own recipe.'
        );
    } finally {
      if (alive.current) {
        setBusy(false);
        callback.current(false);
      }
    }
  }
  const count = Number(servings),
    valid = Number.isInteger(count) && count >= 1 && count <= 20;
  return (
    <div className="space-y-3 border-t border-[var(--border-subtle)] pt-3">
      <button
        type="button"
        className="experience-button secondary gap-2"
        disabled={busy}
        onClick={() => void read()}
      >
        <BookOpen className="h-4 w-4" aria-hidden="true" />
        {busy
          ? sv
            ? 'Hämtar recept…'
            : 'Loading recipe…'
          : sv
            ? 'Granska ingrediensrecept'
            : 'Review ingredient recipe'}
      </button>
      {error && <p role="alert">{error}</p>}
      {draft && !draft.available && (
        <p role="status" className="text-sm">
          {sv
            ? 'Ingen ingredienslista finns för detta livsmedel. Använd det som en färdig maträtt eller skapa ett eget recept.'
            : 'No ingredient recipe is available. Use the composite dish value or create your own recipe.'}
        </p>
      )}
      {draft?.available && (
        <div className="space-y-3">
          <h4 className="font-bold">{draft.name}</h4>
          <p className="text-sm">
            {sv
              ? `Källa: ${sourceLabel}. Mängder nedan är före tillagning, inte portionsstorlekar. Bestäm hur många portioner hela receptet ger och granska ingredienserna.`
              : `Source: ${sourceLabel}. Quantities below are before cooking, not serving sizes. Choose the yield in servings and review ingredients.`}
          </p>
          <ul className="space-y-1 text-sm">
            {draft.ingredients.map((i, index) => (
              <li
                className="flex justify-between gap-3"
                key={`${i.foodId}:${index}`}
              >
                <span>{i.name}</span>
                <strong className="shrink-0">{i.grams} g</strong>
              </li>
            ))}
          </ul>
          {(draft.beforeTotal || draft.afterTotal) && (
            <p className="text-xs text-[var(--text-secondary)]">
              {sv
                ? 'Källans totalvikt före/efter tillagning'
                : 'Source total before/after cooking'}
              : {draft.beforeTotal ?? '—'} g / {draft.afterTotal ?? '—'} g
            </p>
          )}
          <label className="block text-sm">
            {sv
              ? 'Antal portioner som hela receptet ger'
              : 'Servings produced by whole recipe'}
            <input
              className="experience-input"
              type="number"
              min={1}
              max={20}
              step={1}
              value={servings}
              onChange={(e) => setServings(e.target.value)}
            />
          </label>
          <p className="text-xs">
            {sv
              ? 'Näring räknas om från ingrediensernas angivna mängder utan källans retentions-/tillagningsfaktorer. Resultatet kan skilja sig från färdigrättens värde. Välj rätt rå/kokt variant, kontrollera allergener och lägg till saknade kryddor eller tillbehör själv.'
              : 'Nutrition is recalculated from listed ingredients without source retention/cooking factors; it may differ from composite dish values. Check raw/cooked variants, allergens and missing seasoning or sides.'}
          </p>
          <label className="flex gap-2 text-sm">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
            />
            {sv
              ? 'Jag har granskat mängder, portioner och ingredienser.'
              : 'I reviewed quantities, servings and ingredients.'}
          </label>
          <button
            type="button"
            className="experience-button gap-2"
            disabled={!valid || !confirmed || busy}
            onClick={() => {
              if (!valid || !confirmed) return;
              onImport({
                name: draft.name,
                servings: count,
                ingredients: draft.ingredients.map((i) => ({
                  ...i,
                  id: crypto.randomUUID(),
                })),
                recipeNote:
                  `Bearbetat ingrediensrecept från ${sourceLabel}. Mängder före tillagning; portioner användarvalda. Näringsberäkning utan retentions-/tillagningsfaktorer. ` +
                  (draft.sourceUrl || ''),
              });
              setDraft(null);
            }}
          >
            <ShoppingBasket className="h-4 w-4" aria-hidden="true" />
            {sv ? 'Använd som nytt recept' : 'Use as new recipe'}
          </button>
        </div>
      )}
    </div>
  );
}

const demoRecipe = async (): Promise<RecipeDraft> => ({
  available: true,
  name: 'Exempelrätt – inte ett officiellt recept',
  beforeTotal: 300,
  afterTotal: 250,
  ingredients: [
    {
      foodId: null,
      name: 'Exempelingrediens A',
      grams: 200,
      source: 'manual',
      per100: {
        kcal: null,
        protein: null,
        carbohydrate: null,
        fat: null,
        fibre: null,
      },
    },
    {
      foodId: null,
      name: 'Exempelingrediens B',
      grams: 100,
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
});
export function DemoRecipeImport() {
  const [notice, setNotice] = useState('');
  return (
    <section className="experience-card space-y-3">
      <h2 className="text-xl font-bold">
        Receptimport – isolerat test / Recipe import preview
      </h2>
      <p>
        Endast testmängder utan näringsvärden, inte Livsmedelsverkets recept.
        Ingen extern hämtning eller sparning.
      </p>
      <RecipeImport
        foodId={1}
        load={demoRecipe}
        sourceLabel="testdata (inte officiellt recept)"
        onImport={(r) =>
          setNotice(
            `Ny demokopia: ${r.servings} portioner, ${r.ingredients.length} ingredienser. Ingen måltid sparad.`
          )
        }
      />
      <p role="status">{notice}</p>
    </section>
  );
}
