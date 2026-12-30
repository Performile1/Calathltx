import { useEffect, useState } from 'react';
import { auth } from '../firebase';
import { communityAction } from '../services/community';
export function FamilyMembership() {
  const [data, setData] = useState<any>(null),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [email, setEmail] = useState(''),
    [adult, setAdult] = useState(false),
    [notice, setNotice] = useState('');
  async function load() {
    setError('');
    try {
      setData(await communityAction('familyStatus'));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Family lookup failed');
    }
  }
  useEffect(() => {
    let alive = true;
    communityAction('familyStatus')
      .then((d) => {
        if (alive) setData(d);
      })
      .catch((e) => {
        if (alive) setError(e.message);
      });
    return () => {
      alive = false;
    };
  }, []);
  async function act(action: string, payload: object) {
    setBusy(true);
    setError('');
    try {
      await communityAction(action, payload);
      setNotice(
        action === 'inviteFamily'
          ? 'Inbjudan skapad i mottagarens konto. Inget mejl skickat. / In-app invitation created, no email sent.'
          : 'Sparat på servern / Saved on server'
      );
      await load();
      window.dispatchEvent(new Event('family-membership-changed'));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Family action failed');
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      id="family-membership"
      className="experience-card space-y-4 scroll-mt-48"
    >
      <h2 className="text-2xl font-bold">
        Familjemedlemskap / Family membership
      </h2>
      {error && <p role="alert">{error}</p>}
      <button className="underline" disabled={busy} onClick={() => void load()}>
        Uppdatera / Refresh
      </button>
      {data && (
        <>
          <p>
            Egna konton och privat data. Familjeägaren ser endast platser och
            medlems-ID, inte andra vuxnas vikt, bilder eller meddelanden. /
            Separate private accounts. Adults only.
          </p>
          <p>
            {data.config.seats} platser · {data.config.plan} ·{' '}
            {(data.config.monthlyMinor / 100).toFixed(2)} {data.config.currency}
            /månad · {(data.config.yearlyMinor / 100).toFixed(2)}{' '}
            {data.config.currency}/år
          </p>
          <p className="whitespace-pre-wrap">{data.config.terms}</p>
          <label className="flex gap-2">
            <input
              type="checkbox"
              checked={adult}
              onChange={(e) => setAdult(e.target.checked)}
            />
            Jag är 18 år eller äldre / I am 18 or older
          </label>
          {!data.family && (
            <button
              className="experience-button"
              disabled={busy || !adult || !data.config.enabled}
              onClick={() => void act('createFamily', { adult })}
            >
              Begär familjemedlemskap / Request family membership
            </button>
          )}
          {!data.config.enabled && (
            <p>Familjemedlemskap är inte aktiverat ännu.</p>
          )}
          {data.family && (
            <>
              <p>
                Status: {data.family.status} · {data.family.members.length}/
                {data.family.seats} platser ·{' '}
                {data.family.active
                  ? 'Aktivt / Active'
                  : 'Ej aktiverat / Not active'}
              </p>
              {!data.family.active && (
                <p>
                  Aktivering kräver bekräftad betalning och ägarens granskning.
                  En begäran ändrar inte din nuvarande plan eller fakturering.
                </p>
              )}
              {data.config.checkoutUrl && !data.family.active && (
                <a
                  className="underline"
                  href={data.config.checkoutUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  Extern familjekassa / External family checkout
                </a>
              )}
              {data.family.ownerId === auth.currentUser?.uid && (
                <div className="flex flex-wrap gap-2">
                  <label>
                    Inbjudans e-post / Invite email
                    <input
                      className="experience-input"
                      type="email"
                      value={email}
                      maxLength={200}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </label>
                  <button
                    className="experience-button secondary"
                    disabled={busy || !data.family.active || !email}
                    onClick={() => void act('inviteFamily', { email })}
                  >
                    Bjud in i appen / Invite in app
                  </button>
                </div>
              )}
              <ul>
                {data.family.members.map((id: string) => (
                  <li className="break-all" key={id}>
                    {id === auth.currentUser?.uid ? 'Du / You' : id}
                    {id !== data.family.ownerId &&
                      (data.family.ownerId === auth.currentUser?.uid ||
                        id === auth.currentUser?.uid) && (
                        <button
                          className="underline ml-3"
                          disabled={busy}
                          onClick={() => {
                            if (
                              confirm(
                                'Avsluta platsen? Privata data behålls. / Remove seat? Private data stays.'
                              )
                            )
                              void act('removeFamilyMember', { memberUid: id });
                          }}
                        >
                          Ta bort plats / Leave seat
                        </button>
                      )}
                  </li>
                ))}
              </ul>
            </>
          )}
          {data.invitations.map((i: any) => (
            <div className="border p-3" key={i.id}>
              <p>Familjeinbjudan från / From: {i.ownerName}</p>
              <button
                className="experience-button"
                disabled={busy || !adult || !!data.family}
                onClick={() =>
                  void act('acceptFamily', { invitationId: i.id, adult })
                }
              >
                Acceptera / Accept
              </button>
            </div>
          ))}
        </>
      )}
      <p role="status">{notice}</p>
    </section>
  );
}
