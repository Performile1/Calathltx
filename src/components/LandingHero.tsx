import { HeroGoalPicker } from './HeroGoalPicker';
import type { FunnelGoal } from '../types/calcomp';
import { useState } from 'react';
import { ArrowDown, ArrowRight, Smartphone, User } from 'lucide-react';
import { APP_SHELL_COPY } from '../data/appShellI18n';
import { HERO_IMAGE_URL } from '../data/exercises';
import { useI18n } from '../i18n';
import { AppUser, UserPlan } from '../types/calcomp';
import { PWAInstallButton } from './PWAInstallButton';

interface LandingHeroProps {
  user: AppUser | null;
  goal: FunnelGoal;
  onSelectGoal: (goal: FunnelGoal) => void;
  plan: UserPlan;
  completedCount: number;
  onBuildSchedule: () => void;
  onComparePlans: () => void;
  onOpenAuth: () => void;
  onOpenAppMode: () => void;
}

export function LandingHero({
  user,
  goal,
  onSelectGoal,
  plan,
  completedCount,
  onBuildSchedule,
  onComparePlans,
  onOpenAuth,
  onOpenAppMode,
}: LandingHeroProps) {
  const { locale, t, formatNumber } = useI18n();
  const shellCopy = APP_SHELL_COPY[locale];
  const [imgError, setImgError] = useState(false);

  return (
    <section id="top" className="border-b border-[var(--border-subtle)]">
      <div className="mx-auto max-w-6xl px-4 pb-12 pt-8 sm:px-6 sm:pt-12 lg:px-8 lg:pb-16 lg:pt-14">
        {/* Quiet meta bar above hero split */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4 text-sm text-[var(--text-secondary)]">
          <div className="flex flex-wrap items-center gap-2">
            <span>{t.hero.stripTime}</span>
            <span aria-hidden="true">·</span>
            <span>{t.hero.stripNoEquip}</span>
            <span aria-hidden="true">·</span>
            <span>{t.hero.stripAdapted}</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {user && (
              <>
                <span className="tabular-nums text-[var(--text-secondary)]">
                  {formatNumber(completedCount, 0)} {t.hero.loggedWorkouts}
                </span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-1.5 font-medium text-[var(--text-primary)] hover:text-[var(--accent-primary)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <User className="h-4 w-4" aria-hidden="true" />
              <span>
                {user
                  ? `${user.displayName} (${plan === 'pro' ? 'Pro' : 'Basic'})`
                  : t.hero.accountLabel}
              </span>
            </button>
          </div>
        </div>

        {/* 2-column hero split */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch lg:gap-12">
          <div className="flex flex-col justify-center lg:col-span-6">
            <h1 className="font-display text-[clamp(2.25rem,4.3vw,3.75rem)] font-extrabold leading-[1.06] tracking-tight text-[var(--text-primary)]">
              {t.hero.headline}
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
              {t.hero.subtitle}
            </p>

            <HeroGoalPicker
              locale={locale}
              goal={goal}
              onSelect={onSelectGoal}
            />

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={onBuildSchedule}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-primary-hover)] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{t.hero.ctaPrimary}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onComparePlans}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-3 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{t.hero.ctaSecondary}</span>
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="mt-5 text-xs text-[var(--text-muted)]">
              {t.hero.localNotice}
            </p>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[260px] overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] sm:min-h-[340px]">
              {!imgError ? (
                <img
                  src={HERO_IMAGE_URL}
                  alt={t.hero.heroImgAlt}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="h-full w-full object-cover lg:h-full"
                />
              ) : (
                <div className="flex h-full min-h-[280px] flex-col items-center justify-center bg-[var(--bg-subtle)] p-8 text-center">
                  <p className="font-display text-2xl font-bold text-[var(--text-primary)]">
                    15:00
                  </p>
                  <p className="mt-2 text-sm text-[var(--text-secondary)]">
                    0:00–1:30 · 1:30–13:30 · 13:30–15:00
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Full-width core 15-minute workout structure strip */}
        <div
          id="upplagg"
          className="mt-12 scroll-mt-24 border-t border-[var(--border-subtle)] pt-10"
        >
          <div className="mb-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              {t.hero.structureHeading}
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              {t.hero.structureSub}
            </p>
          </div>

          <div className="grid grid-cols-1 divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] md:grid-cols-3 md:divide-x md:divide-y-0">
            {t.hero.phases.map((phase) => (
              <div key={phase.step} className="p-6">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-mono-num text-sm font-semibold text-[var(--accent-primary)]">
                    {phase.step}. {phase.timeRange}
                  </span>
                </div>
                <h3 className="mt-2 font-display text-xl font-bold text-[var(--text-primary)]">
                  {phase.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {phase.desc}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Dedicated iOS & Android App launch strip */}
        <div className="mt-6 flex flex-col gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/55 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <img
              src="/pwa-192x192.png"
              alt="calathltx app"
              className="h-11 w-11 shrink-0 rounded-xl border border-[var(--border-subtle)]"
            />
            <div>
              <p className="font-display text-sm font-bold text-[var(--text-primary)]">
                {shellCopy.heroStripLabel}
              </p>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                {shellCopy.heroStripBody}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenAppMode}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[var(--text-primary)] px-4 py-2 text-sm font-semibold text-[var(--bg-canvas)] transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Smartphone className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{shellCopy.openAppBtn}</span>
            </button>
            <PWAInstallButton variant="secondary" />
          </div>
        </div>
      </div>
    </section>
  );
}
