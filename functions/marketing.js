import { date, text, integer } from './domain.js';
export const NOTICE_TRIGGERS = [
  'announcement',
  'no-workout',
  'inactive',
  'challenge',
  'partner-gift',
  'milestone',
  'new-content',
  'offer-expiring',
  'recovery',
];
export function validateNotice(input) {
  if (!NOTICE_TRIGGERS.includes(input.trigger))
    throw new Error('Invalid notification trigger');
  const audienceUid =
    input.audienceUid === 'all' ? 'all' : text(input.audienceUid, 128);
  if (!/^[a-zA-Z0-9_-]+$/.test(audienceUid))
    throw new Error('Use a Firebase UID or all');
  const startsAt = date(input.startsAt),
    endsAt = date(input.endsAt);
  if (endsAt < startsAt) throw new Error('Notification end precedes start');
  const path = input.path || '';
  if (
    path &&
    (typeof path !== 'string' ||
      path.length > 300 ||
      !/^\/(?!\/)[a-zA-Z0-9_/?=&#%.,-]*$/.test(path))
  )
    throw new Error('Use an internal app path');
  if (
    input.trigger === 'partner-gift' &&
    (audienceUid === 'all' || !input.terms?.trim())
  )
    throw new Error(
      'Partner gifts require a specific member UID and fulfillment terms. This does not issue inventory or points.'
    );
  return {
    title: text(input.title, 120),
    body: text(input.body, 600),
    trigger: input.trigger,
    audienceUid,
    startsAt,
    endsAt,
    enabled: input.enabled === true,
    path,
    inactiveDays: integer(input.inactiveDays ?? 3, 1, 30),
    terms: typeof input.terms === 'string' ? input.terms.slice(0, 1000) : '',
  };
}
export function validateCoupon(input) {
  const code = text(input.code, 40).toUpperCase();
  if (!/^[A-Z0-9][A-Z0-9_-]{2,39}$/.test(code))
    throw new Error('Coupon code must be 3–40 letters/numbers/_/-');
  if (!['percent', 'fixed'].includes(input.type))
    throw new Error('Invalid discount type');
  if (
    !['basic', 'pro', 'all'].includes(input.plan) ||
    !['monthly', 'yearly', 'all'].includes(input.interval)
  )
    throw new Error('Invalid coupon plan/interval');
  const startsAt = date(input.startsAt),
    endsAt = date(input.endsAt);
  if (endsAt < startsAt) throw new Error('Coupon end precedes start');
  const providerCode =
    typeof input.providerCode === 'string' ? input.providerCode.trim() : '';
  if (
    providerCode.length > 80 ||
    (providerCode && !/^[a-zA-Z0-9_-]+$/.test(providerCode))
  )
    throw new Error('Invalid payment-provider coupon code');
  if (input.enabled && !providerCode)
    throw new Error(
      'Configure a real payment-provider code before enabling this coupon'
    );
  return {
    code,
    type: input.type,
    amount: integer(input.amount, 1, input.type === 'percent' ? 100 : 999),
    plan: input.plan,
    interval: input.interval,
    startsAt,
    endsAt,
    providerCode,
    enabled: input.enabled === true,
    terms: text(input.terms, 1000),
  };
}
export function couponPreview(coupon, plan, interval, today) {
  if (
    !coupon?.enabled ||
    today < coupon.startsAt ||
    today > coupon.endsAt ||
    (coupon.plan !== 'all' && coupon.plan !== plan) ||
    (coupon.interval !== 'all' && coupon.interval !== interval)
  )
    throw new Error(
      'Coupon is unavailable or does not match this plan/interval'
    );
  return {
    code: coupon.code,
    type: coupon.type,
    amount: coupon.amount,
    providerCode: coupon.providerCode,
    terms: coupon.terms,
    expiresAt: coupon.endsAt,
    applied: false,
    message:
      'Eligible catalog code. Enter the provider code at secure checkout; the payment provider must confirm eligibility, limits and final price. No discount, entitlement or redemption has been applied here.',
  };
}
