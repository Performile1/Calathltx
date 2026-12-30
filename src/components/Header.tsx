import { useState } from 'react';
import {
  Globe,
  LayoutDashboard, Dumbbell, BookOpen, CreditCard, ShoppingBag,
  Menu,
  Moon,
  ShieldCheck,
  Smartphone,
  Sun,
  User,
  X,
} from 'lucide-react';
import { ADMIN_COPY } from '../data/adminI18n';
import { APP_SHELL_COPY } from '../data/appShellI18n';
import { SUPPORTED_LOCALES, useI18n } from '../i18n';
import { AppUser, LOCALE_META, Locale, ThemeMode } from '../types/calcomp';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  theme: ThemeMode;
  user: AppUser | null;
  onToggleTheme: () => void;
  onPrimaryAction: () => void;
  primaryLabel?: string;
  onOpenAuth: () => void;
  onOpenAdmin: () => void;
  canOpenAdmin?: boolean;
  homeLinkPrefix?: string;
  onOpenAppMode: () => void;
}

export function Header({
  theme,
  user,
  onToggleTheme,
  onPrimaryAction,
  primaryLabel,
  onOpenAuth,
  onOpenAdmin,
  canOpenAdmin = false,
  homeLinkPrefix = '',
  onOpenAppMode,
}: HeaderProps) {
  const { locale, setLocale, t } = useI18n();
  const copy = ADMIN_COPY[locale];
  const shellCopy = APP_SHELL_COPY[locale];
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { href: '/?page=dashboard', label: 'Dashboard', icon:LayoutDashboard },
    { href: `${homeLinkPrefix}#ovningar`, label: t.nav.exercises, icon:Dumbbell },
    { href: `${homeLinkPrefix}#blogg`, label: copy.navBlog, icon:BookOpen },
    { href: `${homeLinkPrefix}#medlemskap`, label: t.nav.membership, icon:CreditCard },
    { href: '/?page=shop', label: locale === 'sv' ? 'Webbshop' : 'Shop', icon:ShoppingBag },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line wordmark */}
        <a
          href={`${homeLinkPrefix}#top`}
          className="font-display text-xl font-extrabold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0"
        >
          calathltx.com
        </a>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav
          aria-label={t.nav.mainNavLabel}
          className="hidden lg:flex items-center gap-3 text-sm font-medium text-[var(--text-secondary)]"
        >
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[var(--text-primary)] hover:underline underline-offset-8 decoration-[var(--accent-primary)] decoration-2"
            >
              <link.icon className="h-4 w-4 shrink-0" aria-hidden="true"/><span>{link.label}</span>
            </a>
          ))}
        </nav>

        {/* Zone 3: Language switcher + Day/Night toggle + Account/Admin + Primary action */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="relative hidden sm:inline-flex items-center">
            <Globe
              className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <select
              aria-label={t.nav.languageLabel}
              value={locale}
              onChange={(e) => setLocale(e.target.value as Locale)}
              className="h-9 cursor-pointer appearance-none rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-8 pr-6 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)]"
            >
              {SUPPORTED_LOCALES.map((code) => (
                <option key={code} value={code}>
                  {LOCALE_META[code].label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'day' ? t.nav.nightMode : t.nav.dayMode}
            title={theme === 'day' ? 'Night Mode' : 'Day Mode'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] shrink-0 cursor-pointer"
          >
            {theme === 'day' ? (
              <Moon className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Sun className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          {canOpenAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              aria-label={copy.navAdmin}
              title={copy.navAdmin}
              className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] text-[var(--accent-primary)] transition-colors hover:border-[var(--accent-primary)] shrink-0 cursor-pointer"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={onOpenAppMode}
            aria-label={shellCopy.openAppBtn}
            title={shellCopy.openAppBtn}
            className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] shrink-0 cursor-pointer"
          >
            <Smartphone className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onOpenAuth}
            aria-label={copy.accountBtn}
            title={user ? user.displayName : copy.accountBtn}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] shrink-0 cursor-pointer"
          >
            <User className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onPrimaryAction}
            className="hidden sm:inline-flex h-9 items-center justify-center rounded-lg bg-[var(--accent-primary)] px-4 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-primary-hover)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {primaryLabel || t.nav.startBtn}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? t.nav.closeMenu : t.nav.openMenu}
            aria-expanded={mobileOpen}
            className="inline-flex lg:hidden h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] shrink-0 cursor-pointer"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label={t.nav.mobileNavLabel}
          className="lg:hidden border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3"
        >
          <div className="mb-3 flex items-center gap-1 rounded-lg bg-[var(--bg-subtle)] p-1">
            {SUPPORTED_LOCALES.map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLocale(code)}
                className={`flex-1 min-h-[36px] rounded-md text-xs font-semibold cursor-pointer ${
                  locale === code
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {LOCALE_META[code].label}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-1">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="flex min-h-[44px] items-center gap-2 rounded-lg px-3 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
              >
                <link.icon className="h-4 w-4 shrink-0" aria-hidden="true"/><span>{link.label}</span>
              </a>
            ))}
            {canOpenAdmin && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAdmin();
                }}
                className="flex min-h-[44px] items-center gap-2 rounded-lg px-3 text-sm font-semibold text-[var(--accent-primary)] hover:bg-[var(--bg-subtle)]"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>{copy.navAdmin}</span>
              </button>
            )}
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAppMode();
                }}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 text-sm font-semibold text-[var(--text-primary)] cursor-pointer"
              >
                <Smartphone className="h-4 w-4" aria-hidden="true" />
                <span>{shellCopy.openAppBtn}</span>
              </button>
              <PWAInstallButton variant="secondary" className="w-full" />
            </div>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onPrimaryAction();
              }}
              className="mt-2 flex min-h-[44px] w-full items-center justify-center rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-semibold text-white"
            >
              {primaryLabel || t.nav.startBtn}
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
