import { useMealCopy, mealText, type MealTextKey } from '../i18n/meals';
import { useMemo, useEffect, useState } from 'react';
import { ExternalLink, ShoppingBasket } from 'lucide-react';
import { communityAction } from '../services/community';
import { useI18n } from '../i18n';
import type { Meal } from '../types/wellness';
export type PartnerRecipe = {
  id: string;
  name: string;
  servings: number;
  ingredients: Meal['ingredients'];
  imageUrl: string;
  imageAlt: string;
  instructions: string;
};
export type MealPartner = {
  id: string;
  name: string;
  enabled: boolean;
  startsAt: string;
  endsAt: string;
  imageUrl: string;
  imageAlt: string;
  offerText: string;
  terms: string;
  affiliateUrl: string;
  recipes: PartnerRecipe[];
};
const readMealPartners = () =>
  communityAction<{ partners: MealPartner[] }>('listMealPartners');
export function MealPartnerCatalog({
  enabled,
  onUse,
  disabled = false,
  load = readMealPartners,
  preview = false,
}: {
  enabled: boolean;
  onUse: (
    recipe: Pick<Meal, 'name' | 'servings' | 'ingredients' | 'recipeNote'>
  ) => void;
  disabled?: boolean;
  load?: () => Promise<{ partners: MealPartner[] }>;
  preview?: boolean;
}) {
  const { locale } = useI18n(),
    mt = (key: MealTextKey) => mealText(locale, key);
  const [partners, setPartners] = useState<MealPartner[]>([]),
    [error, setError] = useState(''),
    [attempt, setAttempt] = useState(0),
    [review, setReview] = useState<{ p: MealPartner; r: PartnerRecipe } | null>(
      null
    ),
    [confirmed, setConfirmed] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    load()
      .then((d) => {
        if (active) {
          setPartners(d.partners);
          setError('');
        }
      })
      .catch(() => {
        if (active)
          setError(
            mt('Partner recipes unavailable. Your own recipes still work.')
          );
      });
    return () => {
      active = false;
    };
  }, [enabled, attempt, locale, load]);
  if (!enabled || (!partners.length && !error)) return null;
  return (
    <section className="space-y-4">
      <h3 className="text-xl font-bold">{mt('Meal kits & partner recipes')}</h3>
      <p className="text-sm">
        {preview
          ? mt('Isolated example catalog – no real partnerships or agreements.')
          : mt(
              'Published partnerships. Partner recipes are editorial, not verified official recipes. The app does not send shopping lists or health data to partners.'
            )}
      </p>
      {error && (
        <p role="alert">
          {error}{' '}
          <button
            type="button"
            className="underline"
            onClick={() => setAttempt((n) => n + 1)}
          >
            {mt('Retry')}
          </button>
        </p>
      )}
      {partners.map((p) => (
        <article
          key={p.id}
          className="rounded-xl border border-[var(--border-subtle)] p-4 space-y-3"
        >
          {p.imageUrl && (
            <img
              src={p.imageUrl}
              referrerPolicy="no-referrer"
              alt={p.imageAlt}
              className="max-h-48 w-full object-contain rounded-lg"
            />
          )}
          <h4 className="font-bold">{p.name}</h4>
          <p className="text-sm whitespace-pre-wrap">{p.offerText}</p>
          <details className="text-xs">
            <summary>{mt('Terms')}</summary>
            <p className="whitespace-pre-wrap">{p.terms}</p>
          </details>
          {p.affiliateUrl && (
            <>
              <p className="text-xs font-semibold">
                {mt('Ad / affiliate link – Calathltx may receive commission.')}
              </p>
              <a
                href={p.affiliateUrl}
                target="_blank"
                rel="sponsored noopener noreferrer"
                className="experience-button secondary gap-2"
              >
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                {mt('View partner offer')}
              </a>
            </>
          )}
          <ul className="grid sm:grid-cols-2 gap-3">
            {p.recipes.map((r) => (
              <li
                key={r.id}
                className="min-w-0 rounded-lg bg-[var(--bg-canvas)] p-3 space-y-2"
              >
                {r.imageUrl && (
                  <img
                    src={r.imageUrl}
                    referrerPolicy="no-referrer"
                    alt={r.imageAlt}
                    className="h-28 w-full object-contain rounded-lg"
                  />
                )}
                <h5 className="font-semibold">{r.name}</h5>
                <p className="text-xs">
                  {r.servings} {mt('recipe servings')} · {r.ingredients.length}{' '}
                  {mt('ingredients')}
                </p>
                <button
                  type="button"
                  className="underline text-sm"
                  disabled={disabled}
                  onClick={() => {
                    setReview({ p, r });
                    setConfirmed(false);
                  }}
                >
                  {mt('Review recipe')}
                </button>
              </li>
            ))}
          </ul>
        </article>
      ))}
      {review && (
        <div className="rounded-xl border border-[var(--accent-primary)] p-4 space-y-3">
          <h4 className="font-bold">
            {review.r.name} · {review.p.name}
          </h4>
          <p className="text-sm whitespace-pre-wrap">{review.r.instructions}</p>
          <ul className="text-sm space-y-1">
            {review.r.ingredients.map((i) => (
              <li key={i.id}>
                {i.name}: {i.grams} g
              </li>
            ))}
          </ul>
          <p className="text-xs">
            {mt(
              'Check raw/cooked state, quantities and allergens. Nutrients are partner/manual estimates. Edit your copy after import.'
            )}
          </p>
          <label className="flex gap-2 text-sm">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
            />
            {mt('I reviewed the recipe.')}
          </label>
          <button
            type="button"
            className="experience-button gap-2"
            disabled={disabled || !confirmed}
            onClick={() => {
              if (!confirmed) return;
              onUse({
                name: review.r.name,
                servings: review.r.servings,
                ingredients: review.r.ingredients.map((i) => ({
                  ...i,
                  id: crypto.randomUUID(),
                  foodId: null,
                  source: 'manual',
                })),
                recipeNote:
                  mealText(
                    locale,
                    'Partner recipe: {partner}. Manual nutrients; check amounts, raw/cooked state and allergens.',
                    { partner: review.p.name }
                  ) +
                  ' ' +
                  review.r.instructions,
              });
              setReview(null);
            }}
          >
            <ShoppingBasket className="h-4 w-4" aria-hidden="true" />
            {mt('Add to meal plan')}
          </button>
          <button
            type="button"
            className="underline ml-3"
            onClick={() => setReview(null)}
          >
            {mt('Cancel')}
          </button>
        </div>
      )}
    </section>
  );
}

const previewPartners = async (mt: ReturnType<typeof useMealCopy>) => ({
  partners: [
    {
      id: 'preview-only',
      name: mt('Example partner \u2013 no agreement'),
      enabled: true,
      startsAt: '2000-01-01',
      endsAt: '2099-12-31',
      imageUrl: '',
      imageAlt: '',
      offerText: mt('Layout preview only. No purchasable offer.'),
      terms: mt('Test data. No order or transfer.'),
      affiliateUrl: '',
      recipes: [
        {
          id: 'example-recipe',
          name: mt('Example recipe \u2013 manual quantities'),
          servings: 2,
          imageUrl: '',
          imageAlt: '',
          instructions: mt('Test data only, not a reviewed recipe.'),
          ingredients: [
            {
              id: 'example-ingredient',
              foodId: null,
              name: mt('Example ingredient'),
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
          ],
        },
      ],
    },
  ],
});
export function DemoPartnerRecipes() {
  const mt = useMealCopy();
  const { locale } = useI18n();
  const load = useMemo(() => () => previewPartners(mt), [locale]);
  const [notice, setNotice] = useState('');
  return (
    <section className="experience-card">
      <MealPartnerCatalog
        enabled
        preview
        load={load}
        onUse={(r) =>
          setNotice(
            mt('Demo copy reviewed: {name}. Nothing saved.', { name: r.name })
          )
        }
      />
      <p role="status">{notice}</p>
    </section>
  );
}
