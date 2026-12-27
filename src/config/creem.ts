/**
 * Central konfiguration för Creem-medlemskap och checkout-länkar.
 *
 * VIKTIGT OM PRODUKTION & WEBHOOK-VERIFIERING:
 * URL-parametrar som `?checkout=success` och `?checkout=cancel` används enbart för
 * återkoppling i gränssnittet. De FÅR ALDRIG ensamma låsa upp Pro-behörighet i
 * produktion eftersom en användare kan skriva in URL:en manuellt.
 *
 * Rekommenderat produktionsflöde (Firebase Cloud Function / HTTP-endpoint):
 * 1. Ta emot POST från Creem Webhook (t.ex. `/api/creem/webhook` eller Cloud Function `creemWebhook`).
 * 2. Verifiera webhook-signaturen (`creem-signature` header) med HMAC-SHA256 och din
 *    serverhemlighet `CREEM_WEBHOOK_SECRET` (sparad i Secret Manager / server `.env`).
 * 3. Hantera följande händelser:
 *    - `checkout.completed`: Koppla `metadata.uid` (från checkout-länken) med `creemCustomerId`
 *      och sätt `users/{uid}.plan = 'pro'` i Firestore via Admin SDK.
 *    - `subscription.active`: Bekräfta/behåll `plan: 'pro'`, spara `creemSubscriptionId` och `updatedAt`.
 *    - `subscription.canceled`: Nedgradera `users/{uid}.plan = 'basic'` (eller låt löpa ut till
 *      `currentPeriodEnd` innan nedgradering).
 * 4. Sätt gärna en Firestore Security Rule som hindrar klienten från att själv skriva till
 *    fältet `plan` på `users/{uid}`.
 */

export type BillingInterval = 'monthly' | 'yearly';

export interface CreemPlanConfig {
  id: 'basic' | 'pro';
  name: string;
  tagline: string;
  priceMonthlySek: number;
  priceYearlySek: number;
  yearlyMonthlyEquivalentSek: number;
  checkoutLinks: {
    monthly: string;
    yearly: string;
  };
}

export const CREEM_CONFIG = {
  /**
   * Byt ut dessa placeholder-länkar mot dina riktiga Creem Checkout Links
   * från Creem Dashboard -> Payment Links. Skicka gärna med `?reference_id={uid}`
   * eller motsvarande metadata så webhooken kan identifiera rätt användare.
   */
  proMonthlyCheckoutUrl:
    import.meta.env?.VITE_CREEM_PRO_MONTHLY_URL ||
    'https://www.creem.io/payment/REPLACE_WITH_CALCOMP_PRO_MONTHLY',
  proYearlyCheckoutUrl:
    import.meta.env?.VITE_CREEM_PRO_YEARLY_URL ||
    'https://www.creem.io/payment/REPLACE_WITH_CALCOMP_PRO_YEARLY',
  currency: 'SEK',
  webhookEvents: [
    'checkout.completed',
    'subscription.active',
    'subscription.canceled',
  ] as const,
};

export const PLANS: Record<'basic' | 'pro', CreemPlanConfig> = {
  basic: {
    id: 'basic',
    name: 'Basic',
    tagline: 'Allt som behövs för dagliga 15-minuters pass hemma.',
    priceMonthlySek: 0,
    priceYearlySek: 0,
    yearlyMonthlyEquivalentSek: 0,
    checkoutLinks: {
      monthly: '',
      yearly: '',
    },
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    tagline: 'Full progression, varianter, formfoton och dataexport.',
    priceMonthlySek: 89,
    priceYearlySek: 790,
    yearlyMonthlyEquivalentSek: 66,
    checkoutLinks: {
      monthly: CREEM_CONFIG.proMonthlyCheckoutUrl,
      yearly: CREEM_CONFIG.proYearlyCheckoutUrl,
    },
  },
};

export interface PlanFeatureRow {
  label: string;
  basic: string;
  pro: string;
  basicIncluded: boolean;
  proIncluded: boolean;
}

export const PLAN_COMPARISON: PlanFeatureRow[] = [
  {
    label: 'Informationssida & CTA',
    basic: 'Ja',
    pro: 'Ja',
    basicIncluded: true,
    proIncluded: true,
  },
  {
    label: 'Grundprofil (vikt, längd, ålder, skador)',
    basic: 'Ja',
    pro: 'Ja',
    basicIncluded: true,
    proIncluded: true,
  },
  {
    label: 'Veckoschema (15 min) & Timer',
    basic: 'Ja',
    pro: 'Ja',
    basicIncluded: true,
    proIncluded: true,
  },
  {
    label: 'Övningsbibliotek',
    basic: 'Grundurval (12 övningar)',
    pro: 'Fullt bibliotek (20) + varianter',
    basicIncluded: true,
    proIncluded: true,
  },
  {
    label: 'Progressionslogg',
    basic: 'Enkel (pass & kroppsvikt)',
    pro: 'Utökad (reps/sek, PR, mått, grafer)',
    basicIncluded: true,
    proIncluded: true,
  },
  {
    label: 'Bilduppladdning (progress & före/efter)',
    basic: 'Låst',
    pro: 'Ja (album & datum)',
    basicIncluded: false,
    proIncluded: true,
  },
  {
    label: 'Export (CSV/JSON)',
    basic: 'Nej',
    pro: 'Ja',
    basicIncluded: false,
    proIncluded: true,
  },
];

export type CheckoutStatus = 'success' | 'cancel' | null;

export function getCheckoutStatusFromUrl(): CheckoutStatus {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const value = params.get('checkout');
  if (value === 'success' || value === 'cancel') return value;
  return null;
}

export function clearCheckoutStatusFromUrl(): void {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  url.searchParams.delete('checkout');
  window.history.replaceState({}, '', url.toString());
}

export function isConfiguredCheckoutUrl(url: string): boolean {
  return Boolean(url) && !url.includes('REPLACE_WITH_');
}

export function buildCreemCheckoutUrl(
  interval: BillingInterval,
  userUid?: string,
  userEmail?: string
): string {
  const baseUrl =
    interval === 'yearly'
      ? CREEM_CONFIG.proYearlyCheckoutUrl
      : CREEM_CONFIG.proMonthlyCheckoutUrl;

  if (!isConfiguredCheckoutUrl(baseUrl)) {
    return baseUrl;
  }

  try {
    const url = new URL(baseUrl);
    if (userUid) url.searchParams.set('reference_id', userUid);
    if (userEmail) url.searchParams.set('customer_email', userEmail);
    const origin = window.location.origin + window.location.pathname;
    url.searchParams.set('success_url', `${origin}?checkout=success`);
    url.searchParams.set('cancel_url', `${origin}?checkout=cancel`);
    return url.toString();
  } catch {
    return baseUrl;
  }
}

export const CREEM_WEBHOOK_SNIPPET = `// Exempel: Firebase Cloud Function (HTTPS) för Creem Webhooks
import * as crypto from 'node:crypto';
import * as admin from 'firebase-admin';
import { onRequest } from 'firebase-functions/v2/https';

admin.initializeApp();
const db = admin.firestore();

export const creemWebhook = onRequest(
  { secrets: ['CREEM_WEBHOOK_SECRET'] },
  async (req, res) => {
    const signature = req.get('creem-signature') ?? '';
    const secret = process.env.CREEM_WEBHOOK_SECRET ?? '';
    const digest = crypto
      .createHmac('sha256', secret)
      .update(req.rawBody)
      .digest('hex');

    if (
      signature.length !== digest.length ||
      !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(digest))
    ) {
      res.status(401).send('Ogiltig signatur');
      return;
    }

    const event = req.body;
    const uid = event.object?.metadata?.uid ?? event.object?.reference_id;
    if (!uid) {
      res.status(400).send('Saknar uid');
      return;
    }

    const userRef = db.collection('users').doc(uid);

    if (
      event.eventType === 'checkout.completed' ||
      event.eventType === 'subscription.active'
    ) {
      await userRef.set(
        {
          plan: 'pro',
          creemCustomerId: event.object.customer?.id ?? null,
          creemSubscriptionId: event.object.id ?? null,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
    }

    if (event.eventType === 'subscription.canceled') {
      await userRef.set(
        {
          plan: 'basic',
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
    }

    res.status(200).json({ received: true });
  }
);`;
