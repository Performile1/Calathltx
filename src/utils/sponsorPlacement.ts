import type { Sponsor } from '../types/community';
export const SPONSOR_PLACEMENTS = [
  'community',
  'after-hero',
  'before-exercises',
  'before-membership',
] as const;
export type SponsorPlacement = (typeof SPONSOR_PLACEMENTS)[number];
export const SPONSOR_PLACEMENT_LABELS = {
  en: {
    community: 'Community section (original position)',
    'after-hero': 'After the introduction',
    'before-exercises': 'Before the exercise library',
    'before-membership': 'Before membership plans',
  },
  sv: {
    community: 'Community-sektionen (ursprunglig plats)',
    'after-hero': 'Efter introduktionen',
    'before-exercises': 'Före övningsbiblioteket',
    'before-membership': 'Före medlemskap',
  },
};
export function sponsorsForPlacement(
  sponsors: Sponsor[],
  placement: SponsorPlacement,
  today = new Date().toISOString().slice(0, 10)
) {
  return sponsors.filter(
    (s) =>
      s.enabled &&
      (s.placement ?? 'community') === placement &&
      s.startsAt <= today &&
      s.endsAt >= today
  );
}
