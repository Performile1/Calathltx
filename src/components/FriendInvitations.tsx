import { useEffect, useState, useRef } from 'react';
import { communityAction } from '../services/community';
import { DEFAULT_INVITATION_TEMPLATE } from '../utils/invitationTemplate';
// Shared shape only; do not import server implementation (node:crypto) into the client.
export type InviteTemplate = typeof DEFAULT_INVITATION_TEMPLATE;
export function InvitationCard({
  template,
  inviter,
  greeting,
}: {
  template: InviteTemplate;
  inviter: string;
  greeting: string;
}) {
  return (
    <article
      className="rounded-xl border p-5 space-y-3"
      style={{ borderTop: `6px solid ${template.accent}` }}
    >
      {template.imageUrl && (
        <img
          className="w-full max-h-64 object-contain"
          src={template.imageUrl}
          alt=""
        />
      )}
      <h3 className="text-xl font-bold">{template.title}</h3>
      <p>{inviter}</p>
      <p className="whitespace-pre-wrap">{template.body}</p>
      <p className="whitespace-pre-wrap">{greeting}</p>
      <span
        className="inline-block rounded px-4 py-2 text-black"
        style={{ backgroundColor: template.accent }}
      >
        {template.button}
      </span>
      <p className="text-xs">{template.footer}</p>
    </article>
  );
}
export function FriendInvitations() {
  const pendingInvite = useRef<{
    id: string;
    email: string;
    greeting: string;
  } | null>(null);
  const [email, setEmail] = useState(''),
    [greeting, setGreeting] = useState(''),
    [url, setUrl] = useState(''),
    [notice, setNotice] = useState(''),
    [busy, setBusy] = useState(false),
    [invites, setInvites] = useState<
      { id: string; email: string; status: string; mailState: string }[]
    >([]);
  return (
    <section className="mx-auto max-w-6xl p-4 space-y-4">
      <h2 className="text-2xl font-bold">Bjud in en vän / Invite a friend</h2>
      <p>
        Skapa en personlig inbjudan. Vännen behöver registrera eller logga in
        med den inbjudna, verifierade e-postadressen och acceptera. Inga pass
        eller streaks hittas på.
      </p>
      <form
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setNotice('');
          setUrl('');
          try {
            const pending =
              pendingInvite.current?.email === email &&
              pendingInvite.current?.greeting === greeting
                ? pendingInvite.current
                : {
                    id: `${crypto.randomUUID()}-${crypto.randomUUID()}`,
                    email,
                    greeting,
                  };
            pendingInvite.current = pending;
            const r = await communityAction<{
              url: string;
              mailQueued: boolean;
            }>('createFriendInvitation', { email, greeting, id: pending.id });
            setUrl(r.url);
            setNotice(
              r.mailQueued
                ? 'Mejlet är köat, inte bekräftat levererat. / Email queued; delivery not confirmed.'
                : 'Inbjudningslänk skapad. Mejltjänsten är inte aktiverad; dela länken själv. / Link created; email delivery is not enabled.'
            );
          } catch {
            setNotice(
              'Inbjudan misslyckades eller är obekräftad. Uppdatera listan innan du ändrar adress/text och försöker igen. / Creation failed or is unconfirmed; refresh invitations before changing and retrying.'
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        <label className="block">
          Vännens e-post / Friend email
          <input
            type="email"
            className="experience-input"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label className="block">
          Personlig hälsning / Personal message
          <textarea
            className="experience-input"
            maxLength={1000}
            rows={3}
            value={greeting}
            onChange={(e) => setGreeting(e.target.value)}
          />
        </label>
        <button className="experience-button" disabled={busy}>
          Skapa inbjudan / Create invitation
        </button>
      </form>
      <p role="status">{notice}</p>
      {url && (
        <div className="space-y-2">
          <label className="block">
            Inbjudningslänk / Invitation link
            <input readOnly className="experience-input" value={url} />
          </label>
          <button
            className="experience-button secondary"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(url);
                setNotice('Länk kopierad. / Link copied.');
              } catch {
                setNotice(
                  'Markera och kopiera länken manuellt. / Copy the link manually.'
                );
              }
            }}
          >
            Kopiera / Copy
          </button>
          <p className="text-xs">
            Länken visar inbjudan först för rätt verifierade e-postkonto. Dela
            den bara med avsedd mottagare. / Share only with the intended
            recipient.
          </p>
        </div>
      )}
      <button
        className="underline"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            const data = await communityAction<{ invites: typeof invites }>(
              'listFriendInvitations'
            );
            setInvites(data.invites);
          } catch {
            setNotice(
              'Kunde inte läsa inbjudningar. / Cannot load invitations.'
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        Uppdatera mina inbjudningar / Refresh invitations
      </button>
      {invites.map((i) => (
        <article className="border rounded p-3" key={i.id}>
          <p>
            {i.email} · {i.status}
          </p>
          <p className="text-sm">
            Mejlstatus:{' '}
            {i.mailState === 'SUCCESS'
              ? 'Leverantören bekräftade utskick (inte läsning) / Provider accepted'
              : i.mailState === 'NOT_QUEUED'
                ? 'Inte köat / Not queued'
                : i.mailState === 'ERROR'
                  ? 'Misslyckat / Failed'
                  : 'Köat eller bearbetas / Pending'}
          </p>
          {i.status === 'pending' && (
            <button
              className="underline"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await communityAction('cancelFriendInvitation', { id: i.id });
                  setNotice(
                    'Inbjudan avbruten; ett redan köat mejl kan fortfarande skickas men länken går inte att acceptera. / Cancelled; queued email may still send but cannot be accepted.'
                  );
                  setInvites((old) =>
                    old.map((v) =>
                      v.id === i.id ? { ...v, status: 'cancelled' } : v
                    )
                  );
                } catch {
                  setNotice('Kunde inte avbryta. / Cannot cancel.');
                } finally {
                  setBusy(false);
                }
              }}
            >
              Avbryt / Cancel
            </button>
          )}
        </article>
      ))}
    </section>
  );
}
export function AcceptFriendInvitation({ id }: { id: string }) {
  const [invite, setInvite] = useState<{
      template: InviteTemplate;
      inviterName: string;
      greeting: string;
    } | null>(null),
    [notice, setNotice] = useState(''),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    communityAction<typeof invite>('inspectFriendInvitation', { id })
      .then((r) => {
        if (active) setInvite(r);
      })
      .catch(() => {
        if (active)
          setNotice(
            'Inbjudan är inte tillgänglig för detta konto. Kontrollera mottagaradress och giltighet. / Invitation unavailable for this account.'
          );
      });
    return () => {
      active = false;
    };
  }, [id]);
  return (
    <section className="max-w-2xl mx-auto p-4 space-y-3">
      <h2 className="text-2xl font-bold">Väninbjudan / Friend invitation</h2>
      {invite && (
        <>
          <InvitationCard
            template={invite.template}
            inviter={invite.inviterName}
            greeting={invite.greeting}
          />
          <button
            className="experience-button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await communityAction('acceptFriendInvitation', { id });
                setNotice(
                  'Vänskap accepterad. Öppna Meddelanden. / Friendship accepted. Open Messages.'
                );
                setInvite(null);
              } catch {
                setNotice('Kunde inte acceptera. / Cannot accept invitation.');
              } finally {
                setBusy(false);
              }
            }}
          >
            {invite.template.button}
          </button>
        </>
      )}
      <p role="status">
        {notice || (!invite ? 'Läser inbjudan… / Loading invitation…' : '')}
      </p>
    </section>
  );
}
