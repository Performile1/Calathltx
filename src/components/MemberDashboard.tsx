import type { ReactNode } from 'react';
import { useI18n } from '../i18n';
import { DashboardQuickNav } from './DashboardQuickNav';
import { MemberOnly } from './MemberOnly';
export function MemberDashboard({
  signedIn,
  onSignIn,
  children,
  onboarding,
}: {
  signedIn: boolean;
  onSignIn: () => void;
  children: ReactNode;
  onboarding?: ReactNode;
}) {
  const { locale } = useI18n();
  const sv = locale === 'sv';
  if (signedIn && onboarding)
    return <section aria-label="Dashboard">{onboarding}</section>;
  return (
    <section aria-label="Dashboard" className="member-workspace">
      <div className="mx-auto max-w-6xl px-4 pt-8 pb-4 space-y-4">
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p>
          {sv
            ? 'Din plan, träning, kalender, framsteg och medlemsfunktioner på ett ställe.'
            : 'Your plan, workouts, calendar, progress and membership tools in one place.'}
        </p>
      </div>
      {signedIn && <DashboardQuickNav />}
      <MemberOnly signedIn={signedIn} onSignIn={onSignIn}>
        <div className="member-content">{children}</div>
      </MemberOnly>
    </section>
  );
}
