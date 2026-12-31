import { integer, text, date, httpsUrl } from './domain.js';
export const FEATURE_DEFAULTS = {
  revision: 0,
  family: {
    enabled: false,
    seats: 2,
    plan: 'pro',
    currency: 'SEK',
    monthlyMinor: 0,
    yearlyMinor: 0,
    terms: '',
    checkoutUrl: '',
  },
  coach: {
    enabled: false,
    dailyLimit: 15,
    globalDailyLimit: 200,
    model: 'google/gemini-2.5-flash-lite',
  },
};
export const WELLNESS_DEFAULT = {
  meals: [],
  recovery: [],
  goal: { daysPerWeek: 3, focus: 'consistency', encouragement: true },
  coachConsent: false,
};
export const optionalText = (v, max) =>
  v == null || v === '' ? '' : text(v, max);
export function validateFeatures(v) {
  const f = v.family,
    c = v.coach;
  if (!['basic', 'pro'].includes(f?.plan) || !/^[A-Z]{3}$/.test(f.currency))
    throw Error('Invalid family plan/currency');
  if (f.checkoutUrl) httpsUrl(f.checkoutUrl);
  if (
    !['google/gemini-2.5-flash-lite', 'openai/gpt-4.1-mini'].includes(c?.model)
  )
    throw Error('Invalid approved coach model');
  const clean = {
    revision: integer(v.revision, 0, 1e8),
    family: {
      enabled: f.enabled === true,
      seats: integer(f.seats, 2, 6),
      plan: f.plan,
      currency: f.currency,
      monthlyMinor: integer(f.monthlyMinor, 0, 10000000),
      yearlyMinor: integer(f.yearlyMinor, 0, 100000000),
      terms: optionalText(f.terms, 3000),
      checkoutUrl: f.checkoutUrl ? httpsUrl(f.checkoutUrl) : '',
    },
    coach: {
      enabled: c.enabled === true,
      dailyLimit: integer(c.dailyLimit, 1, 50),
      globalDailyLimit: integer(c.globalDailyLimit, 1, 2000),
      model: c.model,
    },
  };
  if (
    clean.family.enabled &&
    (!clean.family.terms ||
      !clean.family.monthlyMinor ||
      !clean.family.yearlyMinor)
  )
    throw Error('Invalid family terms/prices');
  return clean;
}
export function mealTotals(ingredients) {
  const result = { kcal: 0, protein: 0, carbohydrate: 0, fat: 0, fibre: 0 };
  for (const key of Object.keys(result)) {
    if (ingredients.some((i) => i.per100[key] == null)) {
      result[key] = null;
      continue;
    }
    result[key] =
      Math.round(
        ingredients.reduce(
          (sum, i) => sum + (i.per100[key] * i.grams) / 100,
          0
        ) * 10
      ) / 10;
  }
  return result;
}
const bounded = (n, min, max) => {
  if (typeof n !== 'number' || !Number.isFinite(n) || n < min || n > max)
    throw Error('Invalid wellness quantity');
  return n;
};
export function validateWellness(v, today) {
  const list = (x, n) => {
    if (!Array.isArray(x) || x.length > n)
      throw Error('Invalid wellness list size');
    return x;
  };
  const day = (x, future = false) => {
    date(x);
    if (
      x < '2000-01-01' ||
      x >
        (future
          ? new Date(Date.parse(today) + 366 * 864e5).toISOString().slice(0, 10)
          : today)
    )
      throw Error('Invalid wellness date');
    return x;
  };
  const id = (x) => {
    if (typeof x !== 'string' || !/^[\w-]{1,128}$/.test(x))
      throw Error('Invalid wellness ID');
    return x;
  };
  const unique = (xs) => {
    if (new Set(xs.map((x) => x.id)).size !== xs.length)
      throw Error('Invalid duplicate wellness ID');
    return xs;
  };
  const meals = unique(
    list(v.meals, 60).map((m) => ({
      id: id(m.id),
      date: day(m.date, true),
      name: text(m.name, 120),
      servings: bounded(m.servings, 1, 20),
      ...(m.recipeNote===undefined?{}:{recipeNote:optionalText(m.recipeNote,6000)}),
      ...(m.status === undefined
        ? {}
        : {
            status: ['planned', 'eaten'].includes(m.status)
              ? m.status
              : (() => {
                  throw Error('Invalid meal status');
                })(),
          }),
      ...(m.status === 'eaten'
        ? { consumedServings: bounded(m.consumedServings, 0.1, m.servings) }
        : {}),
      ingredients: unique(
        list(m.ingredients, 30).map((i) => {
          const per100 = Object.fromEntries(
            ['kcal', 'protein', 'carbohydrate', 'fat', 'fibre'].map((k) => [
              k,
              i.per100?.[k] == null
                ? null
                : bounded(i.per100[k], 0, k === 'kcal' ? 1000 : 100),
            ])
          );
          return {
            id: id(i.id),
            foodId: i.foodId == null ? null : integer(i.foodId, 1, 1000000),
            name: text(i.name, 180),
            grams: bounded(i.grams, 0.1, 10000),
            per100,
            source: i.foodId == null ? 'manual' : 'Livsmedelsverket',
          };
        })
      ),
    }))
  );
  for (const meal of meals)
    if (
      meal.status === 'eaten' &&
      (meal.date > today || meal.ingredients.length === 0)
    )
      throw Error(
        'Invalid consumed meal: use a non-future date and at least one ingredient'
      );
  const recovery = unique(
    list(v.recovery, 366).map((r) => ({
      id: id(r.id),
      date: day(r.date),
      kind: ['rest', 'sick', 'light'].includes(r.kind)
        ? r.kind
        : (() => {
            throw Error('Invalid recovery kind');
          })(),
      note: optionalText(r.note, 500),
    }))
  );
  const g = v.goal;
  if (!['consistency', 'strength', 'mobility', 'endurance'].includes(g?.focus))
    throw Error('Invalid goal');
  const result = {
    meals,
    recovery,
    goal: {
      daysPerWeek: integer(g.daysPerWeek, 1, 7),
      focus: g.focus,
      encouragement: g.encouragement === true,
    },
    coachConsent: v.coachConsent === true,
  };
  if (Buffer.byteLength(JSON.stringify(result)) > 350000)
    throw Error('Invalid wellness size');
  return result;
}
export const familyActive = (f, now) =>
  !!f &&
  f.status === 'active' &&
  Number.isFinite(f.paidUntil) &&
  f.paidUntil > now;
export function recoveryFocus(state, today) {
  const day = state.recovery.find((r) => r.date === today);
  return day?.kind === 'sick'
    ? 'Rest while sick; do not exercise for a streak.'
    : day
      ? 'Recovery is part of your plan.'
      : 'Choose a manageable next step; rest if there is pain or illness.';
}

export function goalCheckIn(state, workouts, today) {
  if (!state.goal.encouragement) return null;
  const recovery = state.recovery.find((r) => r.date === today);
  if (recovery)
    return {
      kind: 'recovery',
      done: 0,
      target: state.goal.daysPerWeek,
      text:
        recovery.kind === 'sick'
          ? 'Du har markerat sjukdag. Vila; du behöver inte träna för en streak.'
          : 'Återhämtningsdag. Följ återhämtningen i stället för att jaga poäng.',
      destination: '#recovery-days',
    };
  const start = new Date(Date.parse(today) - 6 * 864e5)
    .toISOString()
    .slice(0, 10);
  const done = new Set(
    workouts
      .filter((w) => w.completed && w.date >= start && w.date <= today)
      .map((w) => w.date)
  ).size;
  return {
    kind: done >= state.goal.daysPerWeek ? 'achieved' : 'next-step',
    done,
    target: state.goal.daysPerWeek,
    text:
      done >= state.goal.daysPerWeek
        ? 'Du har nått ditt veckomål. Ge återhämtningen utrymme och välj nästa steg när du är redo.'
        : 'Ett litet steg räcker. Välj ett pass när du mår bra, eller planera nästa träningsdag. Ingen träning genom smärta.',
    destination: done >= state.goal.daysPerWeek ? '#recovery-days' : '#timer',
  };
}
