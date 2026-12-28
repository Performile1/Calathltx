import type { PricingConfig } from '../services/socialRewardsStore';
export const EXPLICIT_PRICE_KEYS = [
  'basicMonthlyWithoutCard',
  'basicYearlyWithoutCard',
  'proMonthlyWithoutCard',
  'proYearlyWithoutCard',
] as const;
export function priceFor(
  pricing: PricingConfig,
  plan: 'basic' | 'pro',
  interval: 'monthly' | 'yearly',
  withCard: boolean
): number {
  const base =
    plan === 'basic'
      ? interval === 'yearly'
        ? pricing.basicYearlyMonthly
        : pricing.basicMonthlyWithCard
      : interval === 'yearly'
        ? pricing.proYearlyMonthly
        : pricing.proMonthlyWithCard;
  const key =
    `${plan}${interval === 'yearly' ? 'Yearly' : 'Monthly'}WithoutCard` as (typeof EXPLICIT_PRICE_KEYS)[number];
  return withCard
    ? base
    : (pricing[key] ?? base + pricing.noCardSurchargeMonthly);
}
export function explicitPrices(pricing: PricingConfig): PricingConfig {
  return {
    ...pricing,
    basicMonthlyWithoutCard: priceFor(pricing, 'basic', 'monthly', false),
    basicYearlyWithoutCard: priceFor(pricing, 'basic', 'yearly', false),
    proMonthlyWithoutCard: priceFor(pricing, 'pro', 'monthly', false),
    proYearlyWithoutCard: priceFor(pricing, 'pro', 'yearly', false),
  };
}
export function validPrices(pricing: PricingConfig): void {
  for (const value of Object.values(explicitPrices(pricing)))
    if (
      typeof value !== 'number' ||
      !Number.isFinite(value) ||
      value < 0 ||
      value > 999
    )
      throw new Error('Each price must be between $0 and $999');
}
