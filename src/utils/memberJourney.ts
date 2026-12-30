import type { UserProfile } from '../types/calcomp';
/** Completion comes from the member's saved profile, never a local demo role. */
export function needsPlanSetup(
  profile: Pick<UserProfile, 'onboardingCompletedAt'>
) {
  return (
    !profile.onboardingCompletedAt ||
    !Number.isFinite(Date.parse(profile.onboardingCompletedAt))
  );
}
export function onboardingDestination({
  verified,
  signedIn,
  incomplete,
  page,
  app,
}: {
  verified: boolean;
  signedIn: boolean;
  incomplete: boolean;
  page: string | null;
  app: boolean;
}) {
  // Respect explicit shop/privacy visits and installed-app navigation.
  return verified &&
    signedIn &&
    incomplete &&
    !app &&
    page !== 'dashboard' &&
    page !== 'privacy' &&
    page !== 'shop'
    ? 'dashboard'
    : null;
}
