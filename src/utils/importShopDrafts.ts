import { SHOP_PRODUCT_DRAFTS } from '../data/shopProductDrafts';
import { validateProduct, type Product } from './shop';
export async function importShopDrafts(
  existing: { id: string; sku: string }[],
  createIfMissing: (id: string, product: Product) => Promise<boolean>
) {
  const ids = new Set(existing.map((p) => p.id));
  const skus = new Set(
    existing.map((p) => p.sku.trim().toUpperCase()).filter(Boolean)
  );
  let created = 0,
    preserved = 0;
  for (const concept of SHOP_PRODUCT_DRAFTS) {
    if (ids.has(concept.id) || skus.has(concept.sku.toUpperCase())) {
      preserved++;
      continue;
    }
    const { id, ...fields } = concept;
    // Never permit an accidental seed edit to publish stock, claims or checkout.
    const draft = validateProduct({
      ...fields,
      status: 'draft',
      stock: 0,
      checkoutUrl: '',
      leadTime: '',
      terms: '',
    });
    if (await createIfMissing(id, draft)) created++;
    else preserved++;
    ids.add(id);
    skus.add(draft.sku.toUpperCase());
  }
  return { created, preserved };
}
