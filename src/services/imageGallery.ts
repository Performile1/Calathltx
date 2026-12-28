import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  type QueryDocumentSnapshot,
  type DocumentData,
} from 'firebase/firestore';
import { auth, db, hasVerifiedAdminAccess } from '../firebase';
import { uploadCmsImage } from './mediaUpload';
import { validateGalleryImage, type GalleryImage } from '../utils/imageGallery';
import { withDeadline } from '../utils/asyncRecovery';
export type GalleryCursor = QueryDocumentSnapshot<DocumentData>;
export async function loadGalleryPage(cursor?: GalleryCursor) {
  const user = auth.currentUser;
  if (!user?.emailVerified || !(await hasVerifiedAdminAccess(user)))
    throw new Error(
      'Sign in with a verified Firebase administrator to load the shared image gallery. Local owner preview cannot read it.'
    );
  const snapshot = await withDeadline(
    getDocs(
      query(
        collection(db, 'cmsImages'),
        orderBy('createdAt', 'desc'),
        ...(cursor ? [startAfter(cursor)] : []),
        limit(40)
      )
    ),
    15000,
    'Gallery loading timed out. Retry after checking connectivity.'
  );
  const images = snapshot.docs.flatMap((d) => {
    try {
      return [
        {
          id: d.id,
          ...validateGalleryImage(d.data() as { name: string; url: string }),
        },
      ];
    } catch {
      return [];
    }
  });
  return {
    images,
    cursor: snapshot.docs.at(-1),
    hasMore: snapshot.size === 40,
  };
}
export async function uploadGalleryImage(
  file: File,
  signal: AbortSignal
): Promise<GalleryImage> {
  const user = auth.currentUser;
  if (!user?.emailVerified)
    throw new Error(
      'Sign in with a verified Firebase administrator before uploading.'
    );
  const uid = user.uid;
  const url = await uploadCmsImage(file, signal);
  if (signal.aborted || auth.currentUser?.uid !== uid)
    throw new Error(
      'Upload cancelled or account changed. The file may remain in Storage but was not added to the gallery.'
    );
  const metadata = validateGalleryImage({
    name: file.name.slice(0, 180) || 'Image',
    url,
  });
  const ref = doc(collection(db, 'cmsImages'));
  try {
    await withDeadline(
      setDoc(ref, {
        ...metadata,
        createdBy: uid,
        createdAt: serverTimestamp(),
      }),
      15000,
      'Gallery registration timed out. Refresh the gallery before retrying; this record may still finish saving.'
    );
  } catch {
    throw new Error(
      'Image uploaded, but gallery registration failed or is unconfirmed. The file may remain in Storage. Check updated Firestore rules and refresh before retrying.'
    );
  }
  return { id: ref.id, ...metadata };
}
