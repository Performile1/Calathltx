import {
  Award,
  CheckCircle2,
  Flame,
  Lock,
  Ruler,
  Timer,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { GAMIFICATION_COPY } from '../data/gamificationI18n';
import { DailyReminderState } from '../hooks/useDailyReminder';
import { useI18n } from '../i18n';
import { BadgeId, GamificationSummary } from '../services/gamificationStore';
import { NotificationSettingsCard } from './DailyReminderBanner';

const BADGE_ICONS: Record<BadgeId, typeof Trophy> = {
  first_rep: CheckCircle2,
  week_warrior: Flame,
  streak_3: Zap,
  streak_5: Flame,
  streak_7: Trophy,
  streak_14: Award,
  streak_30: Trophy,
  volume_10: Award,
  iron_core: Ruler,
  social_spark: Users,
  emom_grinder: Timer,
};

interface GamificationSectionProps {
  summary: GamificationSummary;
  reminder?: DailyReminderState;
  showNotifControls?: boolean;
  compact?: boolean;
}

export function GamificationSection({
  summary,
  reminder,
  showNotifControls = true,
  compact = false,
}: GamificationSectionProps) {
  const { locale } = useI18n();
  const copy = GAMIFICATION_COPY[locale];
  const rankName = copy.ranks[summary.rankIndex] ?? copy.ranks[0];

  const weeklyRatio = Math.min(1, summary.weeklyCount / summary.weeklyTarget);
  const ringRadius = 18;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc * (1 - weeklyRatio);

  return (
    <section
      id="gamification"
      style={{scrollMarginTop:'12rem'}}
      className={
        compact
          ? 'px-4 pt-6 pb-2 sm:px-6'
          : 'border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/35 py-12 sm:py-16'
      }
    >
      <div className={compact ? 'mx-auto max-w-5xl' : 'mx-auto max-w-6xl px-4 sm:px-6 lg:px-8'}>
        {!compact && (
          <div className="mb-8">
            <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              {copy.sectionHeading}
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)]">
              {copy.sectionSub}
            </p>
          </div>
        )}

        {/* Level & XP Overview */}
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold text-[var(--text-muted)]">
                {copy.levelLabel} {summary.level} · {rankName}
              </p>
              <p className="mt-1 font-display text-3xl font-extrabold tracking-tight text-[var(--text-primary)] tabular-nums">
                {summary.totalXp}{' '}
                <span className="text-base font-semibold text-[var(--accent-primary)]">
                  {copy.xpLabel}
                </span>
              </p>
            </div>
            <p className="font-mono-num text-xs font-semibold text-[var(--text-secondary)]">
              {summary.xpIntoLevel} / {summary.xpForNextLevel} {copy.xpLabel} ({summary.progressPct}%)
            </p>
          </div>

          <div
            className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]"
            role="progressbar"
            aria-valuenow={summary.progressPct}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full rounded-full bg-[var(--accent-primary)] transition-[width] duration-300"
              style={{ width: `${Math.max(4, summary.progressPct)}%` }}
            />
          </div>

          {/* 4-column Stats Strip */}
          <div className="mt-6 grid grid-cols-2 divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)] pt-5 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            <div className="pb-4 sm:pb-0 sm:pr-4">
              <p className="text-xs text-[var(--text-muted)]">{copy.todayLabel}</p>
              <p
                className={`mt-1 text-base font-bold ${
                  summary.trainedToday
                    ? 'text-[var(--accent-success)]'
                    : 'text-[var(--accent-warning)]'
                }`}
              >
                {summary.trainedToday ? copy.todayDone : copy.todayPending}
              </p>
            </div>

            <div className="pb-4 pl-4 sm:pb-0 sm:px-4">
              <p className="text-xs text-[var(--text-muted)]">{copy.streakLabel}</p>
              <p className="mt-1 font-display text-xl font-bold text-[var(--text-primary)] tabular-nums">
                {summary.currentStreak}{' '}
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  {copy.daysUnit}
                </span>
              </p>
            </div>

            <div className="pt-4 sm:pt-0 sm:px-4">
              <p className="text-xs text-[var(--text-muted)]">
                {copy.bestStreakLabel}
              </p>
              <p className="mt-1 font-display text-xl font-bold text-[var(--text-primary)] tabular-nums">
                {summary.bestStreak}{' '}
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  {copy.daysUnit}
                </span>
              </p>
            </div>

            <div className="flex items-center justify-between gap-2 pt-4 pl-4 sm:pt-0 sm:pl-4">
              <div>
                <p className="text-xs text-[var(--text-muted)]">
                  {copy.weeklyGoalLabel}
                </p>
                <p className="mt-1 font-display text-xl font-bold text-[var(--text-primary)] tabular-nums">
                  {summary.weeklyCount} / {summary.weeklyTarget}
                </p>
              </div>
              <svg
                width="44"
                height="44"
                viewBox="0 0 44 44"
                className="shrink-0 -rotate-90"
                aria-hidden="true"
              >
                <circle
                  cx="22"
                  cy="22"
                  r={ringRadius}
                  fill="none"
                  stroke="var(--bg-subtle)"
                  strokeWidth="4.5"
                />
                <circle
                  cx="22"
                  cy="22"
                  r={ringRadius}
                  fill="none"
                  stroke="var(--accent-primary)"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  strokeDasharray={ringCirc}
                  strokeDashoffset={ringOffset}
                />
              </svg>
            </div>
          </div>
        </div>

        {/* Achievements Grid */}
        <div className="mt-6">
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
              {copy.achievementsHeading}
            </h3>
            <p className="text-xs text-[var(--text-secondary)] tabular-nums">
              {summary.unlockedCount} / {summary.badges.length} {copy.unlockedOf}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {summary.badges.map((badge) => {
              const Icon = BADGE_ICONS[badge.id];
              const badgeCopy = copy.badges[badge.id];
              return (
                <div
                  key={badge.id}
                  className={`rounded-xl border p-4 transition-colors ${
                    badge.unlocked
                      ? 'border-[var(--accent-primary)]/40 bg-[var(--bg-surface)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)]/40 opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${
                        badge.unlocked
                          ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                          : 'bg-[var(--bg-canvas)] text-[var(--text-muted)]'
                      }`}
                    >
                      {badge.unlocked ? (
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </span>
                    <span className="font-mono-num text-[11px] font-semibold text-[var(--text-muted)]">
                      {badge.current}/{badge.target}
                    </span>
                  </div>
                  <p className="mt-3 text-sm font-bold text-[var(--text-primary)] leading-snug">
                    {badgeCopy.title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {badgeCopy.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Optional Embedded Reminder Controls */}
        {showNotifControls && reminder && (
          <div id="workout-reminders" className="mt-6 scroll-mt-48">
            <NotificationSettingsCard reminder={reminder} />
          </div>
        )}
      </div>
    </section>
  );
}
