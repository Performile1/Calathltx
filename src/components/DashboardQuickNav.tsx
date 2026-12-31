import {
  useDashboardViews,
  DASHBOARD_VIEWS,
  type DashboardViewId,
} from './DashboardViews';
import { revealDashboardTarget } from './DashboardPanel';
import {
  LayoutDashboard,
  Trophy,
  Bell,
  ChartNoAxesCombined,
  Dumbbell,
  Scale,
  Camera,
  MessageCircle,
  Users,
  CalendarDays,
  ClipboardList,
  Timer,
  BookOpen,
  Globe,
  Utensils,
  Heart,
  UserRound,
  ShieldCheck,
  CreditCard,
  type LucideIcon,
} from 'lucide-react';
import { useI18n } from '../i18n';
export const DASHBOARD_SECTIONS = [
  ['gamification', 'XP & achievements', 'XP och prestationer'],
  ['workout-reminders', 'Reminders', 'Påminnelser'],
  ['progression', 'Progress & measurements', 'Framsteg och mått'],
  ['gym-workouts', 'Workouts / gym import', 'Gympass / import'],
  ['body-measurements', 'Log weight', 'Logga vikt'],
  ['progress-photos', 'Progress photos', 'Progressbilder'],
  ['friend-messages', 'Messages', 'Meddelanden'],
  ['vanner', 'Friends', 'Vänner'],
  ['workout-calendar', 'Calendar', 'Kalender'],
  ['schema', 'My plan / edit profile', 'Min plan / redigera profil'],
  ['timer', 'Workout timer', 'Träningstimer'],
  ['ovningar', 'Exercises', 'Övningar'],
  ['community', 'Community & rewards', 'Community och belöningar'],
  ['meal-planner', 'Meal planner', 'Måltidsplanerare'],
  ['recovery-days', 'Recovery & goals', 'Återhämtning och mål'],
  ['family-membership', 'Family membership', 'Familjemedlemskap'],
  ['training-assistant', 'Training assistant', 'Träningsassistent'],
  ['account-data', 'Your data', 'Dina uppgifter'],
  ['medlemskap', 'Membership', 'Medlemskap'],
] as const;
const ICONS: Record<string, LucideIcon> = {
  gamification: Trophy,
  'workout-reminders': Bell,
  progression: ChartNoAxesCombined,
  'gym-workouts': Dumbbell,
  'body-measurements': Scale,
  'progress-photos': Camera,
  'friend-messages': MessageCircle,
  vanner: Users,
  'workout-calendar': CalendarDays,
  schema: ClipboardList,
  timer: Timer,
  ovningar: BookOpen,
  community: Globe,
  'meal-planner': Utensils,
  'recovery-days': Heart,
  'family-membership': Users,
  'training-assistant': MessageCircle,
  'account-data': ShieldCheck,
  medlemskap: CreditCard,
};
export function DashboardQuickNav() {
  const { locale } = useI18n(),
    sv = locale === 'sv';
  const pages = useDashboardViews();
  if (pages)
    return (
      <nav
        aria-label={sv ? 'Dashboardsektioner' : 'Dashboard sections'}
        className="sticky top-16 z-30 border-y border-[var(--border-subtle)] bg-[var(--bg-canvas)]/95 px-4 py-3 backdrop-blur-md"
      >
        <div className="mx-auto max-w-6xl">
          <label className="block text-sm font-semibold lg:hidden">
            {sv ? 'Välj sida' : 'Choose a page'}
            <select
              className="experience-input mt-1"
              value={pages.view}
              onChange={(e) =>
                pages.navigate(e.target.value as DashboardViewId)
              }
            >
              {DASHBOARD_VIEWS.map(([id, en, svText]) => (
                <option key={id} value={id}>
                  {sv ? svText : en}
                </option>
              ))}
            </select>
          </label>
          <div className="hidden lg:flex flex-wrap gap-2">
            {DASHBOARD_VIEWS.map(([id, en, svText]) => {
              const Icon = {
                overview: LayoutDashboard,
                training: Dumbbell,
                progress: ChartNoAxesCombined,
                meals: Utensils,
                recovery: Heart,
                friends: Users,
                community: Globe,
                membership: CreditCard,
                account: ShieldCheck,
              }[id];
              return (
                <a
                  key={id}
                  href={`?${
                    typeof window === 'undefined'
                      ? `page=dashboard&view=${id}`
                      : (() => {
                          const p = new URLSearchParams(window.location.search);
                          p.set('view', id);
                          return p.toString();
                        })()
                  }`}
                  aria-current={pages.view === id ? 'page' : undefined}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
                      return;
                    e.preventDefault();
                    pages.navigate(id);
                  }}
                  className={`inline-flex items-center gap-2 min-h-11 rounded-lg border px-3 text-sm font-semibold ${pages.view === id ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)]' : 'border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)]'}`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {sv ? svText : en}
                </a>
              );
            })}
          </div>
        </div>
      </nav>
    );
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
                revealDashboardTarget(id, true);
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
        <div className="hidden lg:flex gap-2 overflow-x-auto pb-1">
          {DASHBOARD_SECTIONS.map(([id, en, svLabel]) => (
            <a
              key={id}
              onClick={(event) => {
                event.preventDefault();
                window.history.replaceState(
                  null,
                  '',
                  `${window.location.pathname}${window.location.search}#${id}`
                );
                revealDashboardTarget(id, true);
                window.dispatchEvent(new HashChangeEvent('hashchange'));
              }}
              className="inline-flex shrink-0 gap-2 min-h-[44px] items-center rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-xs font-semibold hover:bg-[var(--bg-subtle)] focus-visible:outline focus-visible:outline-2"
              href={`#${id}`}
            >
              {(() => {
                const Icon = ICONS[id] || UserRound;
                return <Icon className="h-4 w-4" aria-hidden="true" />;
              })()}
              {sv ? svLabel : en}
            </a>
          ))}
        </div>
      </div>
    </nav>
  );
}
