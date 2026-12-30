import { useEffect, useState } from 'react';
import { communityAction } from '../services/community';
import { useCommunity } from '../context/CommunityContext';
import { CmsImageUpload } from './CmsImageUpload';
import { MemberOfferCard } from './MemberOffer';
import type { MemberOffer, BillingPolicy } from '../utils/commercePolicy';
interface Settings {
  offer: MemberOffer;
  policy: BillingPolicy;
}
export function AdminCommerce({
  onDirtyChange,
}: {
  onDirtyChange: (dirty: boolean) => void;
}) {
  const { settings } = useCommunity();
  const [draft, setDraft] = useState<Settings | null>(null),
    [baseline, setBaseline] = useState(''),
    [notice, setNotice] = useState(''),
    [busy, setBusy] = useState(false),
    [uploading, setUploading] = useState(false),
    [retire, setRetire] = useState('');
  useEffect(() => {
    let active = true;
    communityAction<Settings>('getCommerceSettings')
      .then((data) => {
        if (active) {
          setDraft(data);
          setBaseline(JSON.stringify(data));
        }
      })
      .catch(() => {
        if (active)
          setNotice(
            'Kunde inte läsa inställningar. Uppdaterad community krävs. / Backend activation required.'
          );
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    const dirty =
      !!draft &&
      (JSON.stringify(draft) !== baseline || !!retire || busy || uploading);
    onDirtyChange(dirty);
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    if (dirty) window.addEventListener('beforeunload', warn);
    return () => {
      onDirtyChange(false);
      window.removeEventListener('beforeunload', warn);
    };
  }, [draft, baseline, retire, busy, uploading, onDirtyChange]);
  if (!draft)
    return (
      <p role="status">
        {notice || 'Läser kampanj- och betalningsinställningar… / Loading…'}
      </p>
    );
  const offer = draft.offer,
    policy = draft.policy;
  const o = (patch: Partial<MemberOffer>) =>
      setDraft((d) => (d ? { ...d, offer: { ...d.offer, ...patch } } : d)),
    p = (patch: Partial<BillingPolicy>) =>
      setDraft((d) => (d ? { ...d, policy: { ...d.policy, ...patch } } : d));
  return (
    <section className="experience-card mt-6 space-y-5">
      <h2 className="text-2xl font-bold">
        Calathltx-kampanj och betalningspolicy / Campaign & billing policy
      </h2>
      <p>
        Inställningar för planering, inte en aktiverad betalningsintegration.
        Inga avgifter, bankmedgivanden eller friskvårdskvitton skapas av detta
        formulär. / Preferences do not initiate charges, bank mandates or issue
        receipts.
      </p>
      <form
        className="space-y-5"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          try {
            const saved = await communityAction<Settings>(
              'saveCommerceSettings',
              { ...draft, retirePartnerOfferId: retire }
            );
            setDraft({ offer: saved.offer, policy: saved.policy });
            setBaseline(
              JSON.stringify({ offer: saved.offer, policy: saved.policy })
            );
            setRetire('');
            setNotice(
              'Inställningar sparade. Ingen betalning eller leverans utförd. / Settings saved; no payment/shipment performed.'
            );
          } catch (e) {
            setNotice(e instanceof Error ? e.message : 'Save failed');
          } finally {
            setBusy(false);
          }
        }}
      >
        <fieldset disabled={busy} className="space-y-3">
          <legend className="text-xl font-bold">
            Träningsmatta / Workout mat
          </legend>
          <label className="flex gap-2">
            <input
              type="checkbox"
              checked={offer.enabled}
              onChange={(e) => o({ enabled: e.target.checked })}
            />
            Publicera fullbredds-CTA på startsidan och Dashboard / Publish CTA
          </label>
          <label className="flex gap-2">
            <input
              type="checkbox"
              checked={offer.requiresPaid}
              onChange={(e) => o({ requiresPaid: e.target.checked })}
            />
            Betalt medlemskap krävs (standard) / Paid membership required
          </label>
          <div className="flex gap-4">
            {(['basic', 'pro'] as const).map((plan) => (
              <label key={plan}>
                <input
                  type="checkbox"
                  checked={offer.plans.includes(plan)}
                  onChange={(e) =>
                    o({
                      plans: e.target.checked
                        ? [...offer.plans, plan]
                        : offer.plans.filter((v) => v !== plan),
                    })
                  }
                />
                {plan}
              </label>
            ))}
          </div>
          {(
            [
              'title',
              'body',
              'button',
              'imageUrl',
              'terms',
              'shippingTerms',
            ] as const
          ).map((key) => (
            <label className="block" key={key}>
              {key}
              <textarea
                className="experience-input"
                value={offer[key]}
                onChange={(e) => o({ [key]: e.target.value })}
                required={key === 'title' || key === 'button'}
              />
            </label>
          ))}
          <CmsImageUpload
            onBusy={setUploading}
            label="Ladda upp kampanjbild / Upload campaign image"
            onUploaded={(url) => o({ imageUrl: url })}
          />
          <div className="grid gap-3 sm:grid-cols-3">
            <label>
              Start
              <input
                className="experience-input"
                type="date"
                value={offer.startsAt}
                required
                onChange={(e) => o({ startsAt: e.target.value })}
              />
            </label>
            <label>
              Slut / End
              <input
                className="experience-input"
                type="date"
                value={offer.endsAt}
                required
                onChange={(e) => o({ endsAt: e.target.value })}
              />
            </label>
            <label>
              Lager (manuellt) / Stock
              <input
                className="experience-input"
                type="number"
                min={0}
                max={100000}
                value={offer.stock}
                onChange={(e) => o({ stock: Number(e.target.value) })}
              />
            </label>
          </div>
          <label>
            <input
              type="checkbox"
              checked={offer.shippingIncluded}
              onChange={(e) => o({ shippingIncluded: e.target.checked })}
            />
            Frakt ingår / Shipping included
          </label>
          <label className="block">
            Avaktivera gammalt partnererbjudande vid sparning (valfritt) /
            Retire old partner offer
            <select
              className="experience-input"
              value={retire}
              onChange={(e) => setRetire(e.target.value)}
            >
              <option value="">Inget / None</option>
              {settings.offers.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.partner}: {v.title}
                </option>
              ))}
            </select>
          </label>
          <p className="text-xs">
            Endast valt erbjudande avaktiveras. Villkor, lager, betald
            behörighet och adress granskas manuellt innan mattan bekräftas.
            Ingen poänginlösen eller automatisk frakt. Inkludera inte utrustning
            som friskvårdsaktivitet på kvitto.
          </p>
        </fieldset>
        <fieldset disabled={busy} className="space-y-3">
          <legend className="text-xl font-bold">
            Påminnelse, faktura, autogiro och friskvård / Billing preferences
          </legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <label>
              Valuta / Currency
              <input
                className="experience-input"
                value={policy.currency}
                maxLength={3}
                onChange={(e) => p({ currency: e.target.value.toUpperCase() })}
              />
            </label>
            <label>
              Påminnelseavgift (öre/cent) / Minor units
              <input
                className="experience-input"
                type="number"
                min={0}
                max={1000000}
                value={policy.reminderFeeMinor}
                onChange={(e) =>
                  p({ reminderFeeMinor: Number(e.target.value) })
                }
              />
            </label>
            <label>
              Dagar / Days
              <input
                className="experience-input"
                type="number"
                min={1}
                max={365}
                value={policy.reminderAfterDays}
                onChange={(e) =>
                  p({ reminderAfterDays: Number(e.target.value) })
                }
              />
            </label>
          </div>
          <label className="flex gap-2">
            <input
              type="checkbox"
              checked={policy.reminderFeeEnabled}
              onChange={(e) => p({ reminderFeeEnabled: e.target.checked })}
            />
            Förbered påminnelseavgift enligt granskade villkor (debiteras inte
            automatiskt)
          </label>
          <label className="block">
            Granskade avgiftsvillkor / Reviewed fee terms
            <textarea
              className="experience-input"
              value={policy.reminderTerms}
              onChange={(e) => p({ reminderTerms: e.target.value })}
            />
          </label>
          {(
            [
              'invoiceRequested',
              'directDebitRequested',
              'wellnessReceiptRequested',
            ] as const
          ).map((key) => (
            <label className="flex gap-2" key={key}>
              <input
                type="checkbox"
                checked={policy[key]}
                onChange={(e) => p({ [key]: e.target.checked })}
              />
              {key === 'invoiceRequested'
                ? 'Planera faktura / Invoice'
                : key === 'directDebitRequested'
                  ? 'Planera autogiro / Direct debit'
                  : 'Planera friskvårdsunderlag / Wellness receipts'}
            </label>
          ))}
          {(
            [
              'businessName',
              'organisationNumber',
              'supportEmail',
              'wellnessInstructions',
            ] as const
          ).map((key) => (
            <label className="block" key={key}>
              {key}
              <input
                className="experience-input"
                value={policy[key]}
                onChange={(e) => p({ [key]: e.target.value })}
              />
            </label>
          ))}
          <p className="text-sm">
            Påminnelseavgift kräver tillämpliga avtal och rättslig granskning;
            ingen standardavgift antas. Autogiro kräver
            bank-/leverantörsmedgivande. Faktura och kvitto ska komma från
            bekräftade betalningsuppgifter. Friskvårdsbidrag beslutas av
            arbetsgivaren; utrustning är inte en separat godkänd aktivitet.
          </p>
          <h3 className="font-bold">
            Förmånsleverantörer – planerade / Benefit provider planning
          </h3>
          {policy.providers.map((v, i) => (
            <div
              className="grid gap-2 sm:grid-cols-4 border rounded p-3"
              key={v.id}
            >
              <label>
                Namn / Name
                <input
                  className="experience-input"
                  value={v.name}
                  onChange={(e) =>
                    p({
                      providers: policy.providers.map((x, j) =>
                        j === i ? { ...x, name: e.target.value } : x
                      ),
                    })
                  }
                />
              </label>
              <label>
                Land / Country
                <input
                  className="experience-input"
                  value={v.country}
                  onChange={(e) =>
                    p({
                      providers: policy.providers.map((x, j) =>
                        j === i ? { ...x, country: e.target.value } : x
                      ),
                    })
                  }
                />
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={v.requested}
                  onChange={(e) =>
                    p({
                      providers: policy.providers.map((x, j) =>
                        j === i ? { ...x, requested: e.target.checked } : x
                      ),
                    })
                  }
                />
                Önskad / Requested
              </label>
              <button
                className="underline"
                type="button"
                onClick={() =>
                  p({ providers: policy.providers.filter((_, j) => j !== i) })
                }
              >
                Ta bort / Remove
              </button>
            </div>
          ))}
          <button
            type="button"
            className="experience-button secondary"
            disabled={policy.providers.length >= 20}
            onClick={() =>
              p({
                providers: [
                  ...policy.providers,
                  {
                    id: crypto.randomUUID(),
                    name: 'Ny leverantör / New provider',
                    country: '',
                    requested: false,
                  },
                ],
              })
            }
          >
            Lägg till utländsk/annan leverantör / Add provider
          </button>
          <p className="text-xs">
            Epassi/Benify och andra tjänster kräver leverantörsavtal och separat
            koppling. Dessa kryssrutor aktiverar inte betalning, kupong eller
            automatisk kvittogenerering. Lägg aldrig hemligheter här.
          </p>
        </fieldset>
        <button className="experience-button" disabled={busy || uploading}>
          Spara inställningar / Save settings
        </button>
      </form>
      <p role="status">{notice}</p>
      <h3 className="font-bold">
        Kampanjförhandsvisning / Preview (visas endast om aktiverad)
      </h3>
      <MemberOfferCard offer={offer} />
    </section>
  );
}
