import {AdminWellnessReview} from './AdminWellnessReview';
import {AdminFriendReview} from './AdminFriendReview';
import { useState } from 'react';
import { communityAction } from '../services/community';
import { resetMemberPassword } from '../services/memberAuth';
import {
  readMember,
  hydratePhotos,
  type MemberState,
} from '../services/memberPrivate';
interface Member {
  uid: string;
  email: string;
  displayName: string;
  emailVerified: boolean;
  disabled: boolean;
  providers: string[];
}
export function AdminRealMembers() {
  const [members, setMembers] = useState<Member[]>([]),
    [token, setToken] = useState<string | null>(null),
    [email, setEmail] = useState(''),
    [name, setName] = useState(''),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(''),
    [profileDraft, setProfileDraft] = useState(''),
    [selected, setSelected] = useState<{
      uid: string;
      state: MemberState;
      stats: Record<string, unknown>;
      revision: number;
    } | null>(null);
  async function perform(work: () => Promise<void>) {
    setBusy(true);
    setNotice('');
    try {
      await work();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : 'Request failed');
    } finally {
      setBusy(false);
    }
  }
  async function list(more = false) {
    const page = await communityAction<{
      members: Member[];
      nextPageToken: string | null;
    }>('listRealMembers', more ? { pageToken: token } : {});
    setMembers((v) => (more ? [...v, ...page.members] : page.members));
    setToken(page.nextPageToken);
  }
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-bold">Riktiga medlemmar / Real members</h2>
      <p>
        Firebase-konton, inte lokala exempel. Åtkomst och adminåtgärder loggas.
        Skapa konto utan delat lösenord; medlemmen väljer själv via
        återställningsmejlet. Befintliga konton skrivs inte över. / Firebase
        accounts, not local examples; access and actions are audited.
      </p>
      <form
        className="experience-card space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          void perform(async () => {
            const created = await communityAction<{
              uid: string;
              existing: boolean;
            }>('createRealMember', { email, displayName: name });
            setNotice(
              `${created.existing ? 'Befintligt konto / Existing account' : 'Konto skapat / Account created'}: ${created.uid}. Skicka sedan lösenordslänk, eller be medlemmen logga in med Google.`
            );
            await list();
          });
        }}
      >
        <input
          className="experience-input"
          aria-label="Member name"
          placeholder="Namn / Name"
          required
          maxLength={120}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <input
          className="experience-input"
          aria-label="Member email"
          placeholder="E-post / Email"
          required
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <button className="experience-button" disabled={busy}>
          Skapa riktigt konto / Create account
        </button>
      </form>
      <button
        type="button"
        className="experience-button secondary"
        disabled={busy}
        onClick={() => void perform(() => list())}
      >
        Uppdatera medlemslista / Refresh members
      </button>
      <p role="status" className="break-words">
        {notice}
      </p>
      {members.map((m) => (
        <article className="experience-card space-y-2" key={m.uid}>
          <h3 className="font-bold">{m.displayName || m.email}</h3>
          <p className="break-all">
            {m.email} · {m.uid}
          </p>
          <p>
            {m.emailVerified
              ? 'Verifierad / Verified'
              : 'E-post ej verifierad / Unverified'}{' '}
            · {m.disabled ? 'Avstängd / Disabled' : 'Aktiv / Active'}
          </p>
          <div className="flex gap-2 flex-wrap">
            <button
              disabled={busy}
              className="experience-button secondary"
              onClick={() =>
                void perform(async () => {
                  setSelected(null);
                  const data = await readMember(m.uid);
                  const state = await hydratePhotos(data.state);
                  setProfileDraft(JSON.stringify(state.profile, null, 2));
                  setSelected({
                    uid: m.uid,
                    state,
                    stats: data.gamification,
                    revision: data.revision,
                  });
                })
              }
            >
              Visa privat data / Inspect private data
            </button>
            <button
              disabled={busy || !m.email}
              className="experience-button secondary"
              onClick={() =>
                void perform(async () => {
                  await communityAction('recordMemberAdminAction', {
                    uid: m.uid,
                    kind: 'password-reset-requested',
                  });
                  await resetMemberPassword(m.email);
                  setNotice(
                    'Lösenordsmejl begärt; kontrollera mottagarens inkorg. / Password email requested; delivery not independently confirmed.'
                  );
                })
              }
            >
              Skicka lösenordslänk / Send password link
            </button>
            <button
              disabled={busy || m.email === 'wigrund81@gmail.com'}
              className="experience-button secondary"
              onClick={() =>
                void perform(async () => {
                  await communityAction('setRealMember', {
                    uid: m.uid,
                    disabled: !m.disabled,
                  });
                  await list();
                })
              }
            >
              {m.disabled ? 'Aktivera / Enable' : 'Stäng av / Disable'}
            </button>
          </div>
        </article>
      ))}
      {token && (
        <button
          disabled={busy}
          className="experience-button secondary"
          onClick={() => void perform(() => list(true))}
        >
          Nästa sida / Next page
        </button>
      )}
      {selected && (
        <section className="experience-card">
          <h3 className="font-bold break-all">
            Privat medlemsdata: {selected.uid}
          </h3>
          <button className="underline" onClick={() => setSelected(null)}>
            Stäng uppgifter / Close data
          </button>
          <form
            className="my-3 space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              void perform(async () => {
                const result = await communityAction<{
                  revision: number;
                  gamification: Record<string, unknown>;
                }>('saveMemberData', {
                  uid: selected.uid,
                  revision: selected.revision,
                  state: {
                    ...selected.state,
                    profile: JSON.parse(profileDraft),
                    photos: selected.state.photos.map((p) => ({
                      ...p,
                      downloadUrl: '',
                    })),
                  },
                });
                setSelected({
                  ...selected,
                  state: {
                    ...selected.state,
                    profile: JSON.parse(profileDraft),
                  },
                  revision: result.revision,
                  stats: result.gamification,
                });
                setNotice(
                  'Medlemsdata sparad och adminändringen loggad. / Member data saved and audited.'
                );
              });
            }}
          >
            <label className="block">
              Profil och skadeanteckningar / Profile and injury notes
              <textarea
                className="experience-input font-mono text-xs"
                rows={12}
                value={profileDraft}
                onChange={(e) => setProfileDraft(e.target.value)}
              />
            </label>
            <button disabled={busy} className="experience-button">
              Spara medlemsprofil / Save member profile
            </button>
          </form>
          <p>
            Serverberäknad XP, streak och prestationer från självrapporterad
            aktivitet; inga partnerpoäng.
          </p>
          <pre className="text-xs whitespace-pre-wrap break-all">
            {JSON.stringify(
              {
                ...selected.state,
                photos: selected.state.photos.map(({ downloadUrl, ...p }) => p),
                gamification: selected.stats,
              },
              null,
              2
            )}
          </pre>
          <div className="grid gap-3 sm:grid-cols-3">
            {selected.state.photos.map((p) => (
              <figure key={p.id}>
                <img src={p.downloadUrl} alt={p.caption || p.category} />
                <figcaption>
                  {p.date} · {p.caption}
                </figcaption>
              </figure>
            ))}
          </div>
          <AdminWellnessReview key={`wellness:${selected.uid}`} uid={selected.uid}/>
          <AdminFriendReview key={selected.uid} memberUid={selected.uid}/>
          <p>
            Rikta notiser i fliken Notifications & coupons genom att ange detta
            UID som mottagare.
          </p>
        </section>
      )}
    </section>
  );
}
export function AdminMemberAudit() {
  const [entries, setEntries] = useState<unknown[]>([]),
    [error, setError] = useState('');
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-bold">
        Serverlogg för adminåtkomst / Server admin audit
      </h2>
      <button
        className="experience-button"
        onClick={async () => {
          try {
            const data = await communityAction<{ entries: unknown[] }>(
              'listMemberAudit'
            );
            setEntries(data.entries);
            setError('');
          } catch {
            setError(
              'Audit log unavailable; check owner access and backend deployment.'
            );
          }
        }}
      >
        Läs senaste 100 / Load latest 100
      </button>
      {error && <p role="alert">{error}</p>}
      <pre className="text-xs whitespace-pre-wrap break-all">
        {JSON.stringify(entries, null, 2)}
      </pre>
    </section>
  );
}
