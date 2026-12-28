import { useEffect, useState } from 'react';
import {
  collection,
  onSnapshot,
  query,
  where,
  limit,
} from 'firebase/firestore';
import { auth, db, onAuthStateChanged } from '../firebase';
import { useCommunity } from '../context/CommunityContext';
import { visibleCampaigns, type NoticeCampaign } from '../utils/notifications';
import { getTodayIso } from '../services/gamificationStore';
import type { WorkoutLog } from '../types/calcomp';
export function MemberNotifications({
  workouts,
  bestStreak,
}: {
  workouts: WorkoutLog[];
  bestStreak: number;
}) {
  const { challenges } = useCommunity();
  const [uid, setUid] = useState<string | null>(null);
  const [campaigns, setCampaigns] = useState<NoticeCampaign[]>([]);
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [error, setError] = useState('');
  useEffect(
    () =>
      onAuthStateChanged(auth, (u) => setUid(u?.emailVerified ? u.uid : null)),
    []
  );
  useEffect(() => {
    setCampaigns([]);
    setDismissed([]);
    setError('');
    if (!uid) return;
    return onSnapshot(
      query(
        collection(db, 'notificationCampaigns'),
        where('audienceUid', 'in', ['all', uid]),
        limit(100)
      ),
      (snap) => {
        setCampaigns(
          snap.docs.map((d) => ({ ...d.data(), id: d.id }) as NoticeCampaign)
        );
        setError('');
      },
      () =>
        setError(
          'Notification inbox unavailable. Owner activation/rules may be required. No message delivery is confirmed.'
        )
    );
  }, [uid]);
  if (!uid) return null;
  const items = visibleCampaigns(
    campaigns,
    uid,
    workouts,
    challenges,
    bestStreak,
    getTodayIso()
  ).filter((n) => !dismissed.includes(n.id!));
  return (
    <section
      className="experience-card mx-4 my-4 space-y-3"
      aria-label="Member notification inbox"
    >
      <h2 className="text-lg font-bold">Notifications</h2>
      <p className="text-xs">
        In-app messages only. Activity suggestions use this device’s completed
        logs. Dismissals last for this page session; no email or push delivery
        is implied.
      </p>
      {error && <p role="status">{error}</p>}
      {!items.length && !error && (
        <p className="text-sm">No messages right now.</p>
      )}
      {items.map((n) => (
        <article
          key={n.id}
          className="rounded-xl border border-[var(--border-subtle)] p-3"
        >
          <h3 className="font-bold">{n.title}</h3>
          <p className="whitespace-pre-wrap text-sm">{n.body}</p>
          {n.terms && <p className="mt-2 text-xs">Terms: {n.terms}</p>}
          {n.path && /^\/(?!\/)/.test(n.path) && (
            <a href={n.path} className="mr-3 text-sm underline">
              View details
            </a>
          )}
          <button
            type="button"
            className="text-sm underline"
            onClick={() => setDismissed((ids) => [...ids, n.id!])}
          >
            Dismiss
          </button>
        </article>
      ))}
    </section>
  );
}
