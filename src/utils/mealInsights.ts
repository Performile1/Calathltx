import type { Meal, Nutrients } from '../types/wellness';
import { mealTotals } from '../../functions/wellnessDomain';
export const NUTRIENT_KEYS = [
  'kcal',
  'protein',
  'carbohydrate',
  'fat',
  'fibre',
] as const;
export const shiftMealDate = (date: string, days: number) =>
  new Date(Date.parse(date + 'T12:00:00Z') + days * 864e5)
    .toISOString()
    .slice(0, 10);
const empty = (): Nutrients => ({
  kcal: null,
  protein: null,
  carbohydrate: null,
  fat: null,
  fibre: null,
});
export function servingNutrition(meal: Meal, portions = 1): Nutrients {
  if (
    !meal.ingredients.length ||
    !Number.isFinite(meal.servings) ||
    meal.servings <= 0 ||
    !Number.isFinite(portions) ||
    portions <= 0
  )
    return empty();
  const total = mealTotals(meal.ingredients);
  return Object.fromEntries(
    NUTRIENT_KEYS.map((k) => [
      k,
      total[k] == null
        ? null
        : Math.round((total[k] / meal.servings) * portions * 10) / 10,
    ])
  ) as Nutrients;
}
export function mealInsights(
  meals: Meal[],
  start: string,
  days: 7 | 30,
  today = new Date().toLocaleDateString('sv-SE')
) {
  const end = shiftMealDate(start, days - 1),
    inRange = meals.filter((m) => m.date >= start && m.date <= end);
  const eaten = inRange.filter(
    (m) =>
      m.status === 'eaten' &&
      m.date <= today &&
      Number.isFinite(m.consumedServings) &&
      m.consumedServings! >= 0.1 &&
      m.consumedServings! <= m.servings &&
      m.ingredients.length > 0
  );
  const daily = Array.from({ length: days }, (_, i) => {
    const date = shiftMealDate(start, i),
      entries = eaten.filter((m) => m.date === date);
    const values = entries.map((m) => servingNutrition(m, m.consumedServings));
    const totals = Object.fromEntries(
      NUTRIENT_KEYS.map((k) => [
        k,
        !entries.length || values.some((v) => v[k] == null)
          ? null
          : Math.round(values.reduce((n, v) => n + v[k]!, 0) * 10) / 10,
      ])
    ) as Nutrients;
    return { date, count: entries.length, ...totals };
  });
  const known = Object.fromEntries(
    NUTRIENT_KEYS.map((k) => [
      k,
      {
        sum: Math.round(daily.reduce((n, d) => n + (d[k] ?? 0), 0) * 10) / 10,
        completeDays: daily.filter((d) => d.count > 0 && d[k] != null).length,
        missingDays: daily.filter((d) => d.count > 0 && d[k] == null).length,
      },
    ])
  ) as Record<
    keyof Nutrients,
    { sum: number; completeDays: number; missingDays: number }
  >;
  return {
    start,
    end,
    daily,
    known,
    eatenCount: eaten.length,
    loggedDays: daily.filter((d) => d.count > 0).length,
    plannedCount: inRange.filter((m) => m.status !== 'eaten').length,
  };
}

/** Old community releases strip unknown meal metadata. Never acknowledge that
 * response as an intake save or discard the user's draft. */
export function mealIntakeReceiptMatches(requested: Meal[], returned: Meal[]) {
  return requested.every((m) => {
    if (
      m.recipeNote !== undefined &&
      returned.find((v) => v.id === m.id)?.recipeNote !== m.recipeNote
    )
      return false;
    if (m.status === undefined) return true;
    const saved = returned.find((v) => v.id === m.id);
    return (
      saved?.status === m.status &&
      (m.status !== 'eaten' || saved.consumedServings === m.consumedServings)
    );
  });
}
