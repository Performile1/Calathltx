import type { ReactNode } from 'react';
import { useI18n } from '../i18n';
import { MemberOnly } from './MemberOnly';
export function MemberDashboard({
  signedIn,
  onSignIn,
  children,
}: {
  signedIn: boolean;
  onSignIn: () => void;
  children: ReactNode;
}) {
  const { locale } = useI18n();
  const sv = locale === 'sv';
  return (
    <section aria-label="Dashboard">
      <div className="mx-auto max-w-6xl px-4 pt-8 pb-4 space-y-4">
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p>
          {sv
            ? 'Din plan, träning, kalender, framsteg och medlemsfunktioner på ett ställe.'
            : 'Your plan, workouts, calendar, progress and membership tools in one place.'}
        </p>
        {signedIn && (
          <nav
            aria-label={sv ? 'Dashboardsektioner' : 'Dashboard sections'}
            className="flex flex-wrap gap-2"
          >
            {[
              ['schema', sv ? 'Min plan' : 'My plan'],
              ['timer', 'Timer'],
              ['ovningar', sv ? 'Övningar' : 'Exercises'],
              [
                'workout-calendar',
                sv ? 'Kalender och framsteg' : 'Calendar and progress',
              ],
              [
                'community',
                sv ? 'Community och belöningar' : 'Community and rewards',
              ],
              ['medlemskap', sv ? 'Medlemskap' : 'Membership'],
            ].map(([id, label]) => (
              <a
                className="experience-button secondary"
                href={`#${id}`}
                key={id}
              >
                {label}
              </a>
            ))}
          </nav>
        )}
      </div>
      <MemberOnly signedIn={signedIn} onSignIn={onSignIn}>
        {children}
      </MemberOnly>
    </section>
  );
}
