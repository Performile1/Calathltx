import { text, integer, date } from './domain.js';
export const DEFAULT_MEMBER_OFFER = {
  enabled: false,
  title: 'Bli medlem och få en träningsmatta / Join and get a workout mat',
  body: '',
  button: 'Bli medlem / Join now',
  imageUrl: '',
  terms: '',
  startsAt: '2026-12-29',
  endsAt: '2027-03-31',
  requiresPaid: true,
  plans: ['basic', 'pro'],
  stock: 0,
  shippingIncluded: false,
  shippingTerms: '',
};
export const DEFAULT_BILLING_POLICY = {
  currency: 'SEK',
  reminderFeeEnabled: false,
  reminderFeeMinor: 0,
  reminderAfterDays: 14,
  reminderTerms: '',
  invoiceRequested: false,
  directDebitRequested: false,
  wellnessReceiptRequested: false,
  businessName: '',
  organisationNumber: '',
  supportEmail: '',
  wellnessInstructions: '',
  providers: [
    { id: 'epassi', name: 'Epassi', country: 'SE', requested: false },
    { id: 'benify', name: 'Benify / Benifex', country: 'SE', requested: false },
  ],
};
const optional = (v, max) => {
  if (v == null || v === '') return '';
  return text(v, max);
};
export function validateMemberOffer(o) {
  const imageUrl = optional(o.imageUrl, 2000);
  if (imageUrl) {
    const u = new URL(imageUrl);
    if (u.protocol !== 'https:' || u.username || u.password)
      throw Error('Invalid offer image');
  }
  const offer = {
    enabled: o.enabled === true,
    title: text(o.title, 150),
    body: optional(o.body, 2000),
    button: text(o.button, 100),
    imageUrl,
    terms: optional(o.terms, 3000),
    startsAt: date(o.startsAt),
    endsAt: date(o.endsAt),
    requiresPaid: o.requiresPaid !== false,
    plans: o.plans,
    stock: integer(o.stock, 0, 100000),
    shippingIncluded: o.shippingIncluded === true,
    shippingTerms: optional(o.shippingTerms, 1000),
  };
  if (
    !Array.isArray(offer.plans) ||
    !offer.plans.length || offer.plans.length>2 || new Set(offer.plans).size!==offer.plans.length ||
    offer.plans.some((p) => !['basic', 'pro'].includes(p)) ||
    offer.endsAt < offer.startsAt
  )
    throw Error('Invalid campaign plans/dates');
  if (
    offer.enabled &&
    (!offer.terms || !offer.shippingTerms || !offer.body || !offer.stock)
  )
    throw Error('Invalid campaign: confirm stock, terms, body and shipping before enabling');
  return offer;
}
export function validateBillingPolicy(p) {
  if (!/^[A-Z]{3}$/.test(p.currency)) throw Error('Invalid currency');
  const providers = p.providers;
  if (!Array.isArray(providers) || providers.length > 20)
    throw Error('Maximum 20 benefit providers');
  const clean = {
    currency: p.currency,
    reminderFeeEnabled: p.reminderFeeEnabled === true,
    reminderFeeMinor: integer(p.reminderFeeMinor, 0, 1000000),
    reminderAfterDays: integer(p.reminderAfterDays, 1, 365),
    reminderTerms: optional(p.reminderTerms, 3000),
    invoiceRequested: p.invoiceRequested === true,
    directDebitRequested: p.directDebitRequested === true,
    wellnessReceiptRequested: p.wellnessReceiptRequested === true,
    businessName: optional(p.businessName, 200),
    organisationNumber: optional(p.organisationNumber, 80),
    supportEmail: optional(p.supportEmail, 200),
    wellnessInstructions: optional(p.wellnessInstructions, 3000),
    providers: providers.map((v) => ({
      id: text(v.id, 80),
      name: text(v.name, 150),
      country: optional(v.country, 100),
      requested: v.requested === true,
    })),
  };
  if (new Set(clean.providers.map((v) => v.id)).size !== clean.providers.length)
    throw Error('Duplicate benefit provider');
  if (
    clean.supportEmail &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean.supportEmail)
  )
    throw Error('Invalid support email');
  if (
    clean.reminderFeeEnabled &&
    (!clean.reminderTerms || !clean.reminderFeeMinor)
  )
    throw Error('Invalid reminder fee: set reviewed terms and amount');
  return clean;
}
export async function commerceAction({
  action,
  payload,
  uid,
  admin,
  db,
  now,
  fail,
}) {
  if (!['getCommerceSettings', 'saveCommerceSettings'].includes(action))
    return undefined;
  if (!admin) fail('Administrator required.');
  if (action === 'getCommerceSettings') {
    const [o, p] = await Promise.all([
      db.doc('settings/memberOffer').get(),
      db.doc('settings/billingPolicy').get(),
    ]);
    return {
      offer: o.data() || DEFAULT_MEMBER_OFFER,
      policy: p.data() || DEFAULT_BILLING_POLICY,
    };
  }
  const offer = validateMemberOffer(payload.offer),
    policy = validateBillingPolicy(payload.policy);
  const retire = optional(payload.retirePartnerOfferId, 80);
  await db.runTransaction(async (tx) => {
    if (retire) {
      const ref = db.doc('settings/community'),
        snap = await tx.get(ref),
        settings = snap.data();
      if (!settings?.offers?.some((o) => o.id === retire))
        fail('Selected old partner offer not found. Reload settings.');
      tx.update(ref, {
        offers: settings.offers.map((o) =>
          o.id === retire ? { ...o, enabled: false } : o
        ),
      });
    }
    tx.set(db.doc('settings/memberOffer'), offer);
    tx.set(db.doc('settings/billingPolicy'), policy);
    tx.create(db.collection('memberAudit').doc(), {
      actor: uid,
      target: uid,
      action: 'commerce-settings-updated',
      at: now,
      retiredPartnerOffer: retire,
    });
  });
  return { ok: true, offer, policy };
}
