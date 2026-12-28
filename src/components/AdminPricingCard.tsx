import { useEffect, useState } from 'react';
import {
  DEFAULT_PRICING_CONFIG,
  type PricingConfig,
} from '../services/socialRewardsStore';
import { explicitPrices, validPrices, priceFor } from '../utils/pricing';

export function AdminPricingCard({
  pricing,
  onSave,
  onReset,
}: {
  pricing: PricingConfig;
  onSave: (next: PricingConfig) => Promise<void>;
  onReset: () => Promise<void>;
}) {
  const [draft, setDraft] = useState(() => explicitPrices(pricing));
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    setDraft(explicitPrices(pricing));
  }, [pricing]);
  const fields: [keyof PricingConfig, string][] = [
    ['basicMonthlyWithCard', 'Basic — monthly with card ($)'],
    ['basicMonthlyWithoutCard', 'Basic — monthly without card ($)'],
    ['basicYearlyMonthly', 'Basic — yearly with card / month ($)'],
    ['basicYearlyWithoutCard', 'Basic — yearly without card / month ($)'],
    ['proMonthlyWithCard', 'Pro — monthly with card ($)'],
    ['proMonthlyWithoutCard', 'Pro — monthly without card ($)'],
    ['proYearlyMonthly', 'Pro — yearly with card / month ($)'],
    ['proYearlyWithoutCard', 'Pro — yearly without card / month ($)'],
    ['referralDiscountBasicUsd', 'Referral discount Basic ($)'],
    ['referralDiscountProUsd', 'Referral discount Pro ($)'],
  ];
  async function save(reset = false) {
    setBusy(true);
    setNotice('');
    try {
      if (reset) {
        await onReset();
        setDraft(explicitPrices(DEFAULT_PRICING_CONFIG));
      } else {
        validPrices(draft);
        await onSave(draft);
      }
      setNotice(
        'Shared pricing saved. This does not change prices or subscriptions at the payment provider.'
      );
    } catch (error) {
      setNotice(
        error instanceof Error ? error.message : 'Pricing was not saved.'
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      className="experience-card space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <h2 className="text-xl font-bold">
        Membership pricing & referrals (USD)
      </h2>
      <p className="text-sm">
        Set monthly and yearly rates with and without a card separately. Yearly
        fields are monthly equivalents; the annual total is shown below.
        Existing surcharge settings migrate into explicit prices once. Saving
        here does not update Creem products, coupons or active subscriptions.
      </p>
      <fieldset
        disabled={busy}
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
      >
        {fields.map(([key, label]) => (
          <label key={key} className="text-sm">
            {label}
            <input
              type="number"
              required
              min={0}
              max={999}
              step={1}
              className="experience-input"
              value={draft[key] ?? 0}
              onChange={(e) => {
                setDraft((d) => ({ ...d, [key]: Number(e.target.value) }));
                setNotice('');
              }}
            />
          </label>
        ))}
      </fieldset>
      <div className="grid gap-2 text-xs sm:grid-cols-2">
        {(['basic', 'pro'] as const).map((plan) => (
          <p key={plan}>
            {plan}: monthly ${priceFor(draft, plan, 'monthly', true)} with / $
            {priceFor(draft, plan, 'monthly', false)} without card · annual $
            {priceFor(draft, plan, 'yearly', true) * 12} with / $
            {priceFor(draft, plan, 'yearly', false) * 12} without card
          </p>
        ))}
      </div>
      <div className="flex gap-2">
        <button className="experience-button" disabled={busy} type="submit">
          {busy ? 'Saving…' : 'Save pricing'}
        </button>
        <button
          type="button"
          className="experience-button secondary"
          disabled={busy}
          onClick={() => {
            if (
              window.confirm(
                'Reset and publish default shared prices? This does not change provider billing.'
              )
            )
              void save(true);
          }}
        >
          Reset defaults
        </button>
      </div>
      <p role="status">{notice}</p>
    </form>
  );
}
