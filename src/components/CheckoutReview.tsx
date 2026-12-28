import { CheckoutCoupon } from './CheckoutCoupon';
import { priceFor } from '../utils/pricing';
import { useEffect, useState } from 'react';
import type { Locale } from '../types/calcomp';
import type { BillingInterval } from '../config/creem';
import type { PricingConfig } from '../services/socialRewardsStore';
import { formatCurrency } from '../i18n';

const COPY = {
  en: {
    title: 'Review checkout',
    option: (saving: number) =>
      `Add credit card during free month (save $${saving}/mo)`,
    selected: 'Selected for checkout — card not added yet',
    unselected: 'No card preference selected',
    note: 'This is an estimate, not a saved card or an applied discount. Enter payment details only on the payment provider’s secure checkout. The provider must confirm the card, eligible discount, trial, final amount and billing date. Continuing may require payment; selecting this option does not start or extend a free month.',
    estimate: 'Illustrative Pro rate',
    provider:
      'The configured provider link determines the actual price. This preference is not sent as a coupon and does not change that link’s price.',
    continue: 'Continue to secure checkout',
    cancel: 'Back to plans',
    perMonth: '/mo',
    annual: 'Annual estimate',
  },
  sv: {
    title: 'Granska kassan',
    option: (saving: number) =>
      `Lägg till kreditkort under gratismånaden (spara $${saving}/mån)`,
    selected: 'Valt inför kassan — inget kort har lagts till än',
    unselected: 'Inget kortval gjort',
    note: 'Detta är en uppskattning, inte ett sparat kort eller en aktiverad rabatt. Ange betalningsuppgifter endast i betalleverantörens säkra kassa. Leverantören måste bekräfta kort, eventuell rabatt, provperiod, slutbelopp och debiteringsdatum. Fortsättning kan kräva betalning; valet startar eller förlänger inte en gratismånad.',
    estimate: 'Illustrerat Pro-pris',
    provider:
      'Den konfigurerade betallänken bestämmer det faktiska priset. Valet skickas inte som en rabattkod och ändrar inte länkens pris.',
    continue: 'Fortsätt till säker kassa',
    cancel: 'Tillbaka till abonnemang',
    perMonth: '/mån',
    annual: 'Årsuppskattning',
  },
  fr: {
    title: 'Vérifier le paiement',
    option: (saving: number) =>
      `Ajouter une carte pendant le mois gratuit (économiser ${saving} $/mois)`,
    selected: 'Option choisie — aucune carte ajoutée',
    unselected: 'Aucune préférence de carte',
    note: 'Il s’agit d’une estimation, pas d’une carte enregistrée ni d’une remise appliquée. Saisissez vos coordonnées uniquement chez le prestataire sécurisé. Il doit confirmer la carte, la remise éventuelle, l’essai, le montant et la date de facturation. Continuer peut nécessiter un paiement; ce choix ne démarre ni ne prolonge un mois gratuit.',
    estimate: 'Tarif Pro indicatif',
    provider:
      'Le lien du prestataire détermine le prix réel. Ce choix n’est pas transmis comme coupon et ne modifie pas ce prix.',
    continue: 'Continuer vers le paiement sécurisé',
    cancel: 'Retour aux offres',
    perMonth: '/mois',
    annual: 'Estimation annuelle',
  },
  de: {
    title: 'Checkout prüfen',
    option: (saving: number) =>
      `Kreditkarte im Gratismonat hinterlegen ($${saving}/Monat sparen)`,
    selected: 'Für den Checkout ausgewählt — noch keine Karte hinterlegt',
    unselected: 'Keine Kartenpräferenz gewählt',
    note: 'Dies ist eine Schätzung, keine gespeicherte Karte oder aktivierte Ermäßigung. Zahlungsdaten nur im sicheren Checkout des Anbieters eingeben. Dieser muss Karte, möglichen Rabatt, Testphase, Endbetrag und Rechnungsdatum bestätigen. Fortfahren kann eine Zahlung erfordern; die Auswahl startet oder verlängert keinen Gratismonat.',
    estimate: 'Beispielhafter Pro-Preis',
    provider:
      'Der konfigurierte Zahlungslink bestimmt den tatsächlichen Preis. Die Auswahl wird nicht als Gutschein übertragen und ändert diesen Preis nicht.',
    continue: 'Weiter zum sicheren Checkout',
    cancel: 'Zurück zu den Tarifen',
    perMonth: '/Monat',
    annual: 'Jahresschätzung',
  },
};

export function CheckoutReview({
  locale,
  interval,
  pricing,
  onContinue,
  onClose,
}: {
  locale: Locale;
  interval: BillingInterval;
  pricing: PricingConfig;
  onContinue: () => void;
  onClose: () => void;
}) {
  // Ephemeral intention only. Never read/write cardAddedUpfront or represent a
  // local selection as provider-confirmed payment state.
  const [intendsToAddCard, setIntendsToAddCard] = useState(false);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    return () => previous?.focus();
  }, []);
  const copy = COPY[locale];
  const estimate = priceFor(pricing, 'pro', interval, intendsToAddCard);
  const saving = Math.max(
    0,
    priceFor(pricing, 'pro', interval, false) -
      priceFor(pricing, 'pro', interval, true)
  );
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-review-title"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
        if (e.key === 'Tab') {
          const controls =
            e.currentTarget.querySelectorAll<HTMLElement>('input, button');
          const first = controls[0],
            last = controls[controls.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last?.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first?.focus();
          }
        }
      }}
    >
      <section className="my-auto max-h-[90vh] w-full max-w-xl space-y-4 overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-[var(--text-primary)] shadow-xl sm:p-7">
        <h2 id="checkout-review-title" className="text-2xl font-bold">
          {copy.title}
        </h2>
        <label className="flex items-start gap-3 rounded-xl border border-[var(--border-subtle)] p-4">
          <input
            autoFocus
            type="checkbox"
            className="mt-1 h-5 w-5 shrink-0"
            checked={intendsToAddCard}
            onChange={(e) => setIntendsToAddCard(e.target.checked)}
          />
          <span className="text-sm font-semibold">{copy.option(saving)}</span>
        </label>
        <p role="status" className="text-sm">
          {intendsToAddCard ? copy.selected : copy.unselected}
        </p>
        <div className="rounded-xl bg-[var(--bg-subtle)] p-4">
          <p className="text-xs">{copy.estimate}</p>
          <p className="text-xl font-bold">
            {formatCurrency(estimate, 'USD', locale)}
            {copy.perMonth}
          </p>
          {interval === 'yearly' && (
            <p className="text-xs">
              {copy.annual}: {formatCurrency(estimate * 12, 'USD', locale)}
            </p>
          )}
        </div>
        <CheckoutCoupon interval={interval} />
        <p className="text-sm">{copy.note}</p>
        <p className="text-xs text-[var(--text-secondary)]">{copy.provider}</p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            className="experience-button"
            onClick={onContinue}
          >
            {copy.continue}
          </button>
          <button
            type="button"
            className="experience-button secondary"
            onClick={onClose}
          >
            {copy.cancel}
          </button>
        </div>
      </section>
    </div>
  );
}
