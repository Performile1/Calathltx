import { parseRecipeIngredients } from './recipeIngredients.js';
const BASE =
  'https://dataportal.livsmedelsverket.se/livsmedel/api/v1/livsmedel';
// In-flight cache prevents simultaneous typeahead requests from repeatedly
// downloading the entire source list. Failures are not cached.
export function createFoodSource(fetcher = fetch) {
  const cache = new Map(),
    inflight = new Map();
  async function json(url) {
    const cached = cache.get(url);
    if (cached && cached.until > Date.now()) return cached.value;
    if (inflight.has(url)) return inflight.get(url);
    const pending = (async () => {
      try {
        const r = await fetcher(url, {
          signal: AbortSignal.timeout(8000),
          headers: { Accept: 'application/json' },
        });
        if (!r.ok) throw Error('Food source unavailable');
        const value = await r.json();
        if (cache.size >= 500) cache.delete(cache.keys().next().value);
        cache.set(url, { until: Date.now() + 3600e3, value });
        return value;
      } catch {
        throw Error(
          'Livsmedelsverket kunde inte nås. Försök igen eller lägg till ett eget livsmedel. / Food source unavailable; retry or enter a manual food.'
        );
      } finally {
        inflight.delete(url);
      }
    })();
    inflight.set(url, pending);
    return pending;
  }
  let index = null,
    indexUntil = 0,
    indexPending = null;
  async function foodIndex() {
    if (index && indexUntil > Date.now()) return index;
    if (indexPending) return indexPending;
    indexPending = (async () => {
      try {
        const rows = [];
        let offset = 0;
        for (let page = 0; page < 6; page++) {
          const data = await json(
            `${BASE}?limit=1000&offset=${offset}&sprak=1`
          );
          if (!Array.isArray(data.livsmedel))
            throw Error('Food source format unavailable');
          rows.push(...data.livsmedel);
          offset += data.livsmedel.length;
          if (!data.livsmedel.length || offset >= data._meta?.totalRecords) {
            index = rows.filter(
              (r) =>
                r && Number.isInteger(r.nummer) && typeof r.namn === 'string'
            );
            indexUntil = Date.now() + 3600e3;
            return index;
          }
        }
        throw Error('Food index incomplete; try again later.');
      } finally {
        indexPending = null;
      }
    })();
    return indexPending;
  }
  async function searchFoods(query) {
    if (typeof query !== 'string') throw Error('Invalid search');
    const q = normalizeFoodSearch(query);
    if (q.length < 2 || q.length > 80)
      throw Error('Invalid search: use 2–80 characters');
    const terms = q.split(' '),
      rows = await foodIndex();
    return rows
      .map((r) => ({ ...r, search: normalizeFoodSearch(r.namn) }))
      .filter((r) => terms.every((t) => r.search.includes(t)))
      .sort(
        (a, b) =>
          Number(b.search === q) - Number(a.search === q) ||
          Number(b.search.startsWith(q)) - Number(a.search.startsWith(q)) ||
          a.namn.localeCompare(b.namn, 'sv')
      )
      .slice(0, 20)
      .map((r) => ({
        id: r.nummer,
        name: r.namn,
        version: r.version || '',
        recipeAvailable:
          Array.isArray(r.links) &&
          r.links.some((link) => link.rel === 'ingredienser'),
      }));
  }
  async function foodDetails(id) {
    if (!Number.isInteger(id) || id < 1 || id > 1000000)
      throw Error('Invalid food ID');
    const [food, rows] = await Promise.all([
      json(`${BASE}/${id}?sprak=1`),
      json(`${BASE}/${id}/naringsvarden?sprak=1`),
    ]);
    if (typeof food.namn !== 'string')
      throw Error('Food source format unavailable');
    return {
      foodId: id,
      name: food.namn,
      recipeAvailable:
        Array.isArray(food.links) &&
        food.links.some((link) => link.rel === 'ingredienser'),
      per100: normalizeNutrients(rows),
      source: 'Livsmedelsverket',
      version: food.version || '',
      sourceUrl:
        'https://www.livsmedelsverket.se/om-oss/psidata/livsmedelsdatabasen/',
    };
  }
  async function foodRecipe(id) {
    if (!Number.isInteger(id) || id < 1 || id > 1000000)
      throw Error('Invalid food ID');
    const food = await json(`${BASE}/${id}?sprak=1`);
    if (typeof food.namn !== 'string') throw Error('Recipe name unavailable');
    if (
      !Array.isArray(food.links) ||
      !food.links.some((link) => link.rel === 'ingredienser')
    )
      return {
        available: false,
        name: food.namn,
        ingredients: [],
        reason: 'no-ingredient-data',
      };
    const parsed = parseRecipeIngredients(
      await json(`${BASE}/${id}/ingredienser?sprak=1`)
    );
    if (!parsed.available) return { ...parsed, name: food.namn };
    const ingredients = [];
    // Bound concurrency to avoid issuing 60 simultaneous external requests.
    for (let i = 0; i < parsed.ingredients.length; i += 5) {
      const batch = await Promise.all(
        parsed.ingredients.slice(i, i + 5).map(async (row) => {
          const detail = await foodDetails(row.foodId);
          return { ...detail, grams: row.grams };
        })
      );
      ingredients.push(...batch);
    }
    return {
      ...parsed,
      ingredients,
      name: food.namn,
      sourceId: id,
      sourceUrl:
        'https://www.livsmedelsverket.se/om-oss/psidata/livsmedelsdatabasen/',
      version: food.version || '',
    };
  }
  return { searchFoods, foodDetails, foodRecipe };
}
export const normalizeFoodSearch = (value) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('sv')
    .trim()
    .replace(/\s+/g, ' ');
const source = createFoodSource();
export const searchFoods = source.searchFoods;
export const foodDetails = source.foodDetails;
export const foodRecipe = source.foodRecipe;

export function normalizeNutrients(rows) {
  if (!Array.isArray(rows))
    throw Error('Food source returned an unsupported nutrient format.');
  const value = (code, unit) => {
    const row = rows.find(
      (r) =>
        r.euroFIRkod === code &&
        String(r.enhet).toLowerCase() === unit &&
        r.viktGram === 100
    );
    return typeof row?.varde === 'number' &&
      Number.isFinite(row.varde) &&
      row.varde >= 0
      ? row.varde
      : null;
  };
  return {
    kcal: value('ENERC', 'kcal'),
    protein: value('PROT', 'g'),
    carbohydrate: value('CHO', 'g'),
    fat: value('FAT', 'g'),
    fibre: value('FIBT', 'g'),
  };
}
