import { useEffect, useState } from 'react';
import { Plus, Trash2, ShoppingBasket } from 'lucide-react';
import { communityAction } from '../services/community';
import { CmsImageUpload } from './CmsImageUpload';
import { MealsEditor } from './MealPlanner';
import { WELLNESS_DEFAULT } from '../../functions/wellnessDomain';
import type { MealPartner } from './MealPartnerCatalog';
import type { Wellness } from '../types/wellness';
export type Catalog = { revision: number; partners: MealPartner[] };
const day = () => new Date().toLocaleDateString('sv-SE');
const loadCatalog = () => communityAction<Catalog>('getMealPartners');
const saveCatalog = (catalog: Catalog) =>
  communityAction<Catalog>('saveMealPartners', catalog);
export function AdminMealPartners({
  onDirtyChange,
  load = loadCatalog,
  save = saveCatalog,
}: {
  onDirtyChange: (v: boolean) => void;
  load?: () => Promise<Catalog>;
  save?: (catalog: Catalog) => Promise<Catalog>;
}) {
  const [draft, setDraft] = useState<Catalog | null>(null),
    [base, setBase] = useState(''),
    [selected, setSelected] = useState(''),
    [busy, setBusy] = useState(false),
    [uploading, setUploading] = useState(false),
    [status, setStatus] = useState(''),
    [attempt, setAttempt] = useState(0);
  const dirty = !!draft && JSON.stringify(draft) !== base;
  useEffect(() => {
    let active = true;
    load()
      .then((d) => {
        if (active) {
          setDraft(d);
          setBase(JSON.stringify(d));
          setStatus('');
        }
      })
      .catch(() => {
        if (active)
          setStatus(
            'Kunde inte läsa katalogen. Publicera senaste community. / Partner catalog unavailable; latest backend required.'
          );
      });
    return () => {
      active = false;
    };
  }, [attempt, load]);
  useEffect(() => {
    onDirtyChange(dirty || uploading);
  }, [dirty, uploading, onDirtyChange]);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty || busy || uploading) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty, busy, uploading]);
  const p = draft?.partners.find((v) => v.id === selected);
  function patch(value: Partial<MealPartner>) {
    if (draft && p)
      setDraft({
        ...draft,
        partners: draft.partners.map((v) =>
          v.id === p.id ? { ...v, ...value } : v
        ),
      });
  }
  if (!draft)
    return (
      <section className="experience-card mt-6">
        <h2>Måltidskassar och partnerrecept</h2>
        <p role="status">{status || 'Laddar…'}</p>
        <button
          type="button"
          className="underline"
          onClick={() => setAttempt((n) => n + 1)}
        >
          Försök igen / Retry
        </button>
      </section>
    );
  const recipeState: Wellness = {
    ...structuredClone(WELLNESS_DEFAULT),
    meals: (p?.recipes || []).map((r) => ({
      id: r.id,
      date: day(),
      name: r.name,
      servings: r.servings,
      ingredients: r.ingredients,
    })),
  };
  return (
    <section className="experience-card mt-6 space-y-5">
      <header className="flex items-center gap-3">
        <ShoppingBasket
          className="h-6 w-6 text-[var(--accent-primary)]"
          aria-hidden="true"
        />
        <h2 className="text-2xl font-bold">
          Måltidskassar och partnerrecept / Meal partners
        </h2>
      </header>
      <p>
        Redaktionell katalog. Publicera bara avtalade erbjudanden och
        recept/bilder ni har rätt att använda. Länkar märks som
        annons/affiliate. Detta skickar inga beställningar, inköpslistor eller
        hälsouppgifter till leverantören.
      </p>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          className="experience-button gap-2"
          disabled={busy || uploading || draft.partners.length >= 12}
          onClick={() => {
            const partner = {
              id: crypto.randomUUID(),
              name: 'Ny partner',
              enabled: false,
              startsAt: day(),
              endsAt: day(),
              imageUrl: '',
              imageAlt: '',
              offerText: '',
              terms: '',
              affiliateUrl: '',
              recipes: [],
            };
            setDraft({ ...draft, partners: [...draft.partners, partner] });
            setSelected(partner.id);
          }}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Lägg till partner
        </button>
        <label>
          Välj partner
          <select
            className="experience-input"
            value={selected}
            disabled={busy || uploading}
            onChange={(e) => setSelected(e.target.value)}
          >
            <option value="">Välj…</option>
            {draft.partners.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
                {v.enabled ? ' · publicerad' : ' · utkast'}
              </option>
            ))}
          </select>
        </label>
      </div>
      {p && (
        <fieldset
          disabled={busy || uploading}
          className="space-y-4 border border-[var(--border-subtle)] rounded-xl p-4"
        >
          <legend className="font-bold">{p.name}</legend>
          <label className="flex gap-2">
            <input
              type="checkbox"
              checked={p.enabled}
              onChange={(e) => patch({ enabled: e.target.checked })}
            />
            Publicera under giltighetsperioden
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            {(
              [
                'name',
                'imageUrl',
                'imageAlt',
                'affiliateUrl',
                'startsAt',
                'endsAt',
              ] as const
            ).map((key) => (
              <label key={key}>
                {
                  {
                    name: 'Partnernamn',
                    imageUrl: 'Bild-URL (HTTPS)',
                    imageAlt: 'Alternativ bildtext',
                    affiliateUrl: 'Affiliatelänk (HTTPS)',
                    startsAt: 'Startdatum',
                    endsAt: 'Slutdatum',
                  }[key]
                }
                <input
                  className="experience-input"
                  type={
                    key.endsWith('At')
                      ? 'date'
                      : key === 'imageUrl' || key === 'affiliateUrl'
                        ? 'url'
                        : 'text'
                  }
                  value={p[key]}
                  onChange={(e) => patch({ [key]: e.target.value })}
                />
              </label>
            ))}
          </div>
          <CmsImageUpload
            label="Ladda upp partnerbild"
            onBusy={setUploading}
            onUploaded={(url) => patch({ imageUrl: url })}
          />
          {p.imageUrl && (
            <img
              src={p.imageUrl}
              alt={p.imageAlt}
              className="max-h-40 w-full object-contain"
            />
          )}
          {(['offerText', 'terms'] as const).map((key) => (
            <label className="block" key={key}>
              {key === 'terms'
                ? 'Villkor, frakt och begränsningar'
                : 'Erbjudandetext'}
              <textarea
                className="experience-input"
                value={p[key]}
                maxLength={key === 'terms' ? 3000 : 1000}
                onChange={(e) => patch({ [key]: e.target.value })}
              />
            </label>
          ))}
          <div className="rounded-lg border p-3 space-y-3">
            <h3 className="font-bold">Partnerns recept – mängder i gram</h3>
            <p className="text-sm">
              Ange näringsvärden från tillåten källa eller lämna okända värden
              tomma. Värdena märks som manuella/partnerns, inte som verifierade
              av Livsmedelsverket. Receptdatumet i redigeraren används inte i
              katalogen. Max10 recept.
            </p>
            <MealsEditor
              key={p.id}
              state={recipeState}
              onBusy={setUploading}
              lookupEnabled={false}
              catalogMode
              onChange={(state) => {
                if (state.meals.length > 10) {
                  setStatus('Max10 recept per partner.');
                  return;
                }
                patch({
                  recipes: state.meals.map((m) => {
                    const old = p.recipes.find((r) => r.id === m.id);
                    return {
                      id: m.id,
                      name: m.name,
                      servings: m.servings,
                      ingredients: m.ingredients,
                      imageUrl: old?.imageUrl || '',
                      imageAlt: old?.imageAlt || '',
                      instructions: old?.instructions || '',
                    };
                  }),
                });
              }}
            />
            {p.recipes.map((r) => (
              <details key={r.id} className="border-t pt-2">
                <summary>{r.name} – receptbild och instruktioner</summary>
                <div className="space-y-3 py-3">
                  <CmsImageUpload
                    label="Ladda upp receptbild"
                    onBusy={setUploading}
                    onUploaded={(url) =>
                      patch({
                        recipes: p.recipes.map((v) =>
                          v.id === r.id ? { ...v, imageUrl: url } : v
                        ),
                      })
                    }
                  />
                  {(['imageUrl', 'imageAlt', 'instructions'] as const).map(
                    (key) => (
                      <label className="block" key={key}>
                        {key}
                        <textarea
                          className="experience-input"
                          value={r[key]}
                          maxLength={key === 'instructions' ? 5000 : 2000}
                          onChange={(e) =>
                            patch({
                              recipes: p.recipes.map((v) =>
                                v.id === r.id
                                  ? { ...v, [key]: e.target.value }
                                  : v
                              ),
                            })
                          }
                        />
                      </label>
                    )
                  )}
                </div>
              </details>
            ))}
          </div>
          <button
            type="button"
            className="experience-button secondary gap-2"
            onClick={() => {
              if (
                confirm(
                  'Ta bort partnern ur katalogutkastet? Medlemmars egna receptkopior påverkas inte.'
                )
              ) {
                setDraft({
                  ...draft,
                  partners: draft.partners.filter((v) => v.id !== p.id),
                });
                setSelected('');
              }
            }}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Ta bort partner
          </button>
        </fieldset>
      )}
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          className="experience-button"
          disabled={busy || uploading || !dirty}
          onClick={async () => {
            setBusy(true);
            setStatus('');
            try {
              const result = await save(draft);
              setDraft(result);
              setBase(JSON.stringify(result));
              setStatus('Katalog sparad på servern. Ingen beställning utförd.');
            } catch (e) {
              setStatus(
                e instanceof Error
                  ? e.message
                  : 'Sparning misslyckades; utkast behålls.'
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          Spara partnerkatalog
        </button>
        <button
          type="button"
          className="experience-button secondary"
          disabled={busy || uploading}
          onClick={() => {
            if (
              !dirty ||
              confirm('Lämna osparat katalogutkast och hämta serverversionen?')
            )
              setAttempt((n) => n + 1);
          }}
        >
          Läs serverversion
        </button>
      </div>
      <p role="status">{status}</p>
    </section>
  );
}
