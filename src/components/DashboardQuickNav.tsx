import { useI18n } from '../i18n';
export const DASHBOARD_SECTIONS = [
  ['gamification', 'XP & achievements', 'XP och prestationer'],
  ['workout-reminders', 'Reminders', 'Påminnelser'],
  ['progression', 'Progress & measurements', 'Framsteg och mått'],
  ['gym-workouts','Workouts / gym import','Gympass / import'],
  ['body-measurements', 'Log weight', 'Logga vikt'],
  ['progress-photos', 'Progress photos', 'Progressbilder'],
  ['friend-messages','Messages','Meddelanden'],
  ['vanner', 'Friends', 'Vänner'],
  ['workout-calendar', 'Calendar', 'Kalender'],
  ['schema', 'My plan / edit profile', 'Min plan / redigera profil'],
  ['timer', 'Workout timer', 'Träningstimer'],
  ['ovningar', 'Exercises', 'Övningar'],
  ['community', 'Community & rewards', 'Community och belöningar'],
  ['meal-planner','Meal planner','Måltidsplanerare'],
  ['recovery-days','Recovery & goals','Återhämtning och mål'],
  ['family-membership','Family membership','Familjemedlemskap'],
  ['training-assistant','Training assistant','Träningsassistent'],
  ['account-data','Your data','Dina uppgifter'],
  ['medlemskap', 'Membership', 'Medlemskap'],
] as const;
export function DashboardQuickNav() {
  const { locale } = useI18n(),
    sv = locale === 'sv';
  return (
    <nav
      aria-label={sv ? 'Dashboardsektioner' : 'Dashboard sections'}
      className="sticky top-16 z-30 border-y border-[var(--border-subtle)] bg-[var(--bg-canvas)]/95 px-4 py-3 backdrop-blur-md"
    >
      <div className="mx-auto max-w-6xl">
        <label className="block lg:hidden text-sm font-semibold">
          {sv ? 'Gå till avsnitt' : 'Jump to section'}
          <select
            className="experience-input mt-1 w-full"
            value=""
            onChange={(e) => {
              const id = e.target.value;
              if (DASHBOARD_SECTIONS.some(([key]) => key === id)) {
                window.location.hash = id;
                const target = document.getElementById(id);
                if (target) {
                  target.tabIndex = -1;
                  target.focus({ preventScroll: true });
                }
              }
            }}
          >
            <option value="" disabled>
              {sv ? 'Välj avsnitt…' : 'Choose a section…'}
            </option>
            {DASHBOARD_SECTIONS.map(([id, en, svLabel]) => (
              <option key={id} value={id}>
                {sv ? svLabel : en}
              </option>
            ))}
          </select>
        </label>
        <div className="hidden lg:flex flex-wrap gap-2">
          {DASHBOARD_SECTIONS.map(([id, en, svLabel]) => (
            <a
              key={id}
              className="inline-flex min-h-[40px] items-center rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-xs font-semibold hover:bg-[var(--bg-subtle)] focus-visible:outline focus-visible:outline-2"
              href={`#${id}`}
            >
              {sv ? svLabel : en}
            </a>
          ))}
        </div>
      </div>
    </nav>
  );
}
