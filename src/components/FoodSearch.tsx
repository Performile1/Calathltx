import { RecipeImport } from './RecipeImport';
import { useEffect, useId, useRef, useState } from 'react';
import { Search, LoaderCircle, Plus, X } from 'lucide-react';
import { useI18n } from '../i18n';
import { communityAction } from '../services/community';
import type { Ingredient } from '../types/wellness';
export type FoodSuggestion = { id: number; name: string };
type Food = Omit<Ingredient, 'id' | 'grams'> & { recipeAvailable?: boolean };
export const foodSearchError = (error: unknown, sv: boolean) => {
  const code = (error as { code?: string })?.code || '',
    message = error instanceof Error ? error.message : '';
  if (code.includes('unauthenticated'))
    return sv
      ? 'Logga in igen för att söka. Ditt måltidsutkast är kvar.'
      : 'Sign in again to search. Your meal draft is retained.';
  if (message.includes('Unknown operation'))
    return sv
      ? 'Livsmedelssökningen behöver senaste community-funktionen. Be ägaren publicera den.'
      : 'Food search needs the latest community function. Ask the owner to deploy it.';
  if (message.includes('limit') || code.includes('resource-exhausted'))
    return sv
      ? 'För många sökningar. Vänta en minut och försök igen.'
      : 'Too many searches. Wait a minute and retry.';
  return sv
    ? 'Sökningen kunde inte slutföras. Försök igen eller lägg till ett eget livsmedel nedan.'
    : 'Search could not finish. Retry or add a manual food below.';
};
export const foodLookup = {
  search: async (query: string) =>
    (
      await communityAction<{ items: FoodSuggestion[] }>('foodSearch', {
        query,
      })
    ).items,
  details: (id: number) => communityAction<Food>('foodDetails', { id }),
};
export function FoodSearch({
  onAdd,
  onRecipe,
  disabled = false,
  lookupEnabled = true,
  onBusy = () => {},
  lookup = foodLookup,
}: {
  onAdd: (food: Ingredient) => void;
  onRecipe?: (
    recipe: Pick<
      import('../types/wellness').Meal,
      'name' | 'servings' | 'ingredients' | 'recipeNote'
    >
  ) => void;
  disabled?: boolean;
  lookupEnabled?: boolean;
  onBusy?: (v: boolean) => void;
  lookup?: typeof foodLookup;
}) {
  const { locale } = useI18n(),
    sv = locale === 'sv',
    listId = useId();
  const [query, setQuery] = useState(''),
    [items, setItems] = useState<FoodSuggestion[]>([]),
    [loading, setLoading] = useState(false),
    [choosing, setChoosing] = useState(false),
    [error, setError] = useState(''),
    [searched, setSearched] = useState(false),
    [expanded, setExpanded] = useState(false),
    [active, setActive] = useState(-1),
    [picked, setPicked] = useState<Food | null>(null),
    [grams, setGrams] = useState('100'),
    [retry, setRetry] = useState(0);
  const generation = useRef(0),
    alive = useRef(true),
    callback = useRef(onBusy),
    input = useRef<HTMLInputElement>(null),
    cache = useRef(new Map<string, FoodSuggestion[]>());
  callback.current = onBusy;
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      generation.current++;
      callback.current(false);
    };
  }, []);
  useEffect(() => {
    const turn = ++generation.current,
      q = query.trim();
    setItems([]);
    setActive(-1);
    setError('');
    setSearched(false);
    setLoading(false);
    if (!lookupEnabled || disabled || q.length < 2 || q.length > 80 || picked)
      return;
    const timer = setTimeout(async () => {
      setLoading(true);
      setExpanded(true);
      try {
        let results = cache.current.get(q);
        if (!results) {
          results = await lookup.search(q);
          if (cache.current.size >= 30)
            cache.current.delete(cache.current.keys().next().value!);
          cache.current.set(q, results);
        }
        if (alive.current && turn === generation.current) {
          setItems(results);
          setSearched(true);
        }
      } catch (e) {
        if (alive.current && turn === generation.current)
          setError(foodSearchError(e, sv));
      } finally {
        if (alive.current && turn === generation.current) setLoading(false);
      }
    }, 500);
    return () => {
      clearTimeout(timer);
    };
  }, [query, lookupEnabled, disabled, picked, retry, lookup, sv]);
  useEffect(() => {
    if (expanded && active >= 0)
      document
        .getElementById(`${listId}-option-${active}`)
        ?.scrollIntoView?.({ block: 'nearest' });
  }, [active, expanded, listId]);
  async function choose(suggestion: FoodSuggestion) {
    if (choosing || disabled) return;
    const turn = ++generation.current;
    setChoosing(true);
    callback.current(true);
    setExpanded(false);
    setLoading(false);
    setError('');
    try {
      const food = await lookup.details(suggestion.id);
      if (alive.current && turn === generation.current) {
        setPicked(food);
        setQuery(suggestion.name);
        setGrams('100');
        setItems([]);
      }
    } catch (e) {
      if (alive.current && turn === generation.current)
        setError(foodSearchError(e, sv));
    } finally {
      if (alive.current) {
        setChoosing(false);
        callback.current(false);
      }
    }
  }
  const quantity = Number(grams.replace(',', '.')),
    valid = Number.isFinite(quantity) && quantity >= 0.1 && quantity <= 10000;
  return (
    <div
      className="relative space-y-3"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node))
          setExpanded(false);
      }}
    >
      <label
        className="block text-sm font-semibold"
        htmlFor={`${listId}-input`}
      >
        {sv ? 'Sök livsmedel eller maträtt' : 'Search food or dish'}
      </label>
      <div className="relative">
        <Search
          className="absolute left-3 top-3.5 h-4 w-4 text-[var(--text-muted)]"
          aria-hidden="true"
        />
        <input
          id={`${listId}-input`}
          ref={input}
          className="experience-input !pl-10"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={expanded && items.length > 0}
          aria-controls={`${listId}-list`}
          aria-activedescendant={
            expanded && active >= 0 ? `${listId}-option-${active}` : undefined
          }
          aria-describedby={`${listId}-hint`}
          autoComplete="off"
          disabled={disabled || choosing || !lookupEnabled}
          value={query}
          maxLength={80}
          placeholder={
            sv
              ? 'T.ex. kyckling, grädde eller lasagne'
              : 'e.g. kyckling, grädde or lasagne (Swedish)'
          }
          onFocus={() => {
            if (items.length) setExpanded(true);
          }}
          onChange={(e) => {
            setPicked(null);
            setQuery(e.target.value);
            setExpanded(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setExpanded(false);
              setActive(-1);
              e.preventDefault();
            } else if (
              items.length &&
              (e.key === 'ArrowDown' || e.key === 'ArrowUp')
            ) {
              e.preventDefault();
              setExpanded(true);
              setActive((i) =>
                e.key === 'ArrowDown'
                  ? (i + 1) % items.length
                  : i <= 0
                    ? items.length - 1
                    : i - 1
              );
            } else if (e.key === 'Enter') {
              e.preventDefault();
              if (expanded && active >= 0 && items[active])
                void choose(items[active]);
              else if (!picked) setRetry((n) => n + 1);
            }
          }}
        />
      </div>
      <p id={`${listId}-hint`} className="text-xs text-[var(--text-secondary)]">
        {sv
          ? 'Skriv minst två bokstäver på svenska. Välj förslag och ange sedan gram.'
          : 'Type at least two letters in Swedish. Choose a suggestion, then set grams.'}
      </p>
      {(loading || choosing) && (
        <p role="status" className="flex items-center gap-2 text-sm">
          <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
          {choosing
            ? sv
              ? 'Hämtar näringsvärden…'
              : 'Loading nutrients…'
            : sv
              ? 'Söker…'
              : 'Searching…'}
        </p>
      )}
      <ul
        id={`${listId}-list`}
        role="listbox"
        aria-label={sv ? 'Livsmedelsförslag' : 'Food suggestions'}
        hidden={!expanded || !items.length}
        className="max-h-64 overflow-y-auto rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-1 shadow-sm"
      >
        {items.map((item, index) => (
          <li
            key={item.id}
            id={`${listId}-option-${index}`}
            role="option"
            aria-selected={index === active}
            className={`rounded-lg ${index === active ? 'bg-[var(--accent-soft)]' : ''}`}
          >
            <button
              type="button"
              tabIndex={-1}
              className="min-h-11 w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-[var(--bg-subtle)]"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => void choose(item)}
            >
              {item.name}
            </button>
          </li>
        ))}
      </ul>
      {searched && !loading && !items.length && !picked && !error && (
        <p role="status" className="text-sm">
          {sv
            ? 'Inga träffar. Prova ett kortare svenskt ord, eller lägg till ett eget livsmedel.'
            : 'No matches. Try a shorter Swedish word or add a manual food.'}
        </p>
      )}
      {error && (
        <div role="alert" className="space-y-2">
          <p>{error}</p>
          <button
            type="button"
            className="experience-button secondary"
            disabled={disabled || choosing || query.trim().length < 2}
            onClick={() => {
              cache.current.delete(query.trim());
              setRetry((n) => n + 1);
            }}
          >
            {sv ? 'Försök igen' : 'Retry search'}
          </button>
        </div>
      )}
      {picked && (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <p className="font-semibold">{picked.name}</p>
            <button
              type="button"
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg"
              aria-label={sv ? 'Välj annat livsmedel' : 'Choose another food'}
              onClick={() => {
                setPicked(null);
                setQuery('');
                input.current?.focus();
              }}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <p className="text-xs">
            {sv
              ? 'Kontrollera rå/kokt variant. Ingen ingrediens tillagd ännu.'
              : 'Check raw/cooked variant. No ingredient added yet.'}
          </p>
          {onRecipe && picked.foodId && (
            <RecipeImport
              key={picked.foodId}
              foodId={picked.foodId}
              onImport={onRecipe}
              onBusy={onBusy}
            />
          )}
          <label className="block text-sm">
            {sv ? 'Mängd (gram)' : 'Amount (grams)'}
            <input
              className="experience-input"
              type="text"
              inputMode="decimal"
              value={grams}
              onChange={(e) => setGrams(e.target.value)}
            />
          </label>
          <button
            type="button"
            className="experience-button gap-2"
            disabled={disabled || !valid}
            onClick={() => {
              if (!valid || disabled) return;
              onAdd({ ...picked, id: crypto.randomUUID(), grams: quantity });
              setPicked(null);
              setQuery('');
              setItems([]);
              setSearched(false);
              input.current?.focus();
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {sv ? 'Lägg till ingrediens' : 'Add ingredient'}
          </button>
        </div>
      )}
    </div>
  );
}

// Explicit isolated preview only: no fabricated official nutrient values and no
// real requests. Manual food type prevents preview selections gaining source IDs.
const PREVIEW_LOOKUP = {
  search: async (q: string) =>
    ['Grädde – exempelförslag (demo)', 'Gräddfil – exempelförslag (demo)']
      .filter((name) =>
        name
          .toLocaleLowerCase('sv')
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .includes(
            q
              .toLocaleLowerCase('sv')
              .normalize('NFD')
              .replace(/[\u0300-\u036f]/g, '')
          )
      )
      .map((name, i) => ({ id: i + 1, name })),
  details: async (id: number): Promise<Food> => ({
    foodId: null,
    name: id === 1 ? 'Grädde – demo' : 'Gräddfil – demo',
    source: 'manual',
    per100: {
      kcal: null,
      protein: null,
      carbohydrate: null,
      fat: null,
      fibre: null,
    },
  }),
};
export function DemoFoodSearch() {
  const [added, setAdded] = useState<Ingredient[]>([]);
  return (
    <section className="experience-card space-y-4">
      <h2 className="text-xl font-bold">
        Skrivförslag – isolerad demo / Isolated typeahead demo
      </h2>
      <p className="text-sm">
        Skriv ”gr” eller ”gradde”. Förslagen är märkta exempel utan
        näringsvärden. Ingen sökning mot Firebase/Livsmedelsverket och ingen
        kontosparning.
      </p>
      <FoodSearch
        lookup={PREVIEW_LOOKUP}
        onAdd={(f) => setAdded((v) => [...v, f])}
      />
      <ul>
        {added.map((f) => (
          <li key={f.id}>
            {f.name} · {f.grams} g · endast i demominnet / demo memory only
          </li>
        ))}
      </ul>
    </section>
  );
}
