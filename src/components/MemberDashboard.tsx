import { useMealCopy } from '../i18n/meals';
import {
  DashboardViews,
  useDashboardViews,
  DASHBOARD_VIEWS,
} from './DashboardViews';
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
    <DashboardViews>
      <section aria-label="Dashboard" className="member-workspace">
        <div className="mx-auto max-w-6xl px-4 pt-8 pb-4 space-y-4">
          <DashboardPageTitle />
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
    </DashboardViews>
  );
}

function DashboardPageTitle() {
  const mt = useMealCopy();
  const nav = useDashboardViews(),
    { locale } = useI18n();
  const page = DASHBOARD_VIEWS.find(([id]) => id === nav?.view);
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-[var(--text-muted)]">
        Dashboard
      </p>
      <h1 id="dashboard-page-title" className="scroll-mt-36 text-3xl font-bold">
        {page ? mt(page[1]) : 'Dashboard'}
      </h1>
    </div>
  );
}
