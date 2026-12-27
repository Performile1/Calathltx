import { useCommunity } from '../context/CommunityContext';
import { useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  CreditCard,
  ExternalLink,
  Gift,
  Minus,
  Send,
  ShieldAlert,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import {
  BillingInterval,
  buildCreemCheckoutUrl,
  isConfiguredCheckoutUrl,
} from '../config/creem';
import { formatCurrency, useI18n } from '../i18n';
import {
  PAID_MONTHS_PER_GIFT,
  PricingConfig,
  RewardsState,
  computeGiftCredits,
  computeReferralDiscountUsd,
} from '../services/socialRewardsStore';
import { AppUser, Locale, UserPlan } from '../types/calcomp';

interface MembershipSectionProps {
  user: AppUser | null;
  plan: UserPlan;
  pricing: PricingConfig;
  rewards: RewardsState;
  onUpdateRewards: (next: RewardsState) => void;
  onStartFreeMonth: () => void;
  onSendReferral: (email: string) => void;
  onAcceptReferralDemo: (referralId: string) => void;
  onCreateGiftSubscription: (recipientEmail: string) => void;
  onSelectPlanPreview: (plan: UserPlan) => void;
  onOpenAuth: () => void;
  onOpenDocs: () => void;
}

const PRICING_COPY: Record<
  Locale,
  {
    trialBtn: string;
    trialActive: string;
    trialNote: string;
    cardToggleTitle: string;
    cardToggleSave: string;
    cardToggleOff: string;
    regularPriceLabel: string;
    yearlySaveLabel: string;
    discountApplied: (pct: number) => string;
    referralTitle: string;
    referralDesc: string;
    referralPlaceholder: string;
    sendInviteBtn: string;
    copyLinkBtn: string;
    copied: string;
    simulateAccept: string;
    acceptedTag: string;
    invitedTag: string;
    nextMonthDiscount: string;
    giftTitle: string;
    giftDesc: string;
    giftProgress: (paid: number, needed: number) => string;
    giftAvailable: (count: number) => string;
    giftEmailPlaceholder: string;
    giftCreateBtn: string;
    giftLocked: string;
    giftSimulateMonth: string;
  }
> = {
  en: {
    trialBtn: 'Start 1 free month (no card)',
    trialActive: 'Free month active (no credit card required)',
    trialNote:
      'Start with 1 free month. Add a credit card during your free month for $39/mo Basic or $59/mo Pro ($29/$49 per month billed yearly). Skipping a card adds $5/mo.',
    cardToggleTitle: 'Add credit card during free month (save $5/mo)',
    cardToggleSave: 'Credit card added — lowest rate unlocked',
    cardToggleOff: 'No credit card added — +$5/mo extra applies',
    regularPriceLabel: 'without card',
    yearlySaveLabel: 'Save $10/mo with yearly billing',
    discountApplied: (pct) => `Incl. ${pct}% referral discount on next month`,
    referralTitle: 'Invite friends — get 20% off next month',
    referralDesc:
      'Every friend who joins gives you 20% off your next monthly bill (up to 100% / a free month).',
    referralPlaceholder: 'friend@example.com',
    sendInviteBtn: 'Send invite',
    copyLinkBtn: 'Copy link',
    copied: 'Copied',
    simulateAccept: 'Simulate friend joined',
    acceptedTag: 'Accepted (+20%)',
    invitedTag: 'Invited',
    nextMonthDiscount: 'Next month discount',
    giftTitle: 'Gift a 1-month subscription after 6 paid months',
    giftDesc:
      'Every 6 paid months unlocks a free 1-month Pro gift voucher you can send to a friend.',
    giftProgress: (paid, needed) => `${paid} / ${needed} paid months`,
    giftAvailable: (count) => `${count} gift subscription(s) available`,
    giftEmailPlaceholder: 'recipient@example.com',
    giftCreateBtn: 'Create gift code',
    giftLocked: 'Reach 6 paid months to unlock your first gift subscription.',
    giftSimulateMonth: '+1 paid month (demo)',
  },
  sv: {
    trialBtn: 'Starta 1 gratis månad (inget kort)',
    trialActive: 'Gratis månad aktiv (inget kreditkort krävs)',
    trialNote:
      'Starta med 1 gratis månad. Lägg till kreditkort under gratismånaden för $39/mån Basic eller $59/mån Pro ($29/$49 per månad vid årsbetalning). Utan kort tillkommer $5/mån.',
    cardToggleTitle: 'Lägg till kreditkort under gratismånaden (spara $5/mån)',
    cardToggleSave: 'Kreditkort tillagt — lägsta pris aktiverat',
    cardToggleOff: 'Inget kreditkort tillagt — +$5/mån tillkommer',
    regularPriceLabel: 'utan kort',
    yearlySaveLabel: 'Spara $10/mån med årsbetalning',
    discountApplied: (pct) => `Inkl. ${pct}% inbjudningsrabatt nästa månad`,
    referralTitle: 'Bjud in vänner — få 20% rabatt nästa månad',
    referralDesc:
      'Varje vän som går med ger dig 20% rabatt på nästa månadskostnad (upp till 100% / gratis månad).',
    referralPlaceholder: 'van@exempel.se',
    sendInviteBtn: 'Skicka inbjudan',
    copyLinkBtn: 'Kopiera länk',
    copied: 'Kopierad',
    simulateAccept: 'Simulera att vän gick med',
    acceptedTag: 'Accepterad (+20%)',
    invitedTag: 'Inbjuden',
    nextMonthDiscount: 'Rabatt nästa månad',
    giftTitle: 'Ge bort en prenumeration efter 6 betalda månader',
    giftDesc:
      'Varje 6 betalda månader låser upp en gratis 1-månads Pro-gåva som du kan skicka till en vän.',
    giftProgress: (paid, needed) => `${paid} / ${needed} betalda månader`,
    giftAvailable: (count) => `${count} gåvoprenumeration(er) tillgängliga`,
    giftEmailPlaceholder: 'mottagare@exempel.se',
    giftCreateBtn: 'Skapa gåvokod',
    giftLocked: 'Nå 6 betalda månader för att låsa upp din första gåva.',
    giftSimulateMonth: '+1 betald månad (demo)',
  },
  fr: {
    trialBtn: '1 mois gratuit (sans carte)',
    trialActive: 'Mois gratuit actif (sans carte bancaire)',
    trialNote:
      'Commencez avec 1 mois gratuit. Ajoutez une carte pour 39 $/mois Basic ou 59 $/mois Pro (29 $/49 $ par mois en paiement annuel). Sans carte : +5 $/mois.',
    cardToggleTitle: 'Ajouter une carte pendant le mois gratuit (-5 $/mois)',
    cardToggleSave: 'Carte ajoutée — meilleur tarif actif',
    cardToggleOff: 'Sans carte bancaire — +5 $/mois appliqués',
    regularPriceLabel: 'sans carte',
    yearlySaveLabel: 'Économisez 10 $/mois avec le paiement annuel',
    discountApplied: (pct) => `Incl. ${pct}% de parrainage le mois prochain`,
    referralTitle: 'Invitez des amis — 20% de remise par ami',
    referralDesc:
      'Chaque ami inscrit vous offre 20% de réduction sur le mois suivant (jusqu’à 100%).',
    referralPlaceholder: 'ami@exemple.fr',
    sendInviteBtn: 'Inviter',
    copyLinkBtn: 'Copier le lien',
    copied: 'Copié',
    simulateAccept: 'Simuler acceptation',
    acceptedTag: 'Accepté (+20%)',
    invitedTag: 'Invité',
    nextMonthDiscount: 'Remise mois prochain',
    giftTitle: 'Offrez un abonnement après 6 mois payés',
    giftDesc:
      'Tous les 6 mois payés, débloquez un bon cadeau Pro d’un mois à offrir.',
    giftProgress: (paid, needed) => `${paid} / ${needed} mois payés`,
    giftAvailable: (count) => `${count} cadeau(x) disponible(s)`,
    giftEmailPlaceholder: 'destinataire@exemple.fr',
    giftCreateBtn: 'Créer le code',
    giftLocked: 'Atteignez 6 mois payés pour débloquer un cadeau.',
    giftSimulateMonth: '+1 mois payé (démo)',
  },
  de: {
    trialBtn: '1 Monat gratis (ohne Karte)',
    trialActive: 'Gratismonat aktiv (keine Kreditkarte nötig)',
    trialNote:
      'Starte mit 1 Gratismonat. Mit Kreditkarte: $39/Monat Basic oder $59/Monat Pro ($29/$49 pro Monat bei Jahreszahlung). Ohne Karte: +$5/Monat.',
    cardToggleTitle: 'Kreditkarte im Gratismonat hinterlegen ($5/Monat sparen)',
    cardToggleSave: 'Karte hinterlegt — günstigster Tarif aktiv',
    cardToggleOff: 'Keine Kreditkarte — +$5/Monat Aufpreis',
    regularPriceLabel: 'ohne Karte',
    yearlySaveLabel: '$10/Monat sparen mit Jahresabo',
    discountApplied: (pct) => `Inkl. ${pct}% Empfehlungsrabatt nächsten Monat`,
    referralTitle: 'Freunde einladen — 20% Rabatt auf nächsten Monat',
    referralDesc:
      'Jeder eingeladene Freund bringt dir 20% Rabatt auf den Folgemonat (bis zu 100%).',
    referralPlaceholder: 'freund@beispiel.de',
    sendInviteBtn: 'Einladen',
    copyLinkBtn: 'Link kopieren',
    copied: 'Kopiert',
    simulateAccept: 'Beitritt simulieren',
    acceptedTag: 'Angenommen (+20%)',
    invitedTag: 'Eingeladen',
    nextMonthDiscount: 'Rabatt Folgemonat',
    giftTitle: 'Abo verschenken nach 6 bezahlten Monaten',
    giftDesc:
      'Alle 6 bezahlten Monate schaltest du einen 1-Monats-Pro-Gutschein zum Verschenken frei.',
    giftProgress: (paid, needed) => `${paid} / ${needed} bezahlte Monate`,
    giftAvailable: (count) => `${count} Geschenk-Abo(s) verfügbar`,
    giftEmailPlaceholder: 'empfaenger@beispiel.de',
    giftCreateBtn: 'Gutschein erstellen',
    giftLocked: 'Erreiche 6 bezahlte Monate für dein erstes Geschenk-Abo.',
    giftSimulateMonth: '+1 bezahlter Monat (Demo)',
  },
};

export function MembershipSection({
  user,
  plan,
  pricing,
  rewards,
  onUpdateRewards,
  onStartFreeMonth,
  onSendReferral,
  onAcceptReferralDemo,
  onCreateGiftSubscription,
  onSelectPlanPreview,
  onOpenAuth,
  onOpenDocs,
}: MembershipSectionProps) {
  const { locale, t } = useI18n();
  const pc = PRICING_COPY[locale];

  const [interval, setInterval] = useState<BillingInterval>('yearly');
  const [checkoutNotice, setCheckoutNotice] = useState<string | null>(null);
  const [inviteEmail, setInviteEmail] = useState('');
  const [giftEmail, setGiftEmail] = useState('');
  const [copiedRef, setCopiedRef] = useState(false);
  const [copiedGiftId, setCopiedGiftId] = useState<string | null>(null);

  const currency = 'USD' as const;
  const surcharge = rewards.cardAddedUpfront
    ? 0
    : pricing.noCardSurchargeMonthly;

  const acceptedCount = rewards.referrals.filter(
    (r) => r.status === 'accepted'
  ).length;
  const basicRefDiscountUsd = computeReferralDiscountUsd(
    rewards.referrals,
    pricing.referralDiscountBasicUsd
  );
  const proRefDiscountUsd = computeReferralDiscountUsd(
    rewards.referrals,
    pricing.referralDiscountProUsd
  );
  const activeRefDiscountUsd =
    plan === 'pro' ? proRefDiscountUsd : basicRefDiscountUsd;
  const activePerInviteUsd =
    plan === 'pro'
      ? pricing.referralDiscountProUsd
      : pricing.referralDiscountBasicUsd;

  const basicBaseMonthly =
    (interval === 'yearly'
      ? pricing.basicYearlyMonthly
      : pricing.basicMonthlyWithCard) + surcharge;
  const proBaseMonthly =
    (interval === 'yearly'
      ? pricing.proYearlyMonthly
      : pricing.proMonthlyWithCard) + surcharge;

  const basicNoCardMonthly =
    (interval === 'yearly'
      ? pricing.basicYearlyMonthly
      : pricing.basicMonthlyWithCard) + pricing.noCardSurchargeMonthly;
  const proNoCardMonthly =
    (interval === 'yearly'
      ? pricing.proYearlyMonthly
      : pricing.proMonthlyWithCard) + pricing.noCardSurchargeMonthly;

  const basicYearlySavings = Math.max(
    0,
    pricing.basicMonthlyWithCard - pricing.basicYearlyMonthly
  );
  const proYearlySavings = Math.max(
    0,
    pricing.proMonthlyWithCard - pricing.proYearlyMonthly
  );

  const basicDisplayMonthly =
    interval === 'monthly'
      ? Math.max(0, basicBaseMonthly - basicRefDiscountUsd)
      : basicBaseMonthly;
  const proDisplayMonthly =
    interval === 'monthly'
      ? Math.max(0, proBaseMonthly - proRefDiscountUsd)
      : proBaseMonthly;

  const basicYearlyTotal = basicBaseMonthly * 12;
  const proYearlyTotal = proBaseMonthly * 12;

  const dynamicRefTitle =
    locale === 'sv'
      ? `Bjud in vänner — $${pricing.referralDiscountBasicUsd} rabatt (Basic) / $${pricing.referralDiscountProUsd} (Pro)`
      : locale === 'fr'
        ? `Invitez des amis — ${pricing.referralDiscountBasicUsd} $ (Basic) / ${pricing.referralDiscountProUsd} $ (Pro)`
        : locale === 'de'
          ? `Freunde einladen — $${pricing.referralDiscountBasicUsd} (Basic) / $${pricing.referralDiscountProUsd} (Pro)`
          : `Invite friends — $${pricing.referralDiscountBasicUsd} off (Basic) / $${pricing.referralDiscountProUsd} off (Pro)`;

  const dynamicRefDesc =
    locale === 'sv'
      ? `Varje vän som går med ger dig $${pricing.referralDiscountBasicUsd} rabatt på Basic eller $${pricing.referralDiscountProUsd} rabatt som Pro på nästa månadskostnad.`
      : locale === 'fr'
        ? `Chaque ami inscrit vous offre ${pricing.referralDiscountBasicUsd} $ de remise en Basic ou ${pricing.referralDiscountProUsd} $ en Pro sur le mois suivant.`
        : locale === 'de'
          ? `Jeder eingeladene Freund bringt dir $${pricing.referralDiscountBasicUsd} Rabatt (Basic) oder $${pricing.referralDiscountProUsd} Rabatt (Pro) auf den nächsten Monat.`
          : `Every friend who joins takes $${pricing.referralDiscountBasicUsd} off Basic or $${pricing.referralDiscountProUsd} off Pro on your next monthly bill.`;

  const discountLabel = (usdOff: number) =>
    locale === 'sv'
      ? `Inkl. −$${usdOff} i värvningsrabatt nästa månad`
      : locale === 'fr'
        ? `Incl. −${usdOff} $ de remise parrainage le mois prochain`
        : locale === 'de'
          ? `Inkl. −$${usdOff} Empfehlungsrabatt nächsten Monat`
          : `Incl. −$${usdOff} referral discount on next month`;

  const dynamicCardTitle =
    locale === 'sv'
      ? `Lägg till kreditkort under gratismånaden (spara $${pricing.noCardSurchargeMonthly}/mån)`
      : locale === 'fr'
        ? `Ajouter une carte pendant le mois gratuit (-${pricing.noCardSurchargeMonthly} $/mois)`
        : locale === 'de'
          ? `Kreditkarte im Gratismonat hinterlegen ($${pricing.noCardSurchargeMonthly}/Monat sparen)`
          : `Add credit card during free month (save $${pricing.noCardSurchargeMonthly}/mo)`;

  const dynamicCardOff =
    locale === 'sv'
      ? `Inget kreditkort tillagt — +$${pricing.noCardSurchargeMonthly}/mån tillkommer`
      : locale === 'fr'
        ? `Sans carte bancaire — +${pricing.noCardSurchargeMonthly} $/mois appliqués`
        : locale === 'de'
          ? `Keine Kreditkarte — +$${pricing.noCardSurchargeMonthly}/Monat Aufpreis`
          : `No credit card added — +$${pricing.noCardSurchargeMonthly}/mo extra applies`;

  const campaign = useCommunity();
  const giftCredits = computeGiftCredits(rewards);
  const monthsInCurrentCycle = rewards.paidMonths % PAID_MONTHS_PER_GIFT;
  const progressPct =
    giftCredits.available > 0
      ? 100
      : Math.round((monthsInCurrentCycle / PAID_MONTHS_PER_GIFT) * 100);

  const referralLink =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?ref=${rewards.referralCode}`
      : `https://calathltx.com/?ref=${rewards.referralCode}`;

  const basicPriceDisplay = `${formatCurrency(basicDisplayMonthly, currency, locale)} ${t.membership.perMonth}`;
  const proPriceDisplay = `${formatCurrency(proDisplayMonthly, currency, locale)} ${t.membership.perMonth}`;

  function handleUpgradeClick() {
    const url = buildCreemCheckoutUrl(interval, user?.uid, user?.email);
    if (isConfiguredCheckoutUrl(url)) {
      window.location.assign(url);
      return;
    }
    setCheckoutNotice(t.membership.placeholderNotice);
  }

  async function handleCopyRef() {
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopiedRef(true);
      window.setTimeout(() => setCopiedRef(false), 1800);
    } catch {
      // Clipboard blocked
    }
  }

  async function handleCopyGift(code: string, id: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedGiftId(id);
      window.setTimeout(() => setCopiedGiftId(null), 1800);
    } catch {
      // Clipboard blocked
    }
  }

  function handleInviteSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!inviteEmail.includes('@')) return;
    onSendReferral(inviteEmail.trim().toLowerCase());
    setInviteEmail('');
  }

  function handleGiftSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!giftEmail.includes('@') || giftCredits.available <= 0) return;
    onCreateGiftSubscription(giftEmail.trim().toLowerCase());
    setGiftEmail('');
  }

  return (
    <section id="medlemskap" className="scroll-mt-20 py-14 sm:py-18">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              {t.membership.heading}
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)] sm:text-base">
              {campaign.account?.grant
                ? `Your free access ends ${new Date(campaign.account.grant.freeUntil).toLocaleDateString(locale)}. Existing billing extensions require provider confirmation.`
                : `${campaign.settings.campaign.months} free months in our launch campaign. No automatic renewal from claiming. Continuing requires an explicit checkout with its price and billing date. See Community for eligibility.`}
            </p>
          </div>

          <div className="inline-flex self-start rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1 sm:self-auto">
            <button
              type="button"
              onClick={() => setInterval('monthly')}
              className={`min-h-[38px] rounded-md px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                interval === 'monthly'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t.membership.monthly}
            </button>
            <button
              type="button"
              onClick={() => setInterval('yearly')}
              className={`min-h-[38px] rounded-md px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                interval === 'yearly'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t.membership.yearly}
            </button>
          </div>
        </div>

        <p className="experience-card mb-5 text-sm">
          The referral, card and gift simulations below are legacy device-local
          previews. They do not charge a card, change a live subscription, or
          issue a real voucher. Real launch grants and partner rewards are in
          Community.
        </p>
        {/* Upfront Card Commit Discount Toggle */}
        <div className="mb-6 flex flex-col justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <CreditCard
              className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-primary)]"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                {dynamicCardTitle}
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                {rewards.cardAddedUpfront ? pc.cardToggleSave : dynamicCardOff}
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={rewards.cardAddedUpfront}
            onClick={() =>
              onUpdateRewards({
                ...rewards,
                cardAddedUpfront: !rewards.cardAddedUpfront,
              })
            }
            className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
              rewards.cardAddedUpfront
                ? 'border-[var(--accent-success)] bg-[var(--accent-success)]'
                : 'border-[var(--border-strong)] bg-[var(--bg-subtle)]'
            }`}
          >
            <span
              className={`inline-block h-6 w-6 rounded-full bg-white shadow-sm transition-transform ${
                rewards.cardAddedUpfront ? 'translate-x-7' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>

        {/* Basic vs Pro cards */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="flex flex-col rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8">
            <p className="text-xs font-semibold text-[var(--text-muted)]">
              {t.membership.basicTitle}{' '}
              {plan === 'basic' ? `· ${t.membership.activeTag}` : ''}
            </p>
            <div className="mt-1 flex flex-wrap items-baseline gap-2.5">
              <h3 className="font-display text-2xl font-bold tabular-nums text-[var(--text-primary)]">
                {basicPriceDisplay}
              </h3>
              {(rewards.cardAddedUpfront ||
                (interval === 'monthly' && basicRefDiscountUsd > 0)) && (
                <span className="text-xs text-[var(--text-muted)] line-through tabular-nums">
                  {formatCurrency(basicNoCardMonthly, currency, locale)}{' '}
                  {pc.regularPriceLabel}
                </span>
              )}
              {interval === 'yearly' && (
                <span className="text-xs text-[var(--text-muted)] tabular-nums">
                  {formatCurrency(basicYearlyTotal, currency, locale)}{' '}
                  {t.membership.perYear}
                </span>
              )}
            </div>
            <p
              className={`mt-1.5 text-xs font-semibold ${
                !rewards.cardAddedUpfront &&
                interval === 'monthly' &&
                basicRefDiscountUsd === 0
                  ? 'text-[var(--accent-warning)]'
                  : 'text-[var(--accent-success)]'
              }`}
            >
              {interval === 'yearly'
                ? `${locale === 'sv' ? `Spara $${basicYearlySavings}/mån med årsbetalning` : locale === 'fr' ? `Économisez ${basicYearlySavings} $/mois en annuel` : locale === 'de' ? `$${basicYearlySavings}/Monat sparen mit Jahresabo` : `Save $${basicYearlySavings}/mo with yearly billing`}${!rewards.cardAddedUpfront ? ` · +$${pricing.noCardSurchargeMonthly} ${pc.regularPriceLabel}` : ''}`
                : basicRefDiscountUsd > 0
                  ? discountLabel(basicRefDiscountUsd)
                  : rewards.cardAddedUpfront
                    ? pc.cardToggleSave
                    : dynamicCardOff}
            </p>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              {t.membership.basicTagline}
            </p>
            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onStartFreeMonth}
                disabled={
                  !campaign.ready ||
                  campaign.busy ||
                  Boolean(campaign.account?.grant) ||
                  !campaign.settings.campaign.enabled ||
                  campaign.settings.campaign.endsAt <
                    new Date().toISOString().slice(0, 10)
                }
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent-success)] px-4 text-sm font-semibold text-white transition-opacity hover:opacity-90 cursor-pointer"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>
                  {campaign.account?.grant
                    ? 'Launch offer granted'
                    : `Claim ${campaign.settings.campaign.months} free months`}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!user) onOpenAuth();
                  else onSelectPlanPreview('basic');
                }}
                className="inline-flex min-h-[42px] w-full items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                {plan === 'basic'
                  ? user
                    ? t.membership.currentBasic
                    : t.membership.createLocalBasic
                  : t.membership.switchToBasic}
              </button>
            </div>
          </div>

          <div className="flex flex-col rounded-xl border border-[var(--accent-primary)] bg-[var(--bg-surface)] p-6 sm:p-8">
            <p className="text-xs font-semibold text-[var(--accent-primary)]">
              {t.membership.proTitle} ·{' '}
              {plan === 'pro'
                ? t.membership.activeTag
                : t.membership.recommendedTag}
            </p>
            <div className="mt-1 flex flex-wrap items-baseline gap-2.5">
              <h3 className="font-display text-2xl font-bold tabular-nums text-[var(--text-primary)]">
                {proPriceDisplay}
              </h3>
              {(rewards.cardAddedUpfront ||
                (interval === 'monthly' && proRefDiscountUsd > 0)) && (
                <span className="text-xs text-[var(--text-muted)] line-through tabular-nums">
                  {formatCurrency(proNoCardMonthly, currency, locale)}{' '}
                  {pc.regularPriceLabel}
                </span>
              )}
              {interval === 'yearly' && (
                <span className="text-xs text-[var(--text-muted)] tabular-nums">
                  {formatCurrency(proYearlyTotal, currency, locale)}{' '}
                  {t.membership.perYear}
                </span>
              )}
            </div>
            <p
              className={`mt-1.5 text-xs font-semibold ${
                !rewards.cardAddedUpfront &&
                interval === 'monthly' &&
                proRefDiscountUsd === 0
                  ? 'text-[var(--accent-warning)]'
                  : 'text-[var(--accent-success)]'
              }`}
            >
              {interval === 'yearly'
                ? `${locale === 'sv' ? `Spara $${proYearlySavings}/mån med årsbetalning` : locale === 'fr' ? `Économisez ${proYearlySavings} $/mois en annuel` : locale === 'de' ? `$${proYearlySavings}/Monat sparen mit Jahresabo` : `Save $${proYearlySavings}/mo with yearly billing`}${!rewards.cardAddedUpfront ? ` · +$${pricing.noCardSurchargeMonthly} ${pc.regularPriceLabel}` : ''}`
                : proRefDiscountUsd > 0
                  ? discountLabel(proRefDiscountUsd)
                  : rewards.cardAddedUpfront
                    ? pc.cardToggleSave
                    : dynamicCardOff}
            </p>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              {t.membership.proTagline}
            </p>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={handleUpgradeClick}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-primary-hover)] whitespace-nowrap cursor-pointer"
              >
                <span>{t.membership.goToCheckout}</span>
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() =>
                  onSelectPlanPreview(plan === 'pro' ? 'basic' : 'pro')
                }
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] whitespace-nowrap cursor-pointer"
              >
                {plan === 'pro' ? t.membership.testBasic : t.membership.testPro}
              </button>
            </div>

            {checkoutNotice && (
              <p className="mt-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                {checkoutNotice}
              </p>
            )}
          </div>
        </div>

        {/* Referral Discount + 6-Month Gift Subscriptions */}
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Referral panel */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="flex items-center gap-2 font-display text-lg font-bold text-[var(--text-primary)]">
                  <UserPlus
                    className="h-5 w-5 text-[var(--accent-primary)]"
                    aria-hidden="true"
                  />
                  <span>{dynamicRefTitle}</span>
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {dynamicRefDesc}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <span className="block text-[11px] text-[var(--text-muted)]">
                  {pc.nextMonthDiscount} ({plan === 'pro' ? 'Pro' : 'Basic'})
                </span>
                <span className="font-mono-num text-xl font-bold text-[var(--accent-success)]">
                  −${activeRefDiscountUsd}
                </span>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <input
                type="text"
                readOnly
                value={referralLink}
                className="h-10 min-w-[200px] flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono-num text-xs text-[var(--text-secondary)]"
              />
              <button
                type="button"
                onClick={handleCopyRef}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
              >
                {copiedRef ? (
                  <>
                    <Check
                      className="h-3.5 w-3.5 text-[var(--accent-success)]"
                      aria-hidden="true"
                    />
                    <span>{pc.copied}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{pc.copyLinkBtn}</span>
                  </>
                )}
              </button>
            </div>

            <form onSubmit={handleInviteSubmit} className="mt-3 flex gap-2">
              <input
                type="email"
                required
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder={pc.referralPlaceholder}
                className="h-10 flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
              />
              <button
                type="submit"
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{pc.sendInviteBtn}</span>
              </button>
            </form>

            {rewards.referrals.length > 0 && (
              <ul className="mt-4 divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
                {rewards.referrals.map((ref) => (
                  <li
                    key={ref.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                  >
                    <span className="font-medium text-[var(--text-primary)]">
                      {ref.email}
                    </span>
                    {ref.status === 'accepted' ? (
                      <span className="font-semibold text-[var(--accent-success)]">
                        +${activePerInviteUsd} ({acceptedCount})
                      </span>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span className="text-[var(--text-muted)]">
                          {pc.invitedTag}
                        </span>
                        <button
                          type="button"
                          onClick={() => onAcceptReferralDemo(ref.id)}
                          className="font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer"
                        >
                          {pc.simulateAccept}
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-2 text-[11px] text-[var(--text-muted)]">
              Basic: −${pricing.referralDiscountBasicUsd}/invite · Pro: −$
              {pricing.referralDiscountProUsd}/invite
            </p>
          </div>

          {/* 6-month Gift Subscription panel */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="flex items-center gap-2 font-display text-lg font-bold text-[var(--text-primary)]">
                  <Gift
                    className="h-5 w-5 text-[var(--accent-primary)]"
                    aria-hidden="true"
                  />
                  <span>{pc.giftTitle}</span>
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {pc.giftDesc}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdateRewards({
                    ...rewards,
                    paidMonths: rewards.paidMonths + 1,
                  })
                }
                className="shrink-0 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                {pc.giftSimulateMonth}
              </button>
            </div>

            <div className="mt-4">
              <div className="mb-1.5 flex justify-between text-xs font-mono-num">
                <span className="text-[var(--text-secondary)]">
                  {pc.giftProgress(rewards.paidMonths, PAID_MONTHS_PER_GIFT)}
                </span>
                <span className="font-semibold text-[var(--accent-success)]">
                  {pc.giftAvailable(giftCredits.available)}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                <div
                  className="h-full rounded-full bg-[var(--accent-success)] transition-[width] duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {giftCredits.available > 0 ? (
              <form onSubmit={handleGiftSubmit} className="mt-4 flex gap-2">
                <input
                  type="email"
                  required
                  value={giftEmail}
                  onChange={(e) => setGiftEmail(e.target.value)}
                  placeholder={pc.giftEmailPlaceholder}
                  className="h-10 flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
                />
                <button
                  type="submit"
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[var(--accent-success)] px-4 text-xs font-semibold text-white cursor-pointer"
                >
                  <Gift className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{pc.giftCreateBtn}</span>
                </button>
              </form>
            ) : (
              <p className="mt-4 text-xs text-[var(--text-muted)]">
                {pc.giftLocked}
              </p>
            )}

            {rewards.giftSubscriptions.length > 0 && (
              <ul className="mt-4 divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
                {rewards.giftSubscriptions.map((gift) => (
                  <li
                    key={gift.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-mono-num font-bold text-[var(--text-primary)]">
                        {gift.code}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {gift.recipientEmail} · {gift.createdAt}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyGift(gift.code, gift.id)}
                      className="inline-flex h-8 items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 text-[11px] font-semibold text-[var(--text-primary)] cursor-pointer"
                    >
                      {copiedGiftId === gift.id ? (
                        <>
                          <Check
                            className="h-3 w-3 text-[var(--accent-success)]"
                            aria-hidden="true"
                          />
                          <span>{pc.copied}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" aria-hidden="true" />
                          <span>{pc.copyLinkBtn}</span>
                        </>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Comparison Table */}
        <div className="mt-8 overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <table className="w-full min-w-[540px] text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60">
                <th className="px-5 py-3.5 font-semibold text-[var(--text-primary)]">
                  {t.membership.tableFeature}
                </th>
                <th className="px-5 py-3.5 font-semibold text-[var(--text-primary)]">
                  {t.membership.tableBasic}
                </th>
                <th className="px-5 py-3.5 font-semibold text-[var(--accent-primary)]">
                  {t.membership.tablePro}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {t.membership.rows.map((row) => (
                <tr key={row.label}>
                  <td className="px-5 py-3.5 font-medium text-[var(--text-primary)]">
                    {row.label}
                  </td>
                  <td className="px-5 py-3.5 text-[var(--text-secondary)]">
                    <span className="inline-flex items-center gap-2">
                      {row.basicIncluded ? (
                        <Check
                          className="h-4 w-4 shrink-0 text-[var(--accent-success)]"
                          aria-hidden="true"
                        />
                      ) : (
                        <Minus
                          className="h-4 w-4 shrink-0 text-[var(--text-muted)]"
                          aria-hidden="true"
                        />
                      )}
                      <span>{row.basic}</span>
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-[var(--text-primary)]">
                    <span className="inline-flex items-center gap-2">
                      <Check
                        className="h-4 w-4 shrink-0 text-[var(--accent-success)]"
                        aria-hidden="true"
                      />
                      <span>{row.pro}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-6 flex flex-col justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/70 p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <ShieldAlert
              className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-warning)]"
              aria-hidden="true"
            />
            <p className="text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
              <strong className="font-semibold text-[var(--text-primary)]">
                {t.membership.webhookTitle}
              </strong>{' '}
              {t.membership.webhookBody}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenDocs}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-canvas)] whitespace-nowrap cursor-pointer"
          >
            <Code2 className="h-4 w-4" aria-hidden="true" />
            <span>{t.membership.viewRulesBtn}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
