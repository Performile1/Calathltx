import { CmsImageGallery } from './CmsImageGallery';
import { useEffect, useRef, useState } from 'react';
import {
  validateProduct,
  type Product,
  type SavedProduct,
  EMPTY_PRODUCT,
} from '../utils/shop';
import { CmsImageUpload } from './CmsImageUpload';
import { ProductCard } from './ProductCard';
export function ProductEditor({
  saved,
  onSave,
  onDirtyChange,
  swedish = false,
}: {
  saved?: SavedProduct;
  onSave: (draft: Product) => Promise<SavedProduct>;
  onDirtyChange: (dirty: boolean) => void;
  swedish?: boolean;
}) {
  const [baseline, setBaseline] = useState<Product>(saved || EMPTY_PRODUCT);
  const [draft, setDraft] = useState<Product>(baseline);
  const [busy, setBusy] = useState(false);
  const [imageUploading, setUploading] = useState(false);
  const [galleryUploading, setGalleryUploading] = useState(false);
  const uploading = imageUploading || galleryUploading;
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [uploadKey, setUploadKey] = useState(0);
  const sv = swedish;
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const dirty =
    JSON.stringify(draft) !== JSON.stringify(baseline) || uploading || busy;
  useEffect(() => {
    onDirtyChange(dirty);
    return () => onDirtyChange(false);
  }, [dirty, onDirtyChange]);
  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);
  function update<K extends keyof Product>(key: K, value: Product[K]) {
    setDraft((d) => ({ ...d, [key]: value }));
    setNotice('');
  }
  return (
    <form
      className="experience-card space-y-4 min-w-0"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy || uploading) return;
        setBusy(true);
        setError('');
        setNotice('');
        try {
          const mode =
            (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') ||
            'published';
          const clean = validateProduct({
            ...draft,
            status: mode as Product['status'],
          });
          const product = await onSave(clean);
          if (!mounted.current) return;
          setBaseline(product);
          setDraft(product);
          setNotice(
            product.status === 'published'
              ? sv
                ? 'Produkten sparad och publicerad i webbshoppen.'
                : 'Product saved and published in the shop.'
              : sv
                ? 'Produkten sparad utan publicering.'
                : 'Product saved without publication.'
          );
        } catch (error) {
          if (mounted.current)
            setError(error instanceof Error ? error.message : 'Save failed');
        } finally {
          if (mounted.current) setBusy(false);
        }
      }}
    >
      <h3 className="font-bold text-xl">
        {saved
          ? sv
            ? 'Redigera produkt'
            : 'Edit product'
          : sv
            ? 'Ny produkt'
            : 'New product'}
      </h3>
      <fieldset disabled={busy || uploading} className="space-y-3 min-w-0">
        {(
          [
            'title',
            'sku',
            'category',
            'description',
            'leadTime',
            'terms',
            'checkoutUrl',
            'tags',
            'seoTitle',
            'seoDescription',
          ] as const
        ).map((key) => (
          <label className="block text-sm" key={key}>
            {
              {
                title: sv ? 'Produktnamn' : 'Product name',
                sku: 'SKU',
                category: sv ? 'Kategori' : 'Category',
                description: sv ? 'Beskrivning' : 'Description',
                leadTime: sv
                  ? 'Leverans- / produktionstid'
                  : 'Delivery / production time',
                terms: sv
                  ? 'Köp-, frakt- och returvillkor samt säljaruppgifter'
                  : 'Purchase, shipping, return terms and seller details',
                checkoutUrl: sv
                  ? 'Extern kassalänk (HTTPS)'
                  : 'External checkout URL (HTTPS)',
                tags: sv ? 'Taggar' : 'Tags',
                seoTitle: 'SEO title',
                seoDescription: 'SEO description',
              }[key]
            }
            {['description', 'terms'].includes(key) ? (
              <textarea
                className="experience-input"
                rows={4}
                maxLength={key === 'description' ? 6000 : 3000}
                value={draft[key]}
                onChange={(e) => update(key, e.target.value)}
              />
            ) : (
              <input
                className="experience-input"
                required={key === 'title'}
                maxLength={
                  key === 'checkoutUrl'
                    ? 2000
                    : key === 'seoDescription' || key === 'tags'
                      ? 500
                      : key === 'sku' || key === 'category'
                        ? 80
                        : key === 'title'
                          ? 180
                          : 300
                }
                value={draft[key]}
                onChange={(e) => update(key, e.target.value)}
              />
            )}
          </label>
        ))}
        <div className="grid gap-3 sm:grid-cols-2">
          <label>
            {sv ? 'Pris' : 'Price'}
            <input
              className="experience-input"
              type="number"
              min={0}
              max={1000000}
              step="0.01"
              value={draft.priceMinor / 100}
              onChange={(e) =>
                update('priceMinor', Math.round(Number(e.target.value) * 100))
              }
            />
          </label>
          <label>
            {sv ? 'Valuta' : 'Currency'}
            <select
              className="experience-input"
              value={draft.currency}
              onChange={(e) =>
                update('currency', e.target.value as Product['currency'])
              }
            >
              {['SEK', 'USD', 'EUR'].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
        </div>
        <label className="block">
          Status
          <select
            className="experience-input"
            value={draft.status}
            onChange={(e) =>
              update('status', e.target.value as Product['status'])
            }
          >
            <option value="draft">{sv ? 'Utkast' : 'Draft'}</option>
            <option value="published">{sv ? 'Publicerad' : 'Published'}</option>
            <option value="archived">{sv ? 'Arkiverad' : 'Archived'}</option>
          </select>
        </label>
        <label className="block">
          {sv ? 'Leveransmodell' : 'Fulfillment'}
          <select
            className="experience-input"
            value={draft.fulfillment}
            onChange={(e) =>
              update('fulfillment', e.target.value as Product['fulfillment'])
            }
          >
            <option value="stock">{sv ? 'Eget lager' : 'Stock'}</option>
            <option value="pod">Print on demand</option>
          </select>
        </label>
        <label className="block">
          {sv
            ? 'Antal i lager (används bara för eget lager)'
            : 'Stock quantity (used for stock products only)'}
          <input
            className="experience-input"
            type="number"
            min={0}
            max={1000000}
            step={1}
            disabled={draft.fulfillment === 'pod'}
            value={draft.stock}
            onChange={(e) => update('stock', Number(e.target.value))}
          />
        </label>
      </fieldset>
      <section className="space-y-3 min-w-0">
        <h4 className="font-bold">
          {sv ? 'Produktbilder' : 'Product images'} · {draft.images.length}/6
        </h4>
        {draft.images.length < 6 && (
          <fieldset disabled={busy || galleryUploading}>
            <CmsImageUpload
              key={uploadKey}
              label={sv ? 'Ladda upp produktbild' : 'Upload product image'}
              onBusy={setUploading}
              onUploaded={(url) =>
                setDraft((d) => ({
                  ...d,
                  images: [...d.images, { url, alt: d.title }].slice(0, 6),
                }))
              }
            />
          </fieldset>
        )}
        <CmsImageGallery
          key={`product-gallery:${uploadKey}`}
          locked={busy || imageUploading}
          selectionDisabled={draft.images.length >= 6}
          targets={[
            {
              id: 'both',
              label: sv ? 'Lägg till i produktbilder' : 'Add to product images',
            },
          ]}
          target="both"
          onTarget={() => {}}
          onBusy={setGalleryUploading}
          onSelect={(url) =>
            setDraft((d) => ({
              ...d,
              images: [...d.images, { url, alt: d.title }].slice(0, 6),
            }))
          }
        />
        <fieldset disabled={busy || uploading} className="space-y-3">
          {draft.images.map((image, index) => (
            <div key={index} className="border rounded p-3 space-y-2">
              <label className="block">
                {sv ? 'Bildlänk' : 'Image URL'} {index + 1}
                <input
                  className="experience-input"
                  value={image.url}
                  maxLength={2000}
                  onChange={(e) =>
                    update(
                      'images',
                      draft.images.map((p, i) =>
                        i === index ? { ...p, url: e.target.value } : p
                      )
                    )
                  }
                />
              </label>
              <label className="block">
                {sv ? 'Alternativtext' : 'Alt text'}
                <input
                  className="experience-input"
                  value={image.alt}
                  maxLength={300}
                  onChange={(e) =>
                    update(
                      'images',
                      draft.images.map((p, i) =>
                        i === index ? { ...p, alt: e.target.value } : p
                      )
                    )
                  }
                />
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="experience-button secondary"
                  disabled={index === 0}
                  onClick={() => {
                    const images = [...draft.images];
                    [images[index - 1], images[index]] = [
                      images[index],
                      images[index - 1],
                    ];
                    update('images', images);
                  }}
                >
                  {sv ? 'Flytta först' : 'Move earlier'}
                </button>
                <button
                  type="button"
                  className="experience-button secondary"
                  onClick={() =>
                    update(
                      'images',
                      draft.images.filter((_, i) => i !== index)
                    )
                  }
                >
                  {sv ? 'Ta bort bild' : 'Remove image'}
                </button>
              </div>
            </div>
          ))}
          <button
            type="button"
            className="experience-button secondary"
            disabled={draft.images.length >= 6}
            onClick={() =>
              update('images', [...draft.images, { url: '', alt: '' }])
            }
          >
            {sv ? 'Lägg till bildlänk' : 'Add image URL'}
          </button>
        </fieldset>
      </section>
      <p className="text-sm">
        {sv
          ? 'Lager anges manuellt. Ingen betalningsverifiering, orderhantering, automatisk lagerminskning eller POD-beställning sker här. Koppla en extern produktkassa och kontrollera villkor och slutpris där.'
          : 'Stock is maintained manually. This editor does not verify payments, manage orders, decrement stock automatically or place POD orders. Configure an external product checkout and verify its terms/final price.'}
      </p>
      <details>
        <summary className="cursor-pointer">
          {sv ? 'Produktförhandsvisning' : 'Product preview'}
        </summary>
        <div className="max-w-sm">
          <ProductCard
            key={JSON.stringify(draft.images)}
            product={draft}
            swedish={sv}
            preview
          />
        </div>
      </details>
      {error && (
        <p role="alert" className="break-words">
          {error}
        </p>
      )}
      <p role="status">{notice}</p>
      {dirty && <p>{sv ? 'Osparade ändringar' : 'Unsaved changes'}</p>}
      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          value="published"
          className="experience-button"
          disabled={busy || uploading}
        >
          {busy
            ? sv
              ? 'Sparar…'
              : 'Saving…'
            : sv
              ? 'Spara och publicera'
              : 'Save & publish'}
        </button>
        <button
          type="submit"
          value={draft.status === 'archived' ? 'archived' : 'draft'}
          className="experience-button secondary"
          disabled={busy || uploading}
        >
          {draft.status === 'archived'
            ? sv
              ? 'Spara arkiverad'
              : 'Save archived'
            : sv
              ? 'Spara utkast'
              : 'Save draft'}
        </button>
        <button
          type="button"
          className="experience-button secondary"
          disabled={busy}
          onClick={() => {
            setUploadKey((n) => n + 1);
            setUploading(false);
            setGalleryUploading(false);
            setDraft(baseline);
            setError('');
            setNotice('');
          }}
        >
          {sv ? 'Ångra osparat' : 'Discard unsaved changes'}
        </button>
      </div>
    </form>
  );
}
