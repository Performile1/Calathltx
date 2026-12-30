// Presentation shape only. No payment keys, bank mandates or provider tokens belong here.
export interface MemberOffer {
  enabled: boolean;
  title: string;
  body: string;
  button: string;
  imageUrl: string;
  terms: string;
  startsAt: string;
  endsAt: string;
  requiresPaid: boolean;
  plans: ('basic' | 'pro')[];
  stock: number;
  shippingIncluded: boolean;
  shippingTerms: string;
}
export interface BillingPolicy {
  currency: string;
  reminderFeeEnabled: boolean;
  reminderFeeMinor: number;
  reminderAfterDays: number;
  reminderTerms: string;
  invoiceRequested: boolean;
  directDebitRequested: boolean;
  wellnessReceiptRequested: boolean;
  businessName: string;
  organisationNumber: string;
  supportEmail: string;
  wellnessInstructions: string;
  providers: {
    id: string;
    name: string;
    country: string;
    requested: boolean;
  }[];
}
export function memberOfferVisible(offer: MemberOffer | null, today: string) {
  return (
    !!offer?.enabled &&
    offer.stock > 0 &&
    offer.startsAt <= today &&
    offer.endsAt >= today
  );
}
