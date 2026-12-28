import { shopAccessFeedback } from '../utils/shopFeedback';
import { useState } from 'react';
import { initializeShopDrafts } from '../services/shop';
import { SHOP_PRODUCT_DRAFTS } from '../data/shopProductDrafts';
export function ShopDraftImport({
  swedish = false,
  locked = false,
  onBusy,
  run = initializeShopDrafts,
}: {
  swedish?: boolean;
  locked?: boolean;
  onBusy: (busy: boolean) => void;
  run?: () => Promise<{ created: number; preserved: number }>;
}) {
  const sv = swedish;
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  return (
    <section
      className="experience-card space-y-3"
      aria-label={sv ? 'Importera produktutkast' : 'Import product drafts'}
    >
      <h3 className="font-bold text-xl">
        {sv
          ? 'CALATHLTX-kollektionen – 9 produktutkast'
          : 'CALATHLTX collection — 9 product drafts'}
      </h3>
      <p>
        {sv
          ? 'Importera dina produkttexter, föreslagna europriser och SEO. Fyra konceptbilder är kopplade till matta, flaska, handduk och gympåse. Resterande bilder kan du ladda upp senare.'
          : 'Import your product copy, proposed EUR prices and SEO. Four concept images are linked to the mat, bottle, towel and gym bag; upload remaining images later.'}
      </p>
      <p className="text-sm">
        {sv
          ? 'Allt skapas som utkast med lager 0 och utan kassalänk. Leverans- och köpvillkor lämnas tomma. Specifikationer, kompatibilitet, moms och leverantör måste bekräftas före publicering. Befintliga produkt-ID:n eller SKU:er hoppas över och skrivs inte över.'
          : 'All records are drafts with stock 0 and no checkout URL. Delivery and purchase terms are left blank. Confirm specifications, compatibility, tax and supplier before publishing. Existing product IDs or SKUs are skipped, never overwritten.'}
      </p>
      <details>
        <summary className="cursor-pointer">
          {sv
            ? 'Visa utkast och föreslagna priser'
            : 'View draft list and proposed prices'}
        </summary>
        <ul className="space-y-2 py-3">
          {SHOP_PRODUCT_DRAFTS.map((p) => (
            <li key={p.id} className="text-sm break-words">
              {p.sku} · {p.title} ·{' '}
              {new Intl.NumberFormat(sv ? 'sv-SE' : 'en-IE', {
                style: 'currency',
                currency: 'EUR',
              }).format(p.priceMinor / 100)}{' '}
              ·{' '}
              {p.images.length
                ? sv
                  ? 'konceptbild finns'
                  : 'concept image included'
                : sv
                  ? 'bild återstår'
                  : 'image pending'}
            </li>
          ))}
        </ul>
      </details>
      <button
        type="button"
        className="experience-button min-h-12"
        disabled={busy || locked}
        onClick={async () => {
          if (
            !window.confirm(
              sv
                ? 'Skapa saknade produktutkast? Inga produkter publiceras och befintliga poster bevaras.'
                : 'Create missing product drafts? No products will be published; existing records are preserved.'
            )
          )
            return;
          setBusy(true);
          onBusy(true);
          setNotice('');
          try {
            const result = await run();
            setNotice(
              sv
                ? `${result.created} produktutkast skapade. ${result.preserved} befintliga poster bevarade. Inga produkter publicerades.`
                : `${result.created} product drafts created. ${result.preserved} existing records preserved. No products were published.`
            );
          } catch (error) {
            setNotice(
              shopAccessFeedback(error, sv, true) +
                ' ' +
                (sv
                  ? 'Importen kunde inte slutföras. Några utkast kan ha skapats. Kontrollera ägarinloggning och shopProducts-regler, uppdatera listan och försök igen. Befintliga poster bevaras.'
                  : 'Import could not complete. Some drafts may have been created. Check verified owner access and shopProducts rules, refresh and retry. Existing records are preserved.')
            );
          } finally {
            setBusy(false);
            onBusy(false);
          }
        }}
      >
        {busy
          ? sv
            ? 'Importerar utkast…'
            : 'Importing drafts…'
          : sv
            ? 'Skapa 9 produktutkast (saknade poster)'
            : 'Create 9 product drafts (missing records)'}
      </button>
      <p role="status" className="text-sm">
        {notice}
      </p>
    </section>
  );
}
