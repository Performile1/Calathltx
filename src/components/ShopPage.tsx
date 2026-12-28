import { PageMetadata } from './PageMetadata';
import { articleTags } from '../utils/articleSeo';
import { useEffect, useMemo, useState } from 'react';
import { watchProducts } from '../services/shop';
import type { SavedProduct } from '../utils/shop';
import { loadLocale, saveLocale, loadTheme } from '../services/localStore';
import { ProductCard } from './ProductCard';
export function ShopCatalog({
  products,
  loading = false,
  error = '',
  swedish = false,
}: {
  products: SavedProduct[];
  loading?: boolean;
  error?: string;
  swedish?: boolean;
}) {
  const [search, setSearch] = useState('');
  const [kind, setKind] = useState('all');
  const sv = swedish;
  const visible = products.filter(
    (p) =>
      p.status === 'published' &&
      (kind === 'all' || p.fulfillment === kind) &&
      `${p.title} ${p.description} ${p.category} ${p.tags}`
        .toLowerCase()
        .includes(search.trim().toLowerCase())
  );
  return (
    <section
      className="space-y-5"
      aria-label={sv ? 'Produktkatalog' : 'Product catalog'}
    >
      <div className="flex flex-wrap gap-3">
        <label className="flex-1 min-w-0">
          {sv ? 'Sök produkter' : 'Search products'}
          <input
            type="search"
            className="experience-input"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <label>
          {sv ? 'Leveransmodell' : 'Fulfillment'}
          <select
            className="experience-input"
            value={kind}
            onChange={(e) => setKind(e.target.value)}
          >
            <option value="all">{sv ? 'Alla' : 'All'}</option>
            <option value="stock">
              {sv ? 'Lagerprodukter' : 'Stock products'}
            </option>
            <option value="pod">Print on demand</option>
          </select>
        </label>
      </div>
      {loading && (
        <p role="status">{sv ? 'Läser produkter…' : 'Loading products…'}</p>
      )}
      {error && <p role="alert">{error}</p>}
      {!loading && !error && !visible.length && (
        <p className="experience-card">
          {sv
            ? 'Inga produkter att visa just nu.'
            : 'No products to show right now.'}
        </p>
      )}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((product) => (
          <div key={product.id} className="space-y-2">
            <ProductCard product={product} swedish={sv} />
            <a
              className="underline text-sm"
              href={`/?page=shop&product=${encodeURIComponent(product.id)}`}
            >
              {sv ? 'Produktlänk' : 'Product link'}
            </a>
          </div>
        ))}
      </div>
    </section>
  );
}
export default function ShopPage() {
  const [locale, setLocale] = useState(loadLocale);
  const [products, setProducts] = useState<SavedProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const sv = locale === 'sv';
  useEffect(() => {
    document.documentElement.classList.toggle('dark', loadTheme() === 'night');
  }, []);
  useEffect(() => {
    const before = document.title;
    document.title = sv ? 'Webbshop | calathltx' : 'Shop | calathltx';
    return () => {
      document.title = before;
    };
  }, [sv]);
  useEffect(
    () =>
      watchProducts(
        false,
        (next) => {
          setProducts(next);
          setLoading(false);
          setError('');
        },
        () => {
          setProducts([]);
          setLoading(false);
          setError(
            sv
              ? 'Butiken kunde inte laddas. Försök igen senare.'
              : 'The shop could not load. Please try again later.'
          );
        }
      ),
    [sv]
  );
  const productId = new URLSearchParams(window.location.search).get('product');
  const selected = products.find(
    (p) => p.id === productId && p.status === 'published'
  );
  const metadata = useMemo(
    () =>
      selected
        ? {
            title: selected.seoTitle || `${selected.title} | calathltx`,
            description:
              selected.seoDescription || selected.description.slice(0, 300),
            tags: articleTags(selected.tags),
            image: selected.images[0]
              ? new URL(selected.images[0].url, window.location.origin).href
              : '',
            alt: selected.images[0]?.alt || selected.title,
            canonical: `${window.location.origin}/?page=shop&product=${encodeURIComponent(selected.id)}`,
          }
        : null,
    [selected]
  );
  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <header className="border-b border-[var(--border-subtle)]">
        <div className="mx-auto max-w-6xl px-4 py-5 flex flex-wrap items-center justify-between gap-3">
          <a href="/" className="font-bold text-xl">
            calathltx
          </a>
          <nav className="flex items-center gap-4">
            <a href="/">{sv ? 'Till träningen' : 'Back to training'}</a>
            <select
              aria-label={sv ? 'Språk' : 'Language'}
              className="experience-input"
              value={locale}
              onChange={(e) => {
                const next = e.target.value as typeof locale;
                setLocale(next);
                saveLocale(next);
              }}
            >
              {['en', 'sv', 'fr', 'de'].map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </nav>
        </div>
      </header>
      <PageMetadata data={metadata} />
      <main className="mx-auto max-w-6xl px-4 py-10 space-y-6">
        {productId && !loading && (
          <div className="space-y-3">
            <a href="/?page=shop" className="underline">
              {sv ? 'Alla produkter' : 'All products'}
            </a>
            {selected ? (
              <div className="max-w-xl">
                <ProductCard product={selected} swedish={sv} />
              </div>
            ) : (
              <p role="status">
                {sv
                  ? 'Produkten är inte tillgänglig.'
                  : 'Product is not available.'}
              </p>
            )}
          </div>
        )}
        <h1 className="text-4xl font-bold">{sv ? 'Webbshop' : 'Shop'}</h1>
        <p>
          {sv
            ? 'Upptäck våra produkter och print-on-demand-sortiment. Köpet slutförs hos den externa kassa som anges för produkten.'
            : 'Explore our products and print-on-demand range. Purchases are completed at the external checkout specified for each product.'}
        </p>
        <ShopCatalog
          products={products}
          loading={loading}
          error={error}
          swedish={sv}
        />
      </main>
    </div>
  );
}
