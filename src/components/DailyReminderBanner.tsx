import { Bell, BellOff, BellRing, Flame, X } from 'lucide-react';
import { GAMIFICATION_COPY } from '../data/gamificationI18n';
import { DailyReminderState } from '../hooks/useDailyReminder';
import { useI18n } from '../i18n';

interface DailyReminderBannerProps {
  reminder: DailyReminderState;
  onStartWorkout: () => void;
  compact?: boolean;
}

export function DailyReminderBanner({
  reminder,
  onStartWorkout,
  compact = false,
}: DailyReminderBannerProps) {
  const { locale } = useI18n();
  const copy = GAMIFICATION_COPY[locale];

  if (!reminder.bannerVisible) return null;

  const needsEnable =
    !reminder.settings.enabled && reminder.permission !== 'unsupported';

  return (
    <div
      role="status"
      className={`border-b border-[var(--accent-primary)]/25 bg-[var(--accent-soft)]/70 ${
        compact ? 'px-4 py-3 sm:px-6' : ''
      }`}
    >
      <div
        className={`${
          compact ? 'max-w-5xl' : 'mx-auto max-w-6xl px-4 py-3 sm:px-6 lg:px-8'
        } mx-auto flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between`}
      >
        <div className="flex items-start gap-2.5 min-w-0">
          <Flame
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="text-sm font-bold text-[var(--text-primary)]">
              {copy.bannerTitle}
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              {copy.bannerBody}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onStartWorkout}
            className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-[var(--accent-primary)] px-4 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-primary-hover)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copy.bannerStartBtn}
          </button>

          {needsEnable && reminder.permission !== 'denied' && (
            <button
              type="button"
              onClick={() => void reminder.enableOrToggle()}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Bell className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{copy.bannerEnableBtn}</span>
            </button>
          )}

          <button
            type="button"
            onClick={reminder.dismissBannerToday}
            aria-label={copy.bannerDismiss}
            title={copy.bannerDismiss}
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]/70 hover:text-[var(--text-primary)] shrink-0 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

interface NotificationSettingsCardProps {
  reminder: DailyReminderState;
}

export function NotificationSettingsCard({
  reminder,
}: NotificationSettingsCardProps) {
  const { locale } = useI18n();
  const copy = GAMIFICATION_COPY[locale];
  const { settings, permission, testFeedback } = reminder;

  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent-primary)]">
            {settings.enabled ? (
              <BellRing className="h-4 w-4" aria-hidden="true" />
            ) : (
              <BellOff className="h-4 w-4" aria-hidden="true" />
            )}
          </span>
          <div>
            <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
              {copy.notifCardTitle}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              {copy.notifCardBody}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={permission === 'unsupported' || permission === 'denied'}
          onClick={() => void reminder.enableOrToggle()}
          className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-4 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
            settings.enabled
              ? 'border border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] text-[var(--accent-primary)]'
              : 'bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-primary-hover)]'
          }`}
        >
          <Bell className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            {settings.enabled ? copy.notifToggleOn : copy.notifToggleOff}
          </span>
        </button>
      </div>

      {permission === 'denied' && (
        <p className="mt-3 text-xs text-[var(--accent-warning)]">
          {copy.notifBlocked}
        </p>
      )}
      {permission === 'unsupported' && (
        <p className="mt-3 text-xs text-[var(--text-muted)]">
          {copy.notifUnsupported}
        </p>
      )}

      <div className="mt-4 flex flex-col gap-3 border-t border-[var(--border-subtle)] pt-4 sm:flex-row sm:items-center sm:justify-between">
        <label className="flex items-center gap-2.5 text-xs font-medium text-[var(--text-secondary)]">
          <span>{copy.notifTimeLabel}</span>
          <input
            type="time"
            value={settings.reminderTime}
            onChange={(e) => reminder.setReminderTime(e.target.value)}
            className="min-h-[40px] rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 font-mono-num text-xs font-semibold text-[var(--text-primary)]"
          />
        </label>

        {permission !== 'unsupported' && permission !== 'denied' && (
          <div className="flex items-center gap-3">
            {testFeedback && (
              <span className="text-xs font-medium text-[var(--accent-success)]">
                {testFeedback}
              </span>
            )}
            <button
              type="button"
              onClick={() => void reminder.sendTestNow()}
              className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copy.notifTestBtn}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
