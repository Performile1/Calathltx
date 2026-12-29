import { useEffect, useState } from 'react';
import { communityAction } from '../services/community';
export function AdminFriendReview({ memberUid }: { memberUid: string }) {
  const [friends, setFriends] = useState<
      { id: string; members: string[]; names: Record<string, string> }[]
    >([]),
    [messages, setMessages] = useState<
      { id: string; sender: string; body: string; createdAt: number }[]
    >([]),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    setFriends([]);
    setMessages([]);
    setError('');
  }, [memberUid]);
  return (
    <section className="space-y-3 mt-5">
      <h3 className="font-bold">
        Vänmeddelanden · loggad adminläsning / Audited owner review
      </h3>
      <p className="text-xs">
        Läsningen loggas med ditt UID. Meddelanden innehåller inte automatiskt
        tränings- eller hälsodata.
      </p>
      <button
        className="experience-button secondary"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            const data = await communityAction<{ friends: typeof friends }>(
              'friendOverview',
              { memberUid }
            );
            setFriends(data.friends);
            setError('');
          } catch {
            setError(
              'Kunde inte läsa vänrelationer. / Cannot read friendships.'
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        Läs vänrelationer / Load friendships
      </button>
      {error && <p role="alert">{error}</p>}
      {friends.map((r) => {
        const other = r.members.find((v) => v !== memberUid)!;
        return (
          <button
            className="experience-button secondary"
            key={r.id}
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setMessages([]);
              try {
                const data = await communityAction<{
                  messages: typeof messages;
                }>('readFriendMessages', { memberUid, friendUid: other });
                setMessages(data.messages);
                setError('');
              } catch {
                setError(
                  'Kunde inte läsa konversationen. / Cannot read conversation.'
                );
              } finally {
                setBusy(false);
              }
            }}
          >
            {r.names[other] || other}: senaste 50 / latest 50
          </button>
        );
      })}
      <ol className="space-y-2">
        {[...messages].reverse().map((m) => (
          <li className="border rounded p-2" key={m.id}>
            <p className="text-xs break-all">
              {m.sender} · {new Date(m.createdAt).toLocaleString()}
            </p>
            <p className="whitespace-pre-wrap break-words">{m.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
