import { validateArticleSeo } from '../utils/articleSeo';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { auth, db, hasVerifiedAdminAccess } from '../firebase';
import { importMissingStarters } from '../utils/starterArticles';
import { BlogPost } from '../types/calcomp';
export function watchPosts(
  admin: boolean,
  next: (posts: BlogPost[]) => void,
  error: (e: Error) => void
) {
  const posts = collection(db, 'posts');
  return onSnapshot(
    admin ? posts : query(posts, where('status', '==', 'published')),
    (s) => next(s.docs.map((d) => ({ ...d.data(), id: d.id }) as BlogPost)),
    error
  );
}
export async function publishPost(
  post: Omit<BlogPost, 'id'> & { id?: string }
) {
  validateArticleSeo(post);
  const ref = post.id
    ? doc(db, 'posts', post.id)
    : doc(collection(db, 'posts'));
  const { id: _, ...data } = post;
  // Firestore rejects undefined fields; optional editorial fields can be absent.
  const clean = Object.fromEntries(
    Object.entries(data).filter(([, value]) => value !== undefined)
  );
  await setDoc(ref, { ...clean, updatedAt: serverTimestamp() });
}
export const removePost = (id: string) => deleteDoc(doc(db, 'posts', id));

export async function initializeStarterArticles() {
  const user = auth.currentUser;
  if (!user?.emailVerified || !(await hasVerifiedAdminAccess(user)))
    throw new Error(
      'Sign in with a verified Google administrator to import articles. Local owner preview cannot publish.'
    );
  return importMissingStarters(async (post) => {
    validateArticleSeo(post);
    const ref = doc(db, 'posts', post.id);
    return runTransaction(db, async (tx) => {
      const existing = await tx.get(ref);
      if (existing.exists()) return false;
      const { id: _, ...data } = post;
      const clean = Object.fromEntries(
        Object.entries(data).filter(([, value]) => value !== undefined)
      );
      tx.set(ref, { ...clean, updatedAt: serverTimestamp() });
      return true;
    });
  });
}
