import {privateSessionUid,readPrivate,writePrivate} from './privateSession';
import {
  completedWorkoutDays,
  dayNumber,
  offsetDay,
  STREAK_MILESTONES,
} from '../utils/workoutCalendar';
import { WorkoutLog } from '../types/calcomp';

const NOTIF_KEY = 'calcomp_notifications_v1';
const DISMISS_KEY = 'calcomp_reminder_dismissed_v1';

export interface NotificationSettings {
  enabled: boolean;
  reminderTime: string; // "HH:mm"
  lastNotifiedDate?: string; // "YYYY-MM-DD"
}

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  enabled: false,
  reminderTime: '18:00',
};

export type BadgeId =
  | 'first_rep'
  | 'week_warrior'
  | 'streak_3'
  | 'streak_5'
  | 'streak_7'
  | 'streak_14'
  | 'streak_30'
  | 'volume_10'
  | 'iron_core'
  | 'social_spark'
  | 'emom_grinder';

export interface AchievementBadge {
  id: BadgeId;
  unlocked: boolean;
  current: number;
  target: number;
}

export interface GamificationSummary {
  totalXp: number;
  level: number;
  rankIndex: number; // 0..6
  xpIntoLevel: number;
  xpForNextLevel: number;
  progressPct: number;
  trainedToday: boolean;
  currentStreak: number;
  bestStreak: number;
  weeklyCount: number;
  weeklyTarget: number;
  badges: AchievementBadge[];
  unlockedCount: number;
}

export function getTodayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getCurrentHHMM(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(
    d.getMinutes()
  ).padStart(2, '0')}`;
}

export function loadNotificationSettings(): NotificationSettings {
  if(privateSessionUid())return readPrivate(NOTIF_KEY,DEFAULT_NOTIFICATION_SETTINGS);
  if (typeof window === 'undefined') return DEFAULT_NOTIFICATION_SETTINGS;
  try {
    const raw = window.localStorage.getItem(NOTIF_KEY);
    if (!raw) return DEFAULT_NOTIFICATION_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<NotificationSettings>;
    return {
      enabled: Boolean(parsed.enabled),
      reminderTime:
        typeof parsed.reminderTime === 'string' &&
        /^\d{2}:\d{2}$/.test(parsed.reminderTime)
          ? parsed.reminderTime
          : '18:00',
      lastNotifiedDate:
        typeof parsed.lastNotifiedDate === 'string'
          ? parsed.lastNotifiedDate
          : undefined,
    };
  } catch {
    return DEFAULT_NOTIFICATION_SETTINGS;
  }
}

export function saveNotificationSettings(settings: NotificationSettings): void {
  if(privateSessionUid()){writePrivate(NOTIF_KEY,settings);return;}
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(NOTIF_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadDismissedDate(): string | null {
  if(privateSessionUid())return readPrivate(DISMISS_KEY,null);
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(DISMISS_KEY);
  } catch {
    return null;
  }
}

export function saveDismissedDate(dateIso: string): void {
  if(privateSessionUid()){writePrivate(DISMISS_KEY,dateIso);return;}
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DISMISS_KEY, dateIso);
  } catch {
    // Ignore
  }
}

export function hasWorkoutToday(workouts: WorkoutLog[]): boolean {
  const today = getTodayIso();
  return workouts.some((w) => w.completed && w.date === today);
}

export function computeStreaks(
  workouts: WorkoutLog[],
  today = getTodayIso()
): {
  currentStreak: number;
  bestStreak: number;
} {
  const daysSet = completedWorkoutDays(workouts, today);
  if (daysSet.size === 0) return { currentStreak: 0, bestStreak: 0 };

  const yesterday = offsetDay(today, -1);

  // Current streak counts back from today, or from yesterday if user hasn't trained yet today
  let currentStreak = 0;
  let cursor = daysSet.has(today)
    ? today
    : daysSet.has(yesterday)
      ? yesterday
      : '';
  while (cursor && daysSet.has(cursor)) {
    currentStreak += 1;
    cursor = offsetDay(cursor, -1);
  }

  // Best streak across all logged dates
  const sorted = Array.from(daysSet).sort();
  let bestStreak = 1;
  let run = 1;
  for (let i = 1; i < sorted.length; i += 1) {
    if (sorted[i] === offsetDay(sorted[i - 1], 1)) {
      run += 1;
      if (run > bestStreak) bestStreak = run;
    } else {
      run = 1;
    }
  }

  return { currentStreak, bestStreak };
}

export function computeGamification(
  workouts: WorkoutLog[],
  measurementCount: number,
  friendsCount: number
): GamificationSummary {
  const completed = workouts.filter(
    (w) => w.completed && dayNumber(w.date) !== null && w.date <= getTodayIso()
  );
  const trainedToday = hasWorkoutToday(workouts);
  const { currentStreak, bestStreak } = computeStreaks(workouts);

  const sevenDaysAgo = offsetDay(getTodayIso(), -6);
  const weeklyCount = completed.filter((w) => w.date >= sevenDaysAgo).length;
  const weeklyTarget = 4;

  const totalExercisesLogged = completed.reduce(
    (sum, w) => sum + w.exercises.length,
    0
  );
  const emomCount = completed.filter((w) => w.mode === 'emom').length;

  const totalXp =
    completed.length * 100 +
    totalExercisesLogged * 15 +
    measurementCount * 25 +
    Math.floor(bestStreak / 3) * 50 +
    (trainedToday ? 40 : 0);

  // Progressive level thresholds (300, +100 per level)
  let level = 1;
  let remaining = totalXp;
  let threshold = 300;
  while (remaining >= threshold) {
    remaining -= threshold;
    level += 1;
    threshold += 100;
  }

  const rankIndex = Math.min(6, level - 1);
  const progressPct = Math.min(100, Math.round((remaining / threshold) * 100));

  const badges: AchievementBadge[] = [
    {
      id: 'first_rep',
      unlocked: completed.length >= 1,
      current: Math.min(1, completed.length),
      target: 1,
    },
    {
      id: 'week_warrior',
      unlocked: weeklyCount >= 3,
      current: Math.min(3, weeklyCount),
      target: 3,
    },
    ...STREAK_MILESTONES.map((target) => ({
      id: `streak_${target}` as BadgeId,
      unlocked: bestStreak >= target,
      current: Math.min(target, bestStreak),
      target,
    })),
    {
      id: 'volume_10',
      unlocked: completed.length >= 10,
      current: Math.min(10, completed.length),
      target: 10,
    },
    {
      id: 'iron_core',
      unlocked: measurementCount >= 5,
      current: Math.min(5, measurementCount),
      target: 5,
    },
    {
      id: 'social_spark',
      unlocked: friendsCount >= 1,
      current: Math.min(1, friendsCount),
      target: 1,
    },
    {
      id: 'emom_grinder',
      unlocked: emomCount >= 1,
      current: Math.min(1, emomCount),
      target: 1,
    },
  ];

  return {
    totalXp,
    level,
    rankIndex,
    xpIntoLevel: remaining,
    xpForNextLevel: threshold,
    progressPct,
    trainedToday,
    currentStreak,
    bestStreak,
    weeklyCount,
    weeklyTarget,
    badges,
    unlockedCount: badges.filter((b) => b.unlocked).length,
  };
}

export type BrowserNotifPermission =
  'granted' | 'denied' | 'default' | 'unsupported';

export function getNotificationPermission(): BrowserNotifPermission {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestReminderPermission(): Promise<BrowserNotifPermission> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export async function sendDailyWorkoutNotification(
  title: string,
  body: string
): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission !== 'granted') return false;

  const options: NotificationOptions = {
    body,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag: 'calathltx-daily-reminder',
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, options);
        return true;
      }
    }
    new Notification(title, options);
    return true;
  } catch {
    return false;
  }
}
