import { text, integer, date, httpsUrl } from './domain.js';
import { validateWellness, WELLNESS_DEFAULT } from './wellnessDomain.js';
export const DEFAULT_MEAL_PARTNERS = { revision: 0, partners: [] };
const optional = (x, n) => (x == null || x === '' ? '' : text(x, n));
export function validateMealPartners(input, today) {
  if (!Array.isArray(input.partners) || input.partners.length > 12)
    throw Error('Invalid partner list (max12)');
  const partners = input.partners.map((p) => {
    const id = text(p.id, 80);
    if (!/^[\w-]+$/.test(id)) throw Error('Invalid partner ID');
    date(p.startsAt);
    date(p.endsAt);
    if (p.endsAt < p.startsAt) throw Error('Invalid partner dates');
    if (!Array.isArray(p.recipes) || p.recipes.length > 10)
      throw Error('Invalid partner recipe count (max10)');
    const recipes = p.recipes.map((r) => {
      const meal = validateWellness(
        {
          ...structuredClone(WELLNESS_DEFAULT),
          meals: [
            {
              id: r.id,
              date: today,
              name: r.name,
              servings: r.servings,
              ingredients: r.ingredients,
            },
          ],
        },
        today
      ).meals[0];
      // CMS author values must not masquerade as official nutrient snapshots.
      // Partner copies stay explicitly manual, even if an ID was supplied.
      return {
        id: meal.id,
        name: meal.name,
        servings: meal.servings,
        ingredients: meal.ingredients.map((i) => ({
          ...i,
          foodId: null,
          source: 'manual',
        })),
        imageUrl: r.imageUrl ? httpsUrl(r.imageUrl) : '',
        imageAlt: optional(r.imageAlt, 300),
        instructions: optional(r.instructions, 5000),
      };
    });
    if (new Set(recipes.map((r) => r.id)).size !== recipes.length)
      throw Error('Duplicate recipe IDs');
    const clean = {
      id,
      name: text(p.name, 120),
      enabled: p.enabled === true,
      startsAt: p.startsAt,
      endsAt: p.endsAt,
      imageUrl: p.imageUrl ? httpsUrl(p.imageUrl) : '',
      imageAlt: optional(p.imageAlt, 300),
      offerText: optional(p.offerText, 1000),
      terms: optional(p.terms, 3000),
      affiliateUrl: p.affiliateUrl ? httpsUrl(p.affiliateUrl) : '',
      recipes,
    };
    if (clean.enabled && recipes.some((r) => !r.ingredients.length))
      throw Error('Invalid published recipe: add ingredients');
    if (clean.imageUrl && !clean.imageAlt)
      throw Error('Invalid partner image: add alt text');
    if (recipes.some((r) => r.imageUrl && !r.imageAlt))
      throw Error('Invalid recipe image: add alt text');
    if (clean.enabled && !clean.terms)
      throw Error('Invalid partner: publish terms first');
    return clean;
  });
  if (new Set(partners.map((p) => p.id)).size !== partners.length)
    throw Error('Duplicate partner IDs');
  const result = { revision: integer(input.revision, 0, 1e8), partners };
  if (Buffer.byteLength(JSON.stringify(result)) > 650000)
    throw Error('Invalid partner catalog size');
  return result;
}
export async function mealPartnerAction({
  action,
  payload,
  uid,
  admin,
  db,
  now,
  fail,
}) {
  if (
    !['listMealPartners', 'getMealPartners', 'saveMealPartners'].includes(
      action
    )
  )
    return undefined;
  const today = new Date(now).toISOString().slice(0, 10),
    ref = db.doc('settings/mealPartners');
  if (action === 'listMealPartners') {
    const data = (await ref.get()).data() || DEFAULT_MEAL_PARTNERS;
    return {
      partners: data.partners.filter(
        (p) => p.enabled && p.startsAt <= today && p.endsAt >= today
      ),
    };
  }
  if (!admin) fail('Administrator required.');
  if (action === 'getMealPartners')
    return (await ref.get()).data() || DEFAULT_MEAL_PARTNERS;
  const clean = validateMealPartners(payload, today);
  await db.runTransaction(async (tx) => {
    const old = await tx.get(ref);
    if ((old.data()?.revision || 0) !== clean.revision)
      fail('Partner catalog changed. Reload before saving; keep your draft.');
    tx.set(ref, { ...clean, revision: clean.revision + 1 });
    tx.create(db.collection('memberAudit').doc(), {
      actor: uid,
      target: uid,
      action: 'meal-partners-updated',
      at: now,
    });
  });
  return { ...clean, revision: clean.revision + 1 };
}
