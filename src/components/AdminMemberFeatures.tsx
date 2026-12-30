import { useEffect, useState } from 'react';
import { communityAction } from '../services/community';
import { FEATURE_DEFAULTS } from '../../functions/wellnessDomain';
export function AdminMemberFeatures({
  onDirtyChange,
}: {
  onDirtyChange: (dirty: boolean) => void;
}) {
  const [draft, setDraft] = useState<typeof FEATURE_DEFAULTS | null>(null),
    [base, setBase] = useState(''),
    [busy, setBusy] = useState(false),
    [status, setStatus] = useState(''),
    [families, setFamilies] = useState<any[]>([]),
    [cursor, setCursor] = useState<string | null>(null),
    [first, setFirst] = useState(false),
    [requests, setRequests] = useState<any[]>([]);
  useEffect(() => {
    let alive = true;
    communityAction<typeof FEATURE_DEFAULTS>('featureSettings')
      .then((s) => {
        if (alive) {
          setDraft(s);
          setBase(JSON.stringify(s));
        }
      })
      .catch((e) => {
        if (alive) setStatus(e.message);
      });
    return () => {
      alive = false;
    };
  }, []);
  const dirty = !!draft && JSON.stringify(draft) !== base;
  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);
  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => {
      if (dirty || busy) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [dirty, busy]);
  if (!draft)
    return (
      <section className="experience-card">
        <h2>Familj och assistent / Family & coach</h2>
        <p role="status">{status || 'Laddar / Loading…'}</p>
      </section>
    );
  const f = draft.family,
    c = draft.coach;
  async function list(more = false) {
    setBusy(true);
    setStatus('');
    try {
      const r = await communityAction<{ items: any[]; cursor: string | null }>(
        'listFamilies',
        { cursor: more ? cursor : null }
      );
      setFamilies((old) => (more ? [...old, ...r.items] : r.items));
      setCursor(r.cursor);
      setFirst(true);
    } catch (e) {
      setStatus(e instanceof Error ? e.message : 'Load failed');
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="experience-card mt-6 space-y-5">
      <h2 className="text-2xl font-bold">
        Familj och träningsassistent / Family & coach
      </h2>
      <p>
        Endast verifierad Google-ägare. Familjebetalaren får inte privat data
        från andra vuxna. Betalning, e-post och AI är separata tjänster;
        inställningar skapar inte leverantörsavtal.
      </p>
      <form
        className="space-y-5"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setStatus('');
          try {
            const d = await communityAction<typeof FEATURE_DEFAULTS>(
              'saveFeatureSettings',
              draft
            );
            setDraft(d);
            setBase(JSON.stringify(d));
            setStatus('Inställningar sparade på servern.');
          } catch (e) {
            setStatus(
              e instanceof Error ? e.message : 'Save failed; draft retained'
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        <fieldset disabled={busy} className="space-y-3">
          <legend className="font-bold">
            Familjemedlemskap (endast vuxna) / Adults only
          </legend>
          <label className="flex gap-2">
            <input
              type="checkbox"
              checked={f.enabled}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  family: { ...f, enabled: e.target.checked },
                })
              }
            />
            Aktivera familjeförfrågningar / Enable family requests
          </label>
          <div className="grid gap-3 sm:grid-cols-3">
            <label>
              Antal platser (inkl. betalaren)
              <input
                className="experience-input"
                type="number"
                min={2}
                max={6}
                required
                value={f.seats}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    family: { ...f, seats: Number(e.target.value) },
                  })
                }
              />
            </label>
            <label>
              Plan
              <select
                className="experience-input"
                value={f.plan}
                onChange={(e) =>
                  setDraft({ ...draft, family: { ...f, plan: e.target.value } })
                }
              >
                <option value="basic">Basic</option>
                <option value="pro">Pro</option>
              </select>
            </label>
            <label>
              Valuta
              <input
                className="experience-input"
                maxLength={3}
                required
                value={f.currency}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    family: { ...f, currency: e.target.value.toUpperCase() },
                  })
                }
              />
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {(['monthlyMinor', 'yearlyMinor'] as const).map((key) => (
              <label key={key}>
                {key === 'monthlyMinor'
                  ? 'Månadspris i öre/cent'
                  : 'Årspris i öre/cent'}
                <input
                  className="experience-input"
                  type="number"
                  required
                  min={0}
                  max={10000000}
                  value={f[key]}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      family: { ...f, [key]: Number(e.target.value) },
                    })
                  }
                />
              </label>
            ))}
          </div>
          <label className="block">
            Familjevillkor
            <textarea
              className="experience-input"
              maxLength={3000}
              value={f.terms}
              onChange={(e) =>
                setDraft({ ...draft, family: { ...f, terms: e.target.value } })
              }
            />
          </label>
          <label className="block">
            Extern kassalänk för familjeprodukten (valfri)
            <input
              className="experience-input"
              type="url"
              value={f.checkoutUrl}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  family: { ...f, checkoutUrl: e.target.value },
                })
              }
            />
          </label>
          <p className="text-xs">
            Skapa rätt familjeprodukt och pris hos betalningsleverantören först.
            Kundens länkbesök aktiverar ingen plan; granska betalningsreferens
            och giltighet separat. Gamla avtal får inte nya villkor automatiskt.
          </p>
        </fieldset>
        <fieldset disabled={busy} className="space-y-3">
          <legend className="font-bold">
            Vercel-träningsassistent / Coach
          </legend>
          <label className="flex gap-2">
            <input
              type="checkbox"
              checked={c.enabled}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  coach: { ...c, enabled: e.target.checked },
                })
              }
            />
            Aktivera efter integritets- och kostnadsgranskning
          </label>
          <div className="grid gap-3 sm:grid-cols-3">
            <label>
              Frågor per medlem/dag
              <input
                className="experience-input"
                type="number"
                min={1}
                max={50}
                required
                value={c.dailyLimit}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    coach: { ...c, dailyLimit: Number(e.target.value) },
                  })
                }
              />
            </label>
            <label>
              Totalt per UTC-dag
              <input
                className="experience-input"
                type="number"
                min={1}
                max={2000}
                required
                value={c.globalDailyLimit}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    coach: { ...c, globalDailyLimit: Number(e.target.value) },
                  })
                }
              />
            </label>
            <label>
              Godkänd modell
              <select
                className="experience-input"
                value={c.model}
                onChange={(e) =>
                  setDraft({ ...draft, coach: { ...c, model: e.target.value } })
                }
              >
                <option value="google/gemini-2.5-flash-lite">
                  Gemini 2.5 Flash Lite
                </option>
                <option value="openai/gpt-4.1-mini">GPT 4.1 mini</option>
              </select>
            </label>
          </div>
          <p>
            Servervariabeln COACH_RUNTIME_ENABLED=true och AI Gateway/OIDC krävs
            på Vercel. Ingen nyckel i CMS eller VITE-variabler. Begäranden
            reserverar dagskvot även om modellen misslyckas. Gränserna är antal
            anrop, inte ett exakt valutabudgettak. Chatten har inga skrivverktyg
            och inga bakgrundsutskick.
          </p>
        </fieldset>
        <button className="experience-button" disabled={busy || !dirty}>
          Spara familje- och assistentinställningar
        </button>
      </form>
      <h3 className="font-bold">
        Bekräfta familjebetalning / Review family entitlements
      </h3>
      <p>
        Kontrollera betalningen externt först. Detta ger platser men tar inte
        betalt, förnyar inte och ändrar inte leverantörens fakturering.
        Återbetalning, uppsägning och utgång måste följas upp.
      </p>
      <button
        className="experience-button secondary"
        disabled={busy}
        onClick={() => void list()}
      >
        Läs familjer / Refresh families
      </button>
      {families.map((family) => (
        <FamilyReview
          key={`${family.id}:${family.revision}`}
          family={family}
          disabled={busy}
          onDone={() => void list()}
        />
      ))}
      {first && !families.length && <p>Inga familjer registrerade.</p>}
      {cursor && (
        <button
          className="underline"
          disabled={busy}
          onClick={() => void list(true)}
        >
          Visa fler
        </button>
      )}
      <h3 className="font-bold">Raderingsbegäranden / Deletion requests</h3>
      <button
        type="button"
        className="underline"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            const d = await communityAction<{ items: any[] }>(
              'listPrivacyRequests'
            );
            setRequests(d.items);
            setStatus(
              'Första 100 begäranden laddade. Handlägg hela registerbegäran i Firebase; ingen automatisk radering.'
            );
          } catch (e) {
            setStatus(e instanceof Error ? e.message : 'Request list failed');
          } finally {
            setBusy(false);
          }
        }}
      >
        Läs begäranden / Load requests
      </button>
      <ul>
        {requests.map((r) => (
          <li key={r.uid}>
            {r.uid} · {r.status} · {new Date(r.at).toLocaleDateString()}
          </li>
        ))}
      </ul>
      <p role="status">{status}</p>
    </section>
  );
}
function FamilyReview({
  family,
  disabled,
  onDone,
}: {
  family: any;
  disabled: boolean;
  onDone: () => void;
}) {
  const [plan, setPlan] = useState(family.plan),
    [seats, setSeats] = useState(family.seats),
    [until, setUntil] = useState(
      family.paidUntil
        ? new Date(family.paidUntil).toISOString().slice(0, 10)
        : ''
    ),
    [reference, setReference] = useState(''),
    [active, setActive] = useState(family.status === 'active'),
    [confirmed, setConfirmed] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  return (
    <form
      className="border rounded p-3 space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        try {
          await communityAction('activateFamily', {
            familyId: family.id,
            revision: family.revision || 0,
            plan,
            seats,
            paidUntil: until + 'T23:59:59.999Z',
            paymentReference: reference,
            active,
            confirmed,
          });
          onDone();
        } catch (e) {
          setError(e instanceof Error ? e.message : 'Family save failed');
        } finally {
          setBusy(false);
        }
      }}
    >
      <p className="break-all">
        Familj: {family.id} · {family.status} · {family.members.length} platser
        använda
      </p>
      <fieldset
        disabled={disabled || busy}
        className="grid sm:grid-cols-2 gap-3"
      >
        <label>
          Plan
          <select
            className="experience-input"
            value={plan}
            onChange={(e) => setPlan(e.target.value)}
          >
            <option value="basic">Basic</option>
            <option value="pro">Pro</option>
          </select>
        </label>
        <label>
          Platser
          <input
            className="experience-input"
            type="number"
            min={2}
            max={6}
            value={seats}
            onChange={(e) => setSeats(Number(e.target.value))}
          />
        </label>
        <label>
          Betald giltighet till
          <input
            className="experience-input"
            type="date"
            required
            value={until}
            onChange={(e) => setUntil(e.target.value)}
          />
        </label>
        <label>
          Betalnings-/beslutsreferens
          <input
            className="experience-input"
            required
            maxLength={200}
            value={reference}
            onChange={(e) => setReference(e.target.value)}
          />
        </label>
        <label>
          <input
            type="checkbox"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
          />
          Aktiv (avmarkera för att spärra)
        </label>
        <label>
          <input
            type="checkbox"
            required
            checked={confirmed}
            onChange={(e) => setConfirmed(e.target.checked)}
          />
          Jag har granskat betalningen/beslutet
        </label>
        <button className="experience-button" disabled={!confirmed}>
          Spara loggad behörighet
        </button>
      </fieldset>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
