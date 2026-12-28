import { shopAccessFeedback } from '../utils/shopFeedback';
import { ShopDraftImport } from './ShopDraftImport';
import { useEffect, useState } from 'react';
import { watchProducts, saveProduct } from '../services/shop';
import type { SavedProduct } from '../utils/shop';
import { ProductEditor } from './ProductEditor';
import { useI18n } from '../i18n';
export function AdminShop({
  onDirtyChange,
}: {
  onDirtyChange: (dirty: boolean) => void;
}) {
  const { locale } = useI18n();
  const sv = locale === 'sv';
  const [products, setProducts] = useState<SavedProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<SavedProduct | undefined>();
  const [key, setKey] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    setLoading(true);
    setError('');
    return watchProducts(
      true,
      (next) => {
        setProducts(next);
        setLoading(false);
        setError('');
      },
      (error) => {
        setLoading(false);
        setError(shopAccessFeedback(error, sv, true));
      }
    );
  }, [sv, attempt]);
  useEffect(() => {
    onDirtyChange(dirty || importing);
    return () => onDirtyChange(false);
  }, [dirty, importing, onDirtyChange]);
  function choose(product?: SavedProduct) {
    if (saving || importing) return;
    if (
      dirty &&
      !window.confirm(
        sv
          ? 'Lämna osparade produktändringar?'
          : 'Leave unsaved product changes?'
      )
    )
      return;
    setSelected(product);
    setKey((n) => n + 1);
  }
  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">
          {sv ? 'Webbshop – produkter' : 'Shop — products'}
        </h2>
        <a
          className="experience-button secondary"
          href="/?page=shop"
          target="_blank"
          rel="noopener noreferrer"
        >
          {sv ? 'Öppna webbshop' : 'Open shop'}
        </a>
        <button
          className="experience-button"
          type="button"
          disabled={saving || importing}
          onClick={() => choose()}
        >
          {sv ? 'Ny produkt' : 'New product'}
        </button>
      </div>
      <p>
        {sv
          ? 'Endast det verifierade Google-ägarkontot kan administrera produkter. Publicera nya shopProducts-regler innan du sparar. Bilduppladdning använder befintliga Storage-regler.'
          : 'Only the verified Google owner can manage products. Deploy the new shopProducts rules before saving. Image uploads use existing Storage rules.'}
      </p>
      <ShopDraftImport
        swedish={sv}
        locked={dirty || saving || loading}
        onBusy={setImporting}
      />
      {loading && (
        <p role="status">{sv ? 'Läser produkter…' : 'Loading products…'}</p>
      )}
      {error && (
        <aside role="alert" className="experience-card space-y-2">
          <p>{error}</p>
          <p className="text-sm">
            {sv
              ? 'Granska och publicera hela senaste firestore.rules, inte Storage-regler. Kontrollera shopProducts-blocket i (default).'
              : 'Review and publish the complete latest firestore.rules, not Storage rules. Confirm its shopProducts block in (default).'}
          </p>
          <a
            className="underline"
            href="https://github.com/Performile1/Calathltx/blob/main/firestore.rules"
            target="_blank"
            rel="noopener noreferrer"
          >
            firestore.rules
          </a>
        </aside>
      )}
      <button
        type="button"
        className="experience-button secondary"
        disabled={saving || importing || loading}
        onClick={() => setAttempt((n) => n + 1)}
      >
        {sv ? 'Uppdatera produktlistan' : 'Refresh product list'}
      </button>
      <label className="block">
        {sv ? 'Sök i alla produkter' : 'Search all products'}
        <input
          className="experience-input"
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </label>
      <div className="grid gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
        <div className="space-y-2">
          {products
            .filter((p) =>
              `${p.title} ${p.sku}`.toLowerCase().includes(search.toLowerCase())
            )
            .map((p) => (
              <button
                key={p.id}
                disabled={saving || importing}
                type="button"
                className="block rounded-xl border border-[var(--border-subtle)] p-3 w-full text-left break-words"
                onClick={() => choose(p)}
              >
                <strong>{p.title}</strong>
                <span className="block text-xs">
                  {p.sku} · {p.status} ·{' '}
                  {p.fulfillment === 'pod'
                    ? 'POD'
                    : `${p.stock} ${sv ? 'i lager' : 'in stock'}`}
                </span>
              </button>
            ))}
          {!products.length && !loading && (
            <p>
              {sv
                ? 'Inga produkter ännu. Skapa din första produkt.'
                : 'No products yet. Create your first product.'}
            </p>
          )}
        </div>
        <fieldset disabled={importing} className="min-w-0">
          <ProductEditor
            key={key}
            saved={selected}
            swedish={sv}
            onDirtyChange={setDirty}
            onSave={async (draft) => {
              setSaving(true);
              try {
                const saved = await saveProduct(
                  selected?.id,
                  draft,
                  selected?.revision ?? 0
                );
                setSelected(saved);
                return saved;
              } finally {
                setSaving(false);
              }
            }}
          />
        </fieldset>
      </div>
    </section>
  );
}
