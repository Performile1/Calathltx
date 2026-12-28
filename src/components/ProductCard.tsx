import { isMediaUrl } from '../utils/exerciseMedia';
import { useState } from 'react';
import { productPurchasable, type Product } from '../utils/shop';
export function ProductCard({
  product,
  swedish = false,
  preview = false,
}: {
  product: Product;
  swedish?: boolean;
  preview?: boolean;
}) {
  const [selected, setSelected] = useState(0);
  const image = product.images[selected] || product.images[0];
  const sv = swedish,
    available = productPurchasable(product);
  const price = new Intl.NumberFormat(sv ? 'sv-SE' : 'en-US', {
    style: 'currency',
    currency: product.currency,
  }).format(product.priceMinor / 100);
  return (
    <article className="experience-card flex flex-col gap-3 min-w-0">
      {image && isMediaUrl(image.url, true) ? (
        <img
          key={image.url}
          src={image.url}
          alt={image.alt || product.title}
          className="aspect-square w-full rounded-lg object-contain"
          loading="lazy"
        />
      ) : (
        <div className="aspect-square flex items-center justify-center rounded-lg bg-[var(--bg-subtle)]">
          {sv ? 'Produktbild saknas' : 'Product image unavailable'}
        </div>
      )}
      {product.images.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {product.images
            .filter((p) => p.url && isMediaUrl(p.url, true))
            .map((image, index) => (
              <button
                type="button"
                key={`${index}:${image.url}`}
                className="rounded border p-1"
                aria-pressed={selected === index}
                aria-label={`${sv ? 'Visa produktbild' : 'View product image'} ${index + 1}`}
                onClick={() => setSelected(index)}
              >
                <img
                  src={image.url}
                  alt=""
                  className="h-12 w-12 object-contain"
                />
              </button>
            ))}
        </div>
      )}
      <p className="text-xs uppercase">{product.category}</p>
      <h2 className="text-xl font-bold">{product.title}</h2>
      <p className="font-bold">{price}</p>
      <p className="whitespace-pre-wrap break-words text-sm">
        {product.description}
      </p>
      <p className="text-sm font-semibold">
        {product.fulfillment === 'pod'
          ? sv
            ? 'Print-on-demand · tillverkas efter beställning'
            : 'Print on demand · made after ordering'
          : product.stock > 0
            ? `${product.stock} ${sv ? 'i lager (uppgift från butiken)' : 'in stock (store reported)'}`
            : sv
              ? 'Slut i lager'
              : 'Out of stock'}
      </p>
      <p className="text-xs">
        {sv ? 'Leveranstid / produktionstid: ' : 'Delivery / production time: '}
        {product.leadTime}
      </p>
      {product.sku && <p className="text-xs">SKU: {product.sku}</p>}
      <details className="text-sm">
        <summary className="cursor-pointer">
          {sv
            ? 'Köp-, leverans- och returvillkor'
            : 'Purchase, shipping and return terms'}
        </summary>
        <p className="whitespace-pre-wrap py-2">{product.terms}</p>
      </details>
      {preview ? (
        <p className="text-xs">
          {sv
            ? 'Osparad förhandsvisning – ingen beställning skickas.'
            : 'Unsaved preview—no order is sent.'}
        </p>
      ) : available ? (
        <a
          href={product.checkoutUrl}
          className="experience-button text-center"
          target="_blank"
          rel="noopener noreferrer"
        >
          {sv ? 'Köp i extern kassa' : 'Buy at external checkout'}
        </a>
      ) : (
        <p className="text-sm">
          {product.fulfillment === 'stock' && product.stock === 0
            ? sv
              ? 'Produkten går inte att beställa just nu.'
              : 'This product cannot be ordered right now.'
            : sv
              ? 'Kassan är inte aktiverad för denna produkt.'
              : 'Checkout is not enabled for this product.'}
        </p>
      )}
      <p className="text-xs text-[var(--text-secondary)]">
        {sv
          ? 'Kontrollera slutpris, frakt, skatter, valbara varianter och tillgänglighet i den externa kassan. Ingen vara reserveras här.'
          : 'Confirm final price, shipping, taxes, available variants and availability at external checkout. This page does not reserve stock.'}
      </p>
    </article>
  );
}
