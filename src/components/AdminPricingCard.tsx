import { useEffect, useState } from 'react';
import { Check, DollarSign, RotateCcw } from 'lucide-react';
import { useI18n } from '../i18n';
import {
  DEFAULT_PRICING_CONFIG,
  PricingConfig,
} from '../services/socialRewardsStore';
import { Locale } from '../types/calcomp';

interface AdminPricingCardProps {
  pricing: PricingConfig;
  onSave: (next: PricingConfig) => void;
  onReset: () => void;
}

interface LocaleCopy {
  title: string;
  desc: string;
  basicMonthly: string;
  basicYearly: string;
  proMonthly: string;
  proYearly: string;
  noCardSurcharge: string;
  refBasic: string;
  refPro: string;
  previewLabel: string;
  saveBtn: string;
  savedMsg: string;
  resetBtn: string;
  perMo: string;
  yrLabel: string;
  noCardLabel: string;
}

const COPY: Record<Locale, LocaleCopy> = {
  en: {
    title: 'Membership pricing & referrals (USD)',
    desc: 'Adjust monthly, yearly, no-card surcharge, and referral discount rates live.',
    basicMonthly: 'Basic — monthly w/ card ($)',
    basicYearly: 'Basic — yearly / mo ($)',
    proMonthly: 'Pro — monthly w/ card ($)',
    proYearly: 'Pro — yearly / mo ($)',
    noCardSurcharge: 'No-card surcharge ($/mo)',
    refBasic: 'Referral discount Basic ($)',
    refPro: 'Referral discount Pro ($)',
    previewLabel: 'Live preview',
    saveBtn: 'Save pricing',
    savedMsg: 'Pricing updated live.',
    resetBtn: 'Reset defaults',
    perMo: '/mo',
    yrLabel: 'yearly',
    noCardLabel: 'no card',
  },
  sv: {
    title: 'Medlemskapskostnader & värvningsrabatt (USD)',
    desc: 'Justera månads-, års-, utan-kort-tillägg och värvningsrabatter live.',
    basicMonthly: 'Basic — månad med kort ($)',
    basicYearly: 'Basic — årspris / mån ($)',
    proMonthly: 'Pro — månad med kort ($)',
    proYearly: 'Pro — årspris / mån ($)',
    noCardSurcharge: 'Tillägg utan kort ($/mån)',
    refBasic: 'Värvningsrabatt Basic ($)',
    refPro: 'Värvningsrabatt Pro ($)',
    previewLabel: 'Förhandsvisning',
    saveBtn: 'Spara priser',
    savedMsg: 'Priserna är uppdaterade live.',
    resetBtn: 'Återställ standard',
    perMo: '/mån',
    yrLabel: 'årsvis',
    noCardLabel: 'utan kort',
  },
  fr: {
    title: 'Tarifs & parrainage (USD)',
    desc: 'Modifiez les tarifs mensuels, annuels, le supplément sans carte et les remises de parrainage.',
    basicMonthly: 'Basic — mensuel avec carte ($)',
    basicYearly: 'Basic — annuel / mois ($)',
    proMonthly: 'Pro — mensuel avec carte ($)',
    proYearly: 'Pro — annuel / mois ($)',
    noCardSurcharge: 'Supplément sans carte ($/mois)',
    refBasic: 'Remise parrainage Basic ($)',
    refPro: 'Remise parrainage Pro ($)',
    previewLabel: 'Aperçu en direct',
    saveBtn: 'Enregistrer',
    savedMsg: 'Tarifs mis à jour en direct.',
    resetBtn: 'Réinitialiser',
    perMo: '/mois',
    yrLabel: 'annuel',
    noCardLabel: 'sans carte',
  },
  de: {
    title: 'Mitgliedschaftspreise & Empfehlungen (USD)',
    desc: 'Passe Monats-, Jahres-, Ohne-Karte-Aufschläge und Empfehlungsrabatte live an.',
    basicMonthly: 'Basic — monatlich mit Karte ($)',
    basicYearly: 'Basic — jährlich / Monat ($)',
    proMonthly: 'Pro — monatlich mit Karte ($)',
    proYearly: 'Pro — jährlich / Monat ($)',
    noCardSurcharge: 'Aufschlag ohne Karte ($/Monat)',
    refBasic: 'Empfehlungsrabatt Basic ($)',
    refPro: 'Empfehlungsrabatt Pro ($)',
    previewLabel: 'Live-Vorschau',
    saveBtn: 'Preise speichern',
    savedMsg: 'Preise live aktualisiert.',
    resetBtn: 'Standard wiederherstellen',
    perMo: '/Mon.',
    yrLabel: 'jährlich',
    noCardLabel: 'ohne Karte',
  },
};

export function AdminPricingCard({
  pricing,
  onSave,
  onReset,
}: AdminPricingCardProps) {
  const { locale } = useI18n();
  const c = COPY[locale];

  const [draft, setDraft] = useState<PricingConfig>(pricing);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setDraft(pricing);
  }, [pricing]);

  function updateField(key: keyof PricingConfig, raw: string) {
    const parsed = raw === '' ? 0 : Math.max(0, Math.round(Number(raw) || 0));
    setDraft((prev) => ({ ...prev, [key]: parsed }));
    setSavedNotice(false);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSave(draft);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  }

  function handleResetClick() {
    setDraft({ ...DEFAULT_PRICING_CONFIG });
    onReset();
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  }

  const fields: { key: keyof PricingConfig; label: string }[] = [
    { key: 'basicMonthlyWithCard', label: c.basicMonthly },
    { key: 'basicYearlyMonthly', label: c.basicYearly },
    { key: 'proMonthlyWithCard', label: c.proMonthly },
    { key: 'proYearlyMonthly', label: c.proYearly },
    { key: 'noCardSurchargeMonthly', label: c.noCardSurcharge },
    { key: 'referralDiscountBasicUsd', label: c.refBasic },
    { key: 'referralDiscountProUsd', label: c.refPro },
  ];

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-[var(--text-primary)]">
            <DollarSign
              className="h-4 w-4 text-[var(--accent-primary)]"
              aria-hidden="true"
            />
            <span>{c.title}</span>
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            {c.desc}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleResetClick}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{c.resetBtn}</span>
          </button>
          <button
            type="submit"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] cursor-pointer"
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{c.saveBtn}</span>
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {fields.map((field) => (
          <label key={field.key} className="block space-y-1">
            <span className="block text-[11px] font-medium text-[var(--text-secondary)]">
              {field.label}
            </span>
            <input
              type="number"
              min={0}
              max={999}
              step={1}
              value={draft[field.key]}
              onChange={(e) => updateField(field.key, e.target.value)}
              className="h-10 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 font-mono-num text-sm font-semibold text-[var(--text-primary)]"
            />
          </label>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs">
        <span className="text-[var(--text-secondary)]">
          <strong className="font-semibold text-[var(--text-primary)]">
            {c.previewLabel}:
          </strong>{' '}
          Basic ${draft.basicMonthlyWithCard}
          {c.perMo} (${draft.basicMonthlyWithCard + draft.noCardSurchargeMonthly}{' '}
          {c.noCardLabel}) · ${draft.basicYearlyMonthly}
          {c.perMo} {c.yrLabel} (−${draft.referralDiscountBasicUsd}/ref) | Pro $
          {draft.proMonthlyWithCard}
          {c.perMo} (${draft.proMonthlyWithCard + draft.noCardSurchargeMonthly}{' '}
          {c.noCardLabel}) · ${draft.proYearlyMonthly}
          {c.perMo} {c.yrLabel} (−${draft.referralDiscountProUsd}/ref)
        </span>
        {savedNotice && (
          <span className="font-semibold text-[var(--accent-success)]">
            {c.savedMsg}
          </span>
        )}
      </div>
    </form>
  );
}
