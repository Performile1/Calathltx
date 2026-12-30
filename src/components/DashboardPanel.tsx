import { useEffect, useRef, type ReactNode } from 'react';
import { ChevronDown, type LucideIcon } from 'lucide-react';
/** Open nested disclosures before scrolling; never unmount private editors. */
export function revealDashboardTarget(id: string, focus = false) {
  const target = document.getElementById(id);
  if (!target) return;
  let ancestor = target.parentElement;
  while (ancestor) {
    if (ancestor.tagName === 'DETAILS')
      (ancestor as HTMLDetailsElement).open = true;
    ancestor = ancestor.parentElement;
  }
  if (target.tagName === 'DETAILS') (target as HTMLDetailsElement).open = true;
  if (focus) {
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
  }
  target.scrollIntoView?.({
    behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      ? 'auto'
      : 'smooth',
    block: 'start',
  });
}
export function DashboardPanel({
  title,
  description,
  icon: Icon,
  children,
  defaultOpen = false,
}: {
  title: string;
  description: string;
  icon: LucideIcon;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const reveal = () => {
      let id: string;
      try {
        id = decodeURIComponent(window.location.hash.slice(1));
      } catch {
        return;
      }
      if (id) {
        const target = document.getElementById(id);
        if (target && ref.current?.contains(target)) revealDashboardTarget(id);
      }
    };
    reveal();
    window.addEventListener('hashchange', reveal);
    const click = (event: MouseEvent) => {
      const a = (event.target as Element).closest?.('a[href^="#"]');
      const id = a?.getAttribute('href')?.slice(1);
      if (id) {
        const target = document.getElementById(id);
        if (target && ref.current?.contains(target)) revealDashboardTarget(id);
      }
    };
    document.addEventListener('click', click);
    const errors = () => {
      if (ref.current?.querySelector('[role="alert"]')) ref.current.open = true;
    };
    const observer = new MutationObserver(errors);
    if (ref.current)
      observer.observe(ref.current, {
        subtree: true,
        childList: true,
        characterData: true,
      });
    errors();
    return () => {
      observer.disconnect();
      window.removeEventListener('hashchange', reveal);
      document.removeEventListener('click', click);
    };
  }, []);
  return (
    <details
      ref={ref}
      open={defaultOpen}
      className="dashboard-panel mx-auto my-4 max-w-6xl rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
      data-dashboard-panel
    >
      <summary className="flex min-h-[76px] cursor-pointer list-none items-center gap-3 rounded-2xl px-4 py-4 sm:px-6">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-base font-bold">{title}</span>
          <span className="mt-0.5 block text-sm text-[var(--text-secondary)]">
            {description}
          </span>
        </span>
        <ChevronDown
          className="dashboard-panel-chevron h-5 w-5 shrink-0 text-[var(--text-muted)]"
          aria-hidden="true"
        />
      </summary>
      <div className="border-t border-[var(--border-subtle)]">{children}</div>
    </details>
  );
}
