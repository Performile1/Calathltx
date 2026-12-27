import { collection, doc, onSnapshot, query, where } from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { auth, db } from '../firebase';
import {
  Challenge,
  CommunityAccount,
  CommunitySettings,
  Redemption,
} from '../types/community';

const callable = httpsCallable(
  getFunctions(auth.app, 'us-central1'),
  'community'
);
export async function communityAction<T = { ok: boolean }>(
  action: string,
  payload: unknown = {}
): Promise<T> {
  const result = await callable({ action, payload });
  return result.data as T;
}
export const watchCommunity = (
  next: (s: CommunitySettings | null) => void,
  error: (e: Error) => void
) =>
  onSnapshot(
    doc(db, 'settings/community'),
    (s) => next(s.exists() ? (s.data() as CommunitySettings) : null),
    error
  );
export const watchAccount = (
  uid: string,
  next: (a: CommunityAccount | null) => void,
  error: (e: Error) => void
) =>
  onSnapshot(
    doc(db, 'communityAccounts', uid),
    (s) => next(s.exists() ? (s.data() as CommunityAccount) : null),
    error
  );
export const watchRedemptions = (
  uid: string,
  next: (a: Redemption[]) => void,
  error: (e: Error) => void
) =>
  onSnapshot(
    collection(db, 'communityAccounts', uid, 'redemptions'),
    (s) => next(s.docs.map((d) => ({ ...d.data(), id: d.id }) as Redemption)),
    error
  );
export const watchChallenges = (
  uid: string,
  next: (a: Challenge[]) => void,
  error: (e: Error) => void
) =>
  onSnapshot(
    query(
      collection(db, 'challenges'),
      where('members', 'array-contains', uid)
    ),
    (s) => next(s.docs.map((d) => ({ ...d.data(), id: d.id }) as Challenge)),
    error
  );
