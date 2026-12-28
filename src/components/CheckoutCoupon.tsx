import { useState } from 'react';
import { communityAction } from '../services/community';
export function CheckoutCoupon({
  interval,
}: {
  interval: 'monthly' | 'yearly';
}) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  return (
    <fieldset className="space-y-2 rounded-xl border border-[var(--border-subtle)] p-3">
      <legend className="font-semibold">Discount code / coupon</legend>
      <label className="block text-sm">
        Code
        <input
          className="experience-input"
          value={code}
          maxLength={40}
          onChange={(e) => {
            setCode(e.target.value);
            setFeedback('');
          }}
          disabled={busy}
        />
      </label>
      <button
        className="experience-button secondary"
        type="button"
        disabled={busy || !code.trim()}
        onClick={async () => {
          setBusy(true);
          setFeedback('');
          try {
            const result = await communityAction<{
              providerCode: string;
              terms: string;
              message: string;
              applied: false;
            }>('checkCoupon', { code: code.trim(), plan: 'pro', interval });
            setFeedback(
              `Provider code: ${result.providerCode}. ${result.terms} ${result.message}`
            );
          } catch (error) {
            setFeedback(
              error instanceof Error
                ? error.message
                : 'Coupon could not be checked. Sign in with a verified account; owner activation may be required.'
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? 'Checking…' : 'Check code (not applied yet)'}
      </button>
      <p className="text-xs">
        Checking requires a real verified sign-in. Enter the returned provider
        code at secure checkout if supported; only the provider can
        confirm/apply it. This does not change the estimate above, charge a card
        or redeem the coupon.
      </p>
      <p role="status" className="text-sm">
        {feedback}
      </p>
    </fieldset>
  );
}
