const BASE =
  'https://dataportal.livsmedelsverket.se/livsmedel/api/v1/livsmedel';
const cache = new Map();
async function json(url) {
  const cached = cache.get(url);
  if (cached && cached.until > Date.now()) return cached.value;
  const r = await fetch(url, { signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw Error('Food source unavailable; retry later.');
  const value = await r.json();
  if (cache.size > 500) cache.clear();
  cache.set(url, { until: Date.now() + 3600e3, value });
  return value;
}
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
export async function searchFoods(query) {
  const q = query.trim().toLocaleLowerCase('sv');
  if (q.length < 2 || q.length > 80)
    throw Error('Invalid search: use 2–80 characters');
  const rows = [];
  let offset = 0;
  for (let page = 0; page < 6; page++) {
    const data = await json(`${BASE}?limit=1000&offset=${offset}&sprak=1`);
    if (!Array.isArray(data.livsmedel))
      throw Error('Food source format unavailable');
    rows.push(...data.livsmedel);
    offset += data.livsmedel.length;
    if (!data.livsmedel.length || offset >= data._meta?.totalRecords) break;
  }
  return rows
    .filter((r) => r.namn.toLocaleLowerCase('sv').includes(q))
    .slice(0, 30)
    .map((r) => ({ id: r.nummer, name: r.namn, version: r.version }));
}
export async function foodDetails(id) {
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
    per100: normalizeNutrients(rows),
    source: 'Livsmedelsverket',
    version: food.version || '',
    sourceUrl:
      'https://www.livsmedelsverket.se/om-oss/psidata/livsmedelsdatabasen/',
  };
}
