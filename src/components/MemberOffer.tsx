import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { useI18n } from '../i18n';
import {
  memberOfferVisible,
  type MemberOffer as Offer,
} from '../utils/commercePolicy';
export function MemberOfferCard({
  offer,
  today = new Date().toISOString().slice(0, 10),
}: {
  offer: Offer | null;
  today?: string;
}) {
  const { locale } = useI18n(),
    sv = locale === 'sv';
  if (!memberOfferVisible(offer, today) || !offer) return null;
  return (
    <section
      className="w-full bg-[var(--accent-soft)] border-y border-[var(--border-subtle)] py-10"
      aria-label="Calathltx membership offer"
    >
      <div className="mx-auto max-w-6xl px-4 space-y-4">
        <p className="text-xs uppercase tracking-wide">
          Calathltx · {sv ? 'Medlemserbjudande' : 'Membership offer'}
        </p>
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-3">
            <h2 className="text-3xl font-bold">{offer.title}</h2>
            <p className="whitespace-pre-wrap">{offer.body}</p>
            <p className="font-semibold">
              {offer.requiresPaid
                ? sv
                  ? 'Betalt medlemskap krävs'
                  : 'Paid membership required'
                : sv
                  ? 'Kampanjen kräver inte betalt medlemskap'
                  : 'Paid membership not required by this campaign'}{' '}
              · {offer.plans.join(' / ')}
            </p>
            <p>
              {offer.shippingIncluded
                ? sv
                  ? 'Frakt ingår enligt villkoren'
                  : 'Shipping included under terms'
                : sv
                  ? 'Se fraktvillkor'
                  : 'See shipping terms'}
            </p>
            <a className="experience-button" href="/?page=dashboard#medlemskap">
              {offer.button}
            </a>
            <p className="text-xs">
              {sv
                ? 'Ansökan och betalning ska granskas innan mattan bekräftas. Ingen partnerpoäng eller automatisk leverans.'
                : 'Eligibility and payment reviewed before mat confirmation. No partner points or automatic shipment.'}
            </p>
          </div>
          {offer.imageUrl && (
            <img
              className="max-h-80 w-full object-contain"
              src={offer.imageUrl}
              alt={offer.title}
            />
          )}
        </div>
        <details>
          <summary>
            {sv ? 'Kampanj- och leveransvillkor' : 'Campaign & delivery terms'}
          </summary>
          <p className="whitespace-pre-wrap">{offer.terms}</p>
          <p className="whitespace-pre-wrap">{offer.shippingTerms}</p>
          <p>
            {sv ? 'Gäller till' : 'Ends'} {offer.endsAt} ·{' '}
            {sv ? 'Manuellt uppdaterat lager' : 'Manually maintained stock'}:{' '}
            {offer.stock}
          </p>
        </details>
      </div>
    </section>
  );
}
export function MemberOffer() {
  const [offer, setOffer] = useState<Offer | null>(null);
  useEffect(
    () =>
      onSnapshot(
        doc(db, 'settings/memberOffer'),
        (s) => setOffer(s.exists() ? (s.data() as Offer) : null),
        () => setOffer(null)
      ),
    []
  );
  return <MemberOfferCard offer={offer} />;
}
