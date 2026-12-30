import { MessageCircle, Copy, RefreshCw, UserPlus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { auth, onAuthStateChanged } from '../firebase';
import { communityAction } from '../services/community';
import { useI18n } from '../i18n';
interface Relation {
  id: string;
  members: string[];
  names: Record<string, string>;
  requestedBy: string;
  status: string;
  blockedBy: string[];
}
interface Message {
  id: string;
  sender: string;
  body: string;
  createdAt: number;
}
type Cursor = { createdAt: number; id: string } | null;
export function Conversation({
  uid,
  friendUid,
  allowed,
  swedish = false,
}: {
  uid: string;
  friendUid: string;
  allowed: boolean;
  swedish?: boolean;
}) {
  const sv = swedish,
    [messages, setMessages] = useState<Message[]>([]),
    [cursor, setCursor] = useState<Cursor>(null),
    [text, setText] = useState(''),
    [error, setError] = useState(''),
    [notice, setNotice] = useState(''),
    [sending, setSending] = useState(false),
    [loading, setLoading] = useState(false);
  const request = useRef(0),
    alive = useRef(true),
    pending = useRef<{ id: string; body: string } | null>(null);
  async function load(more = false) {
    const turn = ++request.current;
    setLoading(true);
    try {
      const data = await communityAction<{
        messages: Message[];
        nextCursor: Cursor;
      }>('readFriendMessages', { friendUid, ...(more ? { cursor } : {}) });
      if (
        alive.current &&
        request.current === turn &&
        auth.currentUser?.uid === uid
      ) {
        setMessages((old) =>
          more
            ? [
                ...old,
                ...data.messages.filter((m) => !old.some((v) => v.id === m.id)),
              ]
            : data.messages
        );
        setCursor(data.nextCursor);
        setError('');
      }
    } catch {
      if (alive.current)
        setError(
          sv ? 'Konversationen kunde inte läsas.' : 'Conversation unavailable.'
        );
    } finally {
      if (alive.current && turn === request.current) setLoading(false);
    }
  }
  useEffect(() => {
    alive.current = true;
    void load();
    const interval = setInterval(() => void load(), 20000);
    return () => {
      alive.current = false;
      request.current++;
      clearInterval(interval);
    };
  }, [uid, friendUid]);
  return (
    <section
      className="experience-card space-y-3"
      aria-label={sv ? 'Vänkonversation' : 'Friend conversation'}
    >
      <h3 className="font-bold">
        {sv ? 'Privat konversation' : 'Private conversation'}
      </h3>
      <p className="text-xs">
        {sv
          ? 'Deltagarna och den verifierade webbplatsägaren (loggad administration) kan läsa konversationer. Inte totalsträckskrypterat; skriv inte känsliga hälsouppgifter.'
          : 'Participants and the verified site owner (audited administration) can read conversations. Not end-to-end encrypted; do not share sensitive health details.'}
      </p>
      <button
        className="underline"
        disabled={loading}
        onClick={() => void load()}
      >
        {sv ? 'Uppdatera' : 'Refresh'}
      </button>
      {loading && <p role="status">{sv ? 'Läser…' : 'Loading…'}</p>}
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      <ol className="space-y-3" aria-label={sv ? 'Meddelanden' : 'Messages'}>
        {[...messages]
          .sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id))
          .map((m) => (
            <li key={m.id} className="rounded border p-3">
              <p className="text-xs">
                {m.sender === uid ? (sv ? 'Du' : 'You') : sv ? 'Vän' : 'Friend'}{' '}
                · {new Date(m.createdAt).toLocaleString()}
              </p>
              <p className="whitespace-pre-wrap break-words">{m.body}</p>
              {m.sender !== uid && (
                <button
                  className="underline text-xs"
                  onClick={async () => {
                    const reason = window.prompt(
                      sv
                        ? 'Varför rapporterar du meddelandet? Det delas med webbplatsägaren.'
                        : 'Why report this message? It will be shared with the site owner.'
                    );
                    if (!reason?.trim()) return;
                    try {
                      await communityAction('reportFriendMessage', {
                        friendUid,
                        messageId: m.id,
                        reason,
                      });
                      setNotice(
                        sv
                          ? 'Rapport skickad till ägaren.'
                          : 'Report sent to owner.'
                      );
                    } catch {
                      setError(
                        sv ? 'Rapporten kunde inte skickas.' : 'Report failed.'
                      );
                    }
                  }}
                >
                  {sv ? 'Rapportera' : 'Report'}
                </button>
              )}
            </li>
          ))}
      </ol>
      {cursor && (
        <button
          className="experience-button secondary"
          disabled={loading}
          onClick={() => void load(true)}
        >
          {sv ? 'Äldre meddelanden' : 'Older messages'}
        </button>
      )}
      {!allowed && (
        <p>
          {sv
            ? 'Båda måste godkänna vänskapen och ingen får vara blockerad för att skicka.'
            : 'Sending requires accepted friendship and no blocks.'}
        </p>
      )}
      <form
        className="space-y-2"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!allowed || sending || !text.trim()) return;
          setSending(true);
          setError('');
          const attempt =
            pending.current?.body === text
              ? pending.current
              : { id: crypto.randomUUID(), body: text };
          pending.current = attempt;
          try {
            await communityAction('sendFriendMessage', {
              friendUid,
              messageId: attempt.id,
              body: attempt.body,
            });
            if (alive.current && auth.currentUser?.uid === uid) {
              setText('');
              pending.current = null;
              setNotice(sv ? 'Meddelande sparat.' : 'Message saved.');
              await load();
            }
          } catch {
            if (alive.current)
              setError(
                sv
                  ? 'Skickandet misslyckades eller är obekräftat. Försök med samma text för att undvika dubblett.'
                  : 'Send failed or is unconfirmed. Retry the same text to avoid a duplicate.'
              );
          } finally {
            if (alive.current) setSending(false);
          }
        }}
      >
        <label className="block">
          {sv ? 'Ditt meddelande' : 'Your message'}
          <textarea
            className="experience-input"
            maxLength={2000}
            disabled={!allowed || sending}
            value={text}
            onChange={(e) => setText(e.target.value)}
            required
            rows={3}
          />
        </label>
        <button
          className="experience-button"
          disabled={!allowed || sending || !text.trim()}
        >
          {sending ? (sv ? 'Skickar…' : 'Sending…') : sv ? 'Skicka' : 'Send'}
        </button>
      </form>
    </section>
  );
}
export function FriendMessages() {
  const { locale } = useI18n(),
    sv = locale === 'sv';
  const [uid, setUid] = useState<string | null>(null),
    [friends, setFriends] = useState<Relation[]>([]),
    [target, setTarget] = useState(''),
    [selected, setSelected] = useState<string | null>(null),
    [error, setError] = useState(''),
    [notice, setNotice] = useState(''),
    [busy, setBusy] = useState(false);
  const generation = useRef(0),
    alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    const stop = onAuthStateChanged(auth, (u) => {
      generation.current++;
      setFriends([]);
      setSelected(null);
      setError('');
      setNotice('');
      setUid(u?.emailVerified ? u.uid : null);
    });
    return () => {
      alive.current = false;
      generation.current++;
      stop();
    };
  }, []);
  async function refresh() {
    const turn = ++generation.current;
    try {
      const data = await communityAction<{
        friends: Relation[];
        truncated: boolean;
      }>('friendOverview');
      if (
        alive.current &&
        turn === generation.current &&
        auth.currentUser?.uid === uid
      ) {
        setFriends(data.friends);
        setError('');
        if (data.truncated)
          setNotice(
            sv
              ? 'Visar högst 100 vänrelationer.'
              : 'Showing at most 100 friendships.'
          );
      }
    } catch {
      if (alive.current && turn === generation.current)
        setError(
          sv
            ? 'Vänmeddelanden kräver uppdaterad community-funktion. Kontrollera anslutningen.'
            : 'Friend messages require the updated community backend. Check connection.'
        );
    }
  }
  useEffect(() => {
    if (!uid) return;
    void refresh();
    const timer = setInterval(() => void refresh(), 30000);
    return () => clearInterval(timer);
  }, [uid]);
  if (!uid) return null;
  async function run(action: string, payload: unknown) {
    setBusy(true);
    setError('');
    try {
      await communityAction(action, payload);
      if (auth.currentUser?.uid === uid) {
        setNotice(sv ? 'Ändringen sparad.' : 'Change saved.');
        await refresh();
      }
    } catch {
      setError(
        sv
          ? 'Åtgärden kunde inte utföras. Kontrollera vänstatus och försök senare.'
          : 'Action unavailable. Check friendship status and retry later.'
      );
    } finally {
      if (alive.current) setBusy(false);
    }
  }
  const relation = friends.find((r) => r.members.includes(selected || ''));
  return (
    <section className="experience-card min-w-0 scroll-mt-48 space-y-4">
      <FriendConnectCard
        uid={uid}
        target={target}
        onTarget={setTarget}
        busy={busy}
        onRequest={() =>
          void run('requestFriend', { friendUid: target.trim() })
        }
        onRefresh={() => void refresh()}
      />
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      {friends.map((r) => {
        const other = r.members.find((v) => v !== uid)!;
        return (
          <article className="experience-card space-y-2" key={r.id}>
            <h3 className="font-bold">{r.names[other] || 'Member'}</h3>
            <p className="text-xs break-all">
              {other} · {r.status}
            </p>
            <div className="flex flex-wrap gap-2">
              {r.status === 'pending' &&
                r.requestedBy !== uid &&
                !r.blockedBy.length && (
                  <>
                    <button
                      disabled={busy}
                      className="experience-button"
                      onClick={() =>
                        void run('respondFriend', {
                          friendUid: other,
                          accept: true,
                        })
                      }
                    >
                      {sv ? 'Acceptera' : 'Accept'}
                    </button>
                    <button
                      disabled={busy}
                      className="experience-button secondary"
                      onClick={() =>
                        void run('respondFriend', {
                          friendUid: other,
                          accept: false,
                        })
                      }
                    >
                      {sv ? 'Avböj' : 'Decline'}
                    </button>
                  </>
                )}
              <button
                className="experience-button secondary"
                onClick={() => setSelected(selected === other ? null : other)}
              >
                {sv ? 'Visa konversation' : 'View conversation'}
              </button>
              <button
                disabled={busy}
                className="experience-button secondary"
                onClick={() =>
                  void run('blockFriend', {
                    friendUid: other,
                    blocked: !r.blockedBy.includes(uid),
                  })
                }
              >
                {r.blockedBy.includes(uid)
                  ? sv
                    ? 'Avblockera'
                    : 'Unblock'
                  : sv
                    ? 'Blockera / avsluta vänskap'
                    : 'Block / end friendship'}
              </button>
            </div>
          </article>
        );
      })}
      {selected && relation && (
        <Conversation
          key={`${uid}:${selected}`}
          uid={uid}
          friendUid={selected}
          allowed={relation.status === 'accepted' && !relation.blockedBy.length}
          swedish={sv}
        />
      )}
    </section>
  );
}

export function FriendConnectCard({
  uid,
  target,
  onTarget,
  busy,
  onRequest,
  onRefresh,
  preview = false,
}: {
  uid: string;
  target: string;
  onTarget: (v: string) => void;
  busy: boolean;
  onRequest: () => void;
  onRefresh: () => void;
  preview?: boolean;
}) {
  const { locale } = useI18n(),
    sv = locale === 'sv';
  const [copied, setCopied] = useState('');
  return (
    <>
      <header className="flex items-start gap-3">
        <span className="rounded-xl bg-[var(--accent-soft)] p-2.5 text-[var(--accent-primary)]">
          <MessageCircle className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-xl font-bold">
            {sv ? 'Vänner och meddelanden' : 'Friends & messages'}
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {sv
              ? 'Har din vän redan ett konto? Använd medlems-ID. Ni kan skriva när vänskapen är accepterad.'
              : 'Does your friend already have an account? Connect by member ID. Messaging opens after friendship is accepted.'}
          </p>
        </div>
      </header>
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
        <p className="text-xs text-[var(--text-muted)]">
          {sv
            ? 'Ditt medlems-ID · dela privat'
            : 'Your member ID · share privately'}
        </p>
        <div className="mt-1 flex items-start gap-2">
          <code className="min-w-0 flex-1 break-all text-sm">{uid}</code>
          <button
            type="button"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg hover:bg-[var(--bg-subtle)]"
            disabled={preview}
            aria-label={sv ? 'Kopiera medlems-ID' : 'Copy member ID'}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(uid);
                setCopied(sv ? 'Kopierat' : 'Copied');
              } catch {
                setCopied(
                  sv ? 'Kopiera ID manuellt.' : 'Copy the ID manually.'
                );
              }
            }}
          >
            <Copy className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <p role="status" className="text-xs">
          {copied}
        </p>
      </div>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!busy && !preview) onRequest();
        }}
      >
        <label className="block text-sm font-medium">
          {sv ? 'Vännens medlems-ID' : 'Friend member ID'}
          <input
            className="experience-input"
            value={target}
            onChange={(e) => onTarget(e.target.value)}
            required
            maxLength={128}
            placeholder={sv ? 'Klistra in medlems-ID' : 'Paste member ID'}
            autoCapitalize="none"
            autoComplete="off"
            spellCheck={false}
          />
        </label>
        <button
          className="experience-button gap-2"
          disabled={busy || preview || !target.trim()}
        >
          <UserPlus className="h-4 w-4" aria-hidden="true" />
          {sv ? 'Skicka vänförfrågan' : 'Send friend request'}
        </button>
      </form>
      <button
        type="button"
        className="experience-button secondary gap-2"
        disabled={busy || preview}
        onClick={onRefresh}
      >
        <RefreshCw className="h-4 w-4" aria-hidden="true" />
        {sv ? 'Uppdatera vänner' : 'Refresh friends'}
      </button>
      {preview && (
        <p className="text-xs">
          {sv
            ? 'Exempel-ID, ingen kontakt eller begäran skapas.'
            : 'Example ID only; no contact or request is created.'}
        </p>
      )}
    </>
  );
}
