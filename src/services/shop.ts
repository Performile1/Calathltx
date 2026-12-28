import { importShopDrafts } from '../utils/importShopDrafts';
import {
  collection,
  getDocs,
  doc,
  onSnapshot,
  query,
  where,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore';
import { auth, db, hasVerifiedAdminAccess } from '../firebase';
import {
  validateProduct,
  readProduct,
  type Product,
  type SavedProduct,
} from '../utils/shop';
export function watchProducts(
  admin: boolean,
  next: (products: SavedProduct[]) => void,
  error: (error: Error) => void
) {
  const products = collection(db, 'shopProducts');
  return onSnapshot(
    admin ? products : query(products, where('status', '==', 'published')),
    (snapshot) =>
      next(
        snapshot.docs.flatMap((d) => {
          const product = readProduct(d.id, d.data());
          return product ? [product] : [];
        })
      ),
    error
  );
}
export async function saveProduct(
  id: string | undefined,
  draft: Product,
  expectedRevision: number
): Promise<SavedProduct> {
  const user = auth.currentUser;
  if (!user || !(await hasVerifiedAdminAccess(user)))
    throw new Error('Only the verified Google site owner can save products.');
  if (id && !/^[a-zA-Z0-9_-]{1,128}$/.test(id))
    throw new Error('Invalid product ID');
  const data = validateProduct(draft),
    ref = id
      ? doc(db, 'shopProducts', id)
      : doc(collection(db, 'shopProducts'));
  return runTransaction(db, async (tx) => {
    const existing = await tx.get(ref);
    const revision = existing.exists() ? existing.data().revision : 0;
    if (revision !== expectedRevision)
      throw new Error(
        'Another editor changed this product. Preserve your draft and reload the saved version.'
      );
    const product = { ...data, revision: revision + 1 };
    tx.set(ref, {
      ...product,
      updatedBy: user.uid,
      updatedAt: serverTimestamp(),
    });
    return { ...product, id: ref.id };
  });
}

/** Explicit owner action only. Never auto-seed or overwrite edited products. */
export async function initializeShopDrafts() {
  const user = auth.currentUser;
  if (!user || !(await hasVerifiedAdminAccess(user)))
    throw Object.assign(
      new Error(
        'Only the verified Google site owner can import product drafts.'
      ),
      { code: 'unauthenticated' }
    );
  const snapshot = await getDocs(collection(db, 'shopProducts'));
  const existing = snapshot.docs.map((d) => ({
    id: d.id,
    sku: typeof d.data().sku === 'string' ? d.data().sku : '',
  }));
  return importShopDrafts(existing, async (id, draft) => {
    const ref = doc(db, 'shopProducts', id);
    return runTransaction(db, async (tx) => {
      const current = await tx.get(ref);
      if (current.exists()) return false;
      tx.set(ref, {
        ...draft,
        revision: 1,
        updatedAt: serverTimestamp(),
        updatedBy: user.uid,
      });
      return true;
    });
  });
}
