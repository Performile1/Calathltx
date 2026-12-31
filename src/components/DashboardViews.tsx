import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
export const DASHBOARD_VIEWS = [
  ['overview', 'Overview', 'Översikt'],
  ['training', 'Training & plan', 'Träning och plan'],
  ['progress', 'Progress & calendar', 'Framsteg och kalender'],
  ['meals', 'Meals & nutrition', 'Måltider och näring'],
  ['recovery', 'Recovery & goals', 'Återhämtning och mål'],
  ['friends', 'Friends & messages', 'Vänner och meddelanden'],
  ['community', 'Community & rewards', 'Community och belöningar'],
  ['membership', 'Membership & family', 'Medlemskap och familj'],
  ['account', 'Your data', 'Dina uppgifter'],
] as const;
export type DashboardViewId = (typeof DASHBOARD_VIEWS)[number][0];
const targets: Record<string, DashboardViewId> = {
  gamification: 'overview',
  'workout-reminders': 'overview',
  'daily-focus': 'overview',
  schema: 'training',
  timer: 'training',
  ovningar: 'training',
  progression: 'progress',
  'gym-workouts': 'progress',
  'body-measurements': 'progress',
  'progress-photos': 'progress',
  'workout-calendar': 'progress',
  'meal-planner': 'meals',
  'meal-editor': 'meals',
  'recovery-days': 'recovery',
  vanner: 'friends',
  'friend-messages': 'friends',
  community: 'community',
  medlemskap: 'membership',
  'family-membership': 'membership',
  'account-data': 'account',
};
export const dashboardTargetView = (id: string) => targets[id] || null;
export const isDashboardView = (v: unknown): v is DashboardViewId =>
  DASHBOARD_VIEWS.some(([id]) => v === id);
export function viewFromUrl(url: URL): DashboardViewId {
  let hash = '';
  try {
    hash = decodeURIComponent(url.hash.slice(1));
  } catch {}
  return (
    dashboardTargetView(hash) ||
    (isDashboardView(url.searchParams.get('view'))
      ? (url.searchParams.get('view') as DashboardViewId)
      : 'overview')
  );
}
const Context = createContext<{
  view: DashboardViewId;
  navigate: (view: DashboardViewId, target?: string) => void;
} | null>(null);
export const useDashboardViews = () => useContext(Context);
/** Single mounted set of private components; changing view never reloads or
 * remounts them. Session teardown remains owned by PrivateMemberSession. */
export function DashboardViews({ children }: { children: ReactNode }) {
  const [view, setView] = useState<DashboardViewId>(() =>
    typeof window === 'undefined'
      ? 'overview'
      : viewFromUrl(new URL(window.location.href))
  );
  function navigate(next: DashboardViewId, target?: string) {
    const url = new URL(window.location.href);
    url.searchParams.set('view', next);
    url.hash = target || '';
    if (url.href !== window.location.href)
      window.history.pushState(null, '', url);
    setView(next);
    window.requestAnimationFrame(() => {
      const element = document.getElementById(target || 'dashboard-page-title');
      if (element) {
        element.tabIndex = -1;
        element.focus({ preventScroll: true });
        element.scrollIntoView?.({ block: 'start', behavior: 'auto' });
      }
    });
  }
  useEffect(() => {
    const history = () => {
      setView(viewFromUrl(new URL(window.location.href)));
      window.requestAnimationFrame(() => {
        let hash = '';
        try {
          hash = decodeURIComponent(window.location.hash.slice(1));
        } catch {}
        const target = document.getElementById(
          dashboardTargetView(hash) ? hash : 'dashboard-page-title'
        );
        if (target) {
          target.tabIndex = -1;
          target.focus({ preventScroll: true });
          target.scrollIntoView?.({ block: 'start', behavior: 'auto' });
        }
      });
    };
    const target = (event: Event) => {
      const id = (event as CustomEvent<string>).detail,
        next = dashboardTargetView(id);
      if (next) navigate(next, id);
    };
    const links = (e: MouseEvent) => {
      if (
        e.defaultPrevented ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      )
        return;
      const a = (e.target as Element).closest?.('a[href^="#"]'),
        id = a?.getAttribute('href')?.slice(1),
        next = id && dashboardTargetView(id);
      if (next) {
        e.preventDefault();
        navigate(next, id);
      }
    };
    window.addEventListener('popstate', history);
    window.addEventListener('hashchange', history);
    window.addEventListener('dashboard-target', target);
    document.addEventListener('click', links);
    return () => {
      window.removeEventListener('popstate', history);
      window.removeEventListener('hashchange', history);
      window.removeEventListener('dashboard-target', target);
      document.removeEventListener('click', links);
    };
  }, []);
  return (
    <Context.Provider value={{ view, navigate }}>{children}</Context.Provider>
  );
}
export function DashboardView({
  page,
  children,
}: {
  page: DashboardViewId | DashboardViewId[];
  children: ReactNode;
}) {
  const nav = useDashboardViews();
  const allowed = Array.isArray(page) ? page : [page];
  return nav ? (
    <div
      hidden={!allowed.includes(nav.view)}
      data-dashboard-view={allowed.join(' ')}
    >
      {children}
    </div>
  ) : (
    <>{children}</>
  );
}
