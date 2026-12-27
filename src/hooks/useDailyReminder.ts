import { useCallback, useEffect, useState } from 'react';
import { GAMIFICATION_COPY } from '../data/gamificationI18n';
import {
  BrowserNotifPermission,
  NotificationSettings,
  getCurrentHHMM,
  getNotificationPermission,
  getTodayIso,
  hasWorkoutToday,
  loadDismissedDate,
  loadNotificationSettings,
  requestReminderPermission,
  saveDismissedDate,
  saveNotificationSettings,
  sendDailyWorkoutNotification,
} from '../services/gamificationStore';
import { Locale, WorkoutLog } from '../types/calcomp';

export interface DailyReminderState {
  settings: NotificationSettings;
  permission: BrowserNotifPermission;
  trainedToday: boolean;
  bannerVisible: boolean;
  testFeedback: string | null;
  enableOrToggle: () => Promise<void>;
  setReminderTime: (time: string) => void;
  sendTestNow: () => Promise<void>;
  dismissBannerToday: () => void;
}

export function useDailyReminder(
  isLoggedIn: boolean,
  workouts: WorkoutLog[],
  locale: Locale
): DailyReminderState {
  const [settings, setSettings] = useState<NotificationSettings>(() =>
    loadNotificationSettings()
  );
  const [permission, setPermission] = useState<BrowserNotifPermission>(() =>
    getNotificationPermission()
  );
  const [dismissedDate, setDismissedDate] = useState<string | null>(() =>
    loadDismissedDate()
  );
  const [testFeedback, setTestFeedback] = useState<string | null>(null);

  const today = getTodayIso();
  const trainedToday = hasWorkoutToday(workouts);
  const bannerVisible = isLoggedIn && !trainedToday && dismissedDate !== today;

  // Check every 60s whether a scheduled daily notification should fire
  useEffect(() => {
    if (!isLoggedIn || !settings.enabled || trainedToday) return;
    if (getNotificationPermission() !== 'granted') return;

    const copy = GAMIFICATION_COPY[locale];

    const checkAndFire = async () => {
      const currentToday = getTodayIso();
      if (settings.lastNotifiedDate === currentToday) return;
      if (hasWorkoutToday(workouts)) return;
      if (getCurrentHHMM() < settings.reminderTime) return;

      const sent = await sendDailyWorkoutNotification(
        copy.pushTitle,
        copy.pushBody
      );
      if (sent) {
        setSettings((prev) => {
          const next = { ...prev, lastNotifiedDate: currentToday };
          saveNotificationSettings(next);
          return next;
        });
      }
    };

    void checkAndFire();
    const timer = window.setInterval(() => {
      void checkAndFire();
    }, 60_000);

    return () => window.clearInterval(timer);
  }, [isLoggedIn, settings.enabled, settings.reminderTime, settings.lastNotifiedDate, trainedToday, workouts, locale]);

  const enableOrToggle = useCallback(async () => {
    setTestFeedback(null);
    if (settings.enabled) {
      const next = { ...settings, enabled: false };
      setSettings(next);
      saveNotificationSettings(next);
      return;
    }

    const perm = await requestReminderPermission();
    setPermission(perm);
    if (perm === 'granted') {
      const next = { ...settings, enabled: true };
      setSettings(next);
      saveNotificationSettings(next);
    }
  }, [settings]);

  const setReminderTime = useCallback((time: string) => {
    if (!/^\d{2}:\d{2}$/.test(time)) return;
    setSettings((prev) => {
      const next = { ...prev, reminderTime: time };
      saveNotificationSettings(next);
      return next;
    });
  }, []);

  const sendTestNow = useCallback(async () => {
    const copy = GAMIFICATION_COPY[locale];
    setTestFeedback(null);
    let perm = getNotificationPermission();
    if (perm === 'default') {
      perm = await requestReminderPermission();
      setPermission(perm);
    }
    if (perm !== 'granted') return;

    const sent = await sendDailyWorkoutNotification(
      copy.pushTitle,
      copy.pushBody
    );
    if (sent) {
      setTestFeedback(copy.notifTestSent);
      window.setTimeout(() => setTestFeedback(null), 4000);
    }
  }, [locale]);

  const dismissBannerToday = useCallback(() => {
    const now = getTodayIso();
    setDismissedDate(now);
    saveDismissedDate(now);
  }, []);

  return {
    settings,
    permission,
    trainedToday,
    bannerVisible,
    testFeedback,
    enableOrToggle,
    setReminderTime,
    sendTestNow,
    dismissBannerToday,
  };
}
