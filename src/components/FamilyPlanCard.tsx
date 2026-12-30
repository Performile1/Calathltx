import { useCommunity } from '../context/CommunityContext';
import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { FEATURE_DEFAULTS } from '../../functions/wellnessDomain';
export function FamilyPlanCard() {
  const { readOnly } = useCommunity();
  const [family, setFamily] = useState<typeof FEATURE_DEFAULTS.family | null>(
    null
  );
  useEffect(
    () =>
      readOnly
        ? undefined
        : onSnapshot(
            doc(db, 'settings/memberFeatures'),
            (s) => setFamily(s.data()?.family || null),
            () => setFamily(null)
          ),
    [readOnly]
  );
  if (!family?.enabled) return null;
  return (
    <aside className="experience-card my-6 space-y-3">
      <h3 className="text-xl font-bold">
        Familjemedlemskap / Family membership
      </h3>
      <p>
        {family.seats} vuxna med egna privata konton · {family.plan}
      </p>
      <p>
        {(family.monthlyMinor / 100).toFixed(2)} {family.currency}/månad ·{' '}
        {(family.yearlyMinor / 100).toFixed(2)} {family.currency}/år
      </p>
      <p className="whitespace-pre-wrap">{family.terms}</p>
      <a
        className="experience-button inline-block"
        href="/?page=dashboard#family-membership"
      >
        Visa familj i Dashboard / Manage family
      </a>
      <p className="text-xs">
        Separat betalningsbekräftelse krävs. Ingen annan vuxens hälsodata delas
        med betalaren.
      </p>
    </aside>
  );
}
