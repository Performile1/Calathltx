import { useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  Pencil,
  Search,
  Utensils,
} from 'lucide-react';
import { useI18n } from '../i18n';
import { servingNutrition } from '../utils/mealInsights';
import type { Meal } from '../types/wellness';
export function MealJournal({
  meals,
  start,
  end,
  selected,
  onEdit,
}: {
  meals: Meal[];
  start: string;
  end: string;
  selected: string;
  onEdit: (id: string) => void;
}) {
  const { locale, formatDate, formatNumber } = useI18n(),
    sv = locale === 'sv';
  const [search, setSearch] = useState(''),
    [filter, setFilter] = useState('all');
  const inPeriod = meals.filter((m) => m.date >= start && m.date <= end);
  const visible = inPeriod
    .filter(
      (m) =>
        (filter === 'all' ||
          (filter === 'eaten' ? m.status === 'eaten' : m.status !== 'eaten')) &&
        `${m.name} ${m.ingredients.map((i) => i.name).join(' ')}`
          .toLocaleLowerCase(locale)
          .includes(search.trim().toLocaleLowerCase(locale))
    )
    .sort((a, b) => a.date.localeCompare(b.date));
  const dates = [...new Set(visible.map((m) => m.date))];
  return (
    <section
      className="space-y-4"
      aria-label={sv ? 'Måltidslista' : 'Meal list'}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-xl font-bold">
          {sv ? 'Dina måltider' : 'Your meals'}
        </h3>
        <span className="text-xs text-[var(--text-muted)]">
          {inPeriod.length} {sv ? 'måltider i perioden' : 'meals in period'}
        </span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">
          {sv ? 'Hitta måltid eller ingrediens' : 'Find meal or ingredient'}
          <div className="relative">
            <Search
              className="absolute top-3.5 left-3 h-4 w-4 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              className="experience-input !pl-10"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                sv
                  ? 'T.ex. lunch, ris eller kyckling'
                  : 'e.g. lunch, rice or chicken'
              }
            />
          </div>
        </label>
        <label className="block text-sm">
          {sv ? 'Visa' : 'Show'}
          <select
            className="experience-input"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="all">{sv ? 'Alla måltider' : 'All meals'}</option>
            <option value="planned">{sv ? 'Planerade' : 'Planned'}</option>
            <option value="eaten">{sv ? 'Ätna' : 'Eaten'}</option>
          </select>
        </label>
      </div>
      {!visible.length && (
        <p className="rounded-xl border border-dashed border-[var(--border-strong)] p-4 text-sm">
          {inPeriod.length
            ? sv
              ? 'Inga måltider matchar filtret.'
              : 'No meals match this filter.'
            : sv
              ? 'Inga måltider i perioden. Lägg till en måltid eller byt datum.'
              : 'No meals in this period. Add a meal or change dates.'}
        </p>
      )}
      {dates.map((date) => (
        <div className="space-y-2" key={date}>
          <h4 className="flex items-center gap-2 text-sm font-semibold">
            <CalendarDays
              className="h-4 w-4 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            {formatDate(date)}
          </h4>
          <ul className="grid gap-3 lg:grid-cols-2">
            {visible
              .filter((m) => m.date === date)
              .map((m) => {
                const eaten = m.status === 'eaten',
                  values = servingNutrition(
                    m,
                    eaten ? m.consumedServings || 0 : 1
                  ),
                  Status = eaten ? CheckCircle2 : Clock3;
                return (
                  <li
                    key={m.id}
                    className={`min-w-0 rounded-xl border p-4 bg-[var(--bg-surface)] ${selected === m.id ? 'border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]' : 'border-[var(--border-subtle)]'}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h5 className="font-bold break-words">
                          {m.name || (sv ? 'Namnlös måltid' : 'Untitled meal')}
                        </h5>
                        <span
                          className={`mt-1 inline-flex items-center gap-1 text-xs ${eaten ? 'text-[var(--accent-success)]' : 'text-[var(--text-muted)]'}`}
                        >
                          <Status className="h-3.5 w-3.5" aria-hidden="true" />
                          {eaten
                            ? sv
                              ? 'Äten'
                              : 'Eaten'
                            : sv
                              ? 'Planerad'
                              : 'Planned'}{' '}
                          ·{' '}
                          {eaten
                            ? `${m.consumedServings} ${sv ? 'portion(er) registrerade' : 'serving(s) logged'}`
                            : `${m.servings} ${sv ? 'portion(er) i receptet' : 'recipe serving(s)'}`}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-3 text-sm hover:bg-[var(--bg-subtle)]"
                        aria-label={`${sv ? 'Redigera måltid' : 'Edit meal'}: ${m.name}`}
                        onClick={() => onEdit(m.id)}
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                        {sv ? 'Öppna' : 'Open'}
                      </button>
                    </div>
                    <p className="mt-2 text-sm text-[var(--text-secondary)] break-words">
                      {m.ingredients.length
                        ? m.ingredients
                            .map((i) => `${i.name} (${i.grams} g)`)
                            .join(' · ')
                        : sv
                          ? 'Lägg till ingredienser för näringsvärden.'
                          : 'Add ingredients for nutrition values.'}
                    </p>
                    <p className="mt-3 text-xs text-[var(--text-muted)]">
                      {eaten
                        ? sv
                          ? 'För den registrerade mängden'
                          : 'For your logged amount'
                        : sv
                          ? 'Per receptportion – ännu inte äten'
                          : 'Per recipe serving – not logged as eaten'}
                    </p>
                    <dl className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                      {(
                        ['kcal', 'protein', 'carbohydrate', 'fat'] as const
                      ).map((k) => (
                        <div key={k}>
                          <dt className="inline text-[var(--text-muted)]">
                            {k === 'kcal'
                              ? 'kcal'
                              : k === 'protein'
                                ? 'P'
                                : k === 'carbohydrate'
                                  ? 'K'
                                  : 'F'}{' '}
                          </dt>
                          <dd className="inline font-semibold">
                            {values[k] == null
                              ? '—'
                              : formatNumber(values[k]!, 1)}
                            {k !== 'kcal' ? ' g' : ''}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </li>
                );
              })}
          </ul>
        </div>
      ))}
    </section>
  );
}
