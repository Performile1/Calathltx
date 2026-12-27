import {
  collection,
  doc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import {
  EXERCISE_MEDIA_IDS,
  EMPTY_EXERCISE_MEDIA,
  readExerciseMedia,
  validateExerciseMedia,
} from '../utils/exerciseMedia';
import type { ExerciseMedia, SavedExerciseMedia } from '../utils/exerciseMedia';

export function watchExerciseMedia(
  next: (records: Record<string, SavedExerciseMedia>) => void,
  error: (e: Error) => void
) {
  return onSnapshot(
    collection(db, 'exerciseMedia'),
    (snapshot) => {
      const records: Record<string, SavedExerciseMedia> = {};
      for (const item of snapshot.docs) {
        const media = readExerciseMedia(item.id, item.data());
        if (media) records[item.id] = media;
      }
      next(records);
    },
    error
  );
}
function requireUser() {
  const user = auth.currentUser;
  if (!user?.emailVerified)
    throw new Error('Sign in with a verified Firebase administrator account');
  return user;
}
export async function saveExerciseMedia(
  id: string,
  draft: ExerciseMedia,
  expectedRevision: number
): Promise<SavedExerciseMedia> {
  const user = requireUser();
  const data = validateExerciseMedia(id, draft);
  const ref = doc(db, 'exerciseMedia', id);
  return runTransaction(db, async (tx) => {
    const current = await tx.get(ref);
    const revision = current.exists() ? current.data().revision : 0;
    if (revision !== expectedRevision)
      throw new Error(
        'Another administrator changed this exercise. Reload the saved version before saving.'
      );
    const saved = { ...data, revision: expectedRevision + 1 };
    tx.set(ref, {
      ...saved,
      updatedAt: serverTimestamp(),
      updatedBy: user.uid,
    });
    return saved;
  });
}
// All reads precede writes. Existing records are never overwritten, including
// edits made concurrently while initialization is running (transaction retry).
export async function initializeExerciseMedia(
  legacyVideos: { exerciseId: string; youtubeId: string }[]
): Promise<number> {
  const user = requireUser();
  return runTransaction(db, async (tx) => {
    const refs = EXERCISE_MEDIA_IDS.map((id) => doc(db, 'exerciseMedia', id));
    const snapshots = await Promise.all(refs.map((ref) => tx.get(ref)));
    let created = 0;
    snapshots.forEach((snapshot, index) => {
      if (snapshot.exists()) return;
      const id = EXERCISE_MEDIA_IDS[index];
      const legacy = legacyVideos.find((v) => v.exerciseId === id);
      const media = validateExerciseMedia(id, {
        ...EMPTY_EXERCISE_MEDIA,
        videoUrl:
          legacy && /^[\w-]{11}$/.test(legacy.youtubeId)
            ? `https://www.youtube.com/watch?v=${legacy.youtubeId}`
            : '',
      });
      tx.set(refs[index], {
        ...media,
        revision: 1,
        updatedAt: serverTimestamp(),
        updatedBy: user.uid,
      });
      created++;
    });
    return created;
  });
}
