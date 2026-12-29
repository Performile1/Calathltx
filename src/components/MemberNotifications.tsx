import { useEffect, useState } from 'react';
import { auth, onAuthStateChanged } from '../firebase';
import { communityAction } from '../services/community';
import type { NoticeCampaign } from '../utils/notifications';
import type { WorkoutLog } from '../types/calcomp';
export function MemberNotifications(_props: {
  workouts: WorkoutLog[];
  bestStreak: number;
}) {
  const [uid, setUid] = useState<string | null>(null),
    [items, setItems] = useState<NoticeCampaign[]>([]),
    [dismissed, setDismissed] = useState<string[]>([]),
    [error, setError] = useState(''),
    [loading, setLoading] = useState(true),
    [truncated, setTruncated] = useState(false);
  useEffect(
    () =>
      onAuthStateChanged(auth, (u) => {
        setItems([]);
        setDismissed([]);
        setUid(u?.emailVerified ? u.uid : null);
      }),
    []
  );
  useEffect(() => {
    let active = true,
      request = 0;
    if (!uid) return;
    const load = async () => {
      const turn = ++request;
      setLoading(true);
      try {
        const result = await communityAction<{
          items: NoticeCampaign[];
          truncated?: boolean;
        }>('memberInbox');
        if (active && turn === request && auth.currentUser?.uid === uid) {
          setItems(result.items);
          setTruncated(!!result.truncated);
          setError('');
        }
      } catch {
        if (active)
          setError(
            'Inkorgen kunde inte läsas. Kontrollera anslutningen och att community-funktionen är publicerad. / Inbox unavailable; check connection and backend activation.'
          );
      } finally {
        if (active && turn === request) setLoading(false);
      }
    };
    void load();
    const timer = setInterval(load, 60000);
    window.addEventListener('member-data-saved', load);
    window.addEventListener('focus', load);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener('member-data-saved', load);
      window.removeEventListener('focus', load);
    };
  }, [uid]);
  if (!uid) return null;
  const visible = items.filter((n) => !dismissed.includes(n.id!));
  return (
    <section
      className="experience-card mx-4 my-4 space-y-3"
      aria-label="Member notification inbox"
    >
      <h2 className="text-lg font-bold">Notifications / Notiser</h2>
      <p className="text-xs">
        Notiser i appen väljs av servern utifrån sparad aktivitet och
        publicerade kampanjer. Ingen e-post eller bakgrundspush. / In-app only;
        server uses saved activity and published campaigns. No email or
        background push.
      </p>
      {loading && <p role="status">Läser notiser… / Loading notifications…</p>}
      {error && <p role="alert">{error}</p>}
      {truncated && (
        <p role="status">
          Inkorgen visar ett begränsat kampanjurval. Be ägaren arkivera gamla
          kampanjer. / Campaign limit reached; ask owner to archive old
          campaigns.
        </p>
      )}
      {!loading && !error && !visible.length && (
        <p>
          No messages right now. / Inga matchande notiser just nu. En kampanj
          måste vara publicerad och matcha datum, mottagare och villkor. Dolda
          meddelanden visas igen nästa session.
        </p>
      )}
      {visible.map((n) => (
        <article className="rounded-xl border p-3" key={n.id}>
          <h3 className="font-bold">{n.title}</h3>
          <p className="whitespace-pre-wrap text-sm">{n.body}</p>
          {n.terms && <p className="text-xs">{n.terms}</p>}
          {n.path && /^\/(?!\/)/.test(n.path) && (
            <a className="underline mr-3" href={n.path}>
              Visa / View
            </a>
          )}
          <button
            type="button"
            className="underline"
            onClick={() => setDismissed((v) => [...v, n.id!])}
          >
            Dölj / Dismiss
          </button>
        </article>
      ))}
    </section>
  );
}
