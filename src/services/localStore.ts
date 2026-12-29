import {privateSessionUid,readPrivate,writePrivate} from './privateSession';
import { detectBrowserLocale } from '../i18n';
import {
  ALL_INJURIES,
  AppUser,
  BodyMeasurement,
  InjuryArea,
  Locale,
  ProgressPhoto,
  ThemeMode,
  UserPlan,
  UserProfile,
  WorkoutLog,
} from '../types/calcomp';

/**
 * Local storage adapter mirroring Firestore 1:1:
 *   - users/{uid}                         -> calcomp_user_v2
 *   - users/{uid}/profile/main            -> calcomp_profile_v2
 *   - users/{uid}/workouts/{workoutId}    -> calcomp_workouts_v2
 *   - users/{uid}/measurements/{id}       -> calcomp_measurements_v1
 *   - users/{uid}/progressPhotos/{id}     -> calcomp_photos_v1
 *   - locale preference                   -> calcomp_locale_v1
 *   - theme preference                    -> calcomp_theme_v1
 */

const KEYS = {
  theme: 'calcomp_theme_v1',
  locale: 'calcomp_locale_v1',
  user: 'calcomp_user_v2',
  profile: 'calcomp_profile_v2',
  workouts: 'calcomp_workouts_v2',
  measurements: 'calcomp_measurements_v1',
  photos: 'calcomp_photos_v1',
} as const;

export const DEFAULT_PROFILE: UserProfile = {
  weightKg: 76,
  heightCm: 178,
  age: 32,
  level: 'intermediate',
  goal: 'strength',
  baseline: {
    pushups: 15,
    squats: 25,
    plankSec: 45,
  },
  preferredMode: 'circle',
  progressionPhase: 'week_1_2',
  injuries: ['injury_wrist'],
  injuryNotes: '',
  updatedAt: new Date().toISOString(),
};

function makeSeedWorkouts(): WorkoutLog[] {
  const daysAgo = (n: number) => {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return d.toISOString().slice(0, 10);
  };
  return [
    {
      id: 'w-seed-1',
      date: daysAgo(12),
      title: 'Push & Core',
      mode: 'circle',
      durationMin: 15,
      bodyWeightKg: 77.4,
      completed: true,
      exercises: [
        { id: 'pushup_incline', name: 'Incline Push-ups', repsOrSec: '12 reps', rpe: 7 },
        { id: 'pushup_pike', name: 'Pike Push-ups', repsOrSec: '8 reps', rpe: 7 },
        { id: 'hollow_body_hold', name: 'Hollow Body Hold', repsOrSec: '30 sec', rpe: 7 },
      ],
    },
    {
      id: 'w-seed-2',
      date: daysAgo(9),
      title: 'Legs & Conditioning',
      mode: 'circle',
      durationMin: 15,
      bodyWeightKg: 77.0,
      completed: true,
      exercises: [
        { id: 'squat_bodyweight', name: 'Bodyweight Squat', repsOrSec: '15 reps', rpe: 6 },
        { id: 'single_leg_glute_bridge', name: 'Single-Leg Glute Bridge', repsOrSec: '10 / leg', rpe: 6 },
      ],
    },
    {
      id: 'w-seed-3',
      date: daysAgo(5),
      title: 'Full Body EMOM',
      mode: 'emom',
      durationMin: 15,
      bodyWeightKg: 76.5,
      completed: true,
      exercises: [
        { id: 'pushup_incline', name: 'Incline Push-ups', repsOrSec: '14 reps', rpe: 8 },
        { id: 'squat_bodyweight', name: 'Bodyweight Squat', repsOrSec: '16 reps', rpe: 7 },
        { id: 'step_jacks', name: 'Step Jacks', repsOrSec: '40 sec', rpe: 7 },
      ],
    },
    {
      id: 'w-seed-4',
      date: daysAgo(2),
      title: 'Push & Core',
      mode: 'circle',
      durationMin: 15,
      bodyWeightKg: 76.0,
      completed: true,
      exercises: [
        { id: 'pushup_incline', name: 'Incline Push-ups', repsOrSec: '16 reps', rpe: 8 },
        { id: 'hollow_body_hold', name: 'Hollow Body Hold', repsOrSec: '45 sec', rpe: 8 },
      ],
    },
  ];
}

function makeSeedMeasurements(): BodyMeasurement[] {
  const daysAgo = (n: number) => {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return d.toISOString().slice(0, 10);
  };
  return [
    { id: 'm-1', date: daysAgo(28), weightKg: 78.1, waistCm: 88, chestCm: 97 },
    { id: 'm-2', date: daysAgo(21), weightKg: 77.5, waistCm: 87.5, chestCm: 97.5 },
    { id: 'm-3', date: daysAgo(14), weightKg: 77.0, waistCm: 87, chestCm: 98 },
    { id: 'm-4', date: daysAgo(7), weightKg: 76.5, waistCm: 86.5, chestCm: 98.5 },
    { id: 'm-5', date: daysAgo(1), weightKg: 76.0, waistCm: 85.5, chestCm: 99 },
  ];
}

function readJson<T>(key: string, fallback: T): T {
  if(privateSessionUid())return readPrivate(key,fallback);
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): boolean {
  if(privateSessionUid()){writePrivate(key,value);return true;}
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'day';
  const saved = window.localStorage.getItem(KEYS.theme);
  return saved === 'night' ? 'night' : 'day';
}

export function saveTheme(theme: ThemeMode): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(KEYS.theme, theme);
}

export function loadLocale(): Locale {
  if (typeof window === 'undefined') return 'en';
  const saved = window.localStorage.getItem(KEYS.locale);
  if (saved === 'en' || saved === 'fr' || saved === 'de' || saved === 'sv') {
    return saved;
  }
  return detectBrowserLocale();
}

export function saveLocale(locale: Locale): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(KEYS.locale, locale);
}

export function loadUser(): AppUser | null {
  const raw = readJson<Partial<AppUser> | null>(KEYS.user, null);
  if (!raw || !raw.email) return null;
  return {
    uid: raw.uid ?? `local_${Date.now()}`,
    email: raw.email,
    displayName: raw.displayName ?? raw.email.split('@')[0] ?? 'Member',
    role: 'member', // Persisted/local data never grants CMS authority.
    status:
      raw.status === 'suspended' || raw.status === 'past_due'
        ? raw.status
        : 'active',
    suspendedReason: raw.suspendedReason,
    plan: raw.plan === 'pro' ? 'pro' : 'basic',
    authSource: privateSessionUid()===raw.uid?'firebase':'local',
    creemCustomerId: raw.creemCustomerId,
    creemSubscriptionId: raw.creemSubscriptionId,
    theme: raw.theme === 'night' ? 'night' : 'day',
    locale:
      raw.locale === 'en' || raw.locale === 'fr' || raw.locale === 'de' || raw.locale === 'sv'
        ? raw.locale
        : 'en',
    updatedAt: raw.updatedAt ?? new Date().toISOString(),
  };
}

export function saveUser(user: AppUser | null): void {
  if(privateSessionUid()){writePrivate(KEYS.user,user);return;}
  if (typeof window === 'undefined') return;
  if (!user) {
    window.localStorage.removeItem(KEYS.user);
    return;
  }
  writeJson(KEYS.user, user);
}

export function createLocalUser(
  email: string,
  displayName: string,
  plan: UserPlan = 'basic',
  theme: ThemeMode = 'day',
  locale: Locale = 'en',
  role: 'member' | 'admin' = 'member',
  status: 'active' | 'past_due' | 'suspended' = 'active',
  suspendedReason?: string,
  uid?: string
): AppUser {
  const user: AppUser = {
    uid: uid ?? `local_${Date.now()}`,
    email: email.trim().toLowerCase(),
    displayName: displayName.trim() || email.split('@')[0] || 'Member',
    role,
    status,
    suspendedReason,
    plan,
    authSource: 'local',
    theme,
    locale,
    updatedAt: new Date().toISOString(),
  };
  saveUser(user);
  return user;
}

export function loadProfile(): UserProfile {
  const raw = readJson<Partial<UserProfile> | null>(KEYS.profile, null);
  if (!raw) return DEFAULT_PROFILE;
  const safeInjuries = Array.isArray(raw.injuries)
    ? raw.injuries.filter((i): i is InjuryArea => ALL_INJURIES.includes(i as InjuryArea))
    : DEFAULT_PROFILE.injuries;

  return {
    ...DEFAULT_PROFILE,
    ...raw,
    injuries: safeInjuries,
    baseline: {
      ...DEFAULT_PROFILE.baseline,
      ...(raw.baseline ?? {}),
    },
  };
}

export function saveProfile(profile: UserProfile): void {
  writeJson(KEYS.profile, { ...profile, updatedAt: new Date().toISOString() });
}

export function loadWorkouts(): WorkoutLog[] {
  const stored = readJson<WorkoutLog[] | null>(KEYS.workouts, null);
  if (stored === null) {
    const seed = makeSeedWorkouts();
    writeJson(KEYS.workouts, seed);
    return seed;
  }
  return stored;
}

export function saveWorkouts(workouts: WorkoutLog[]): void {
  writeJson(KEYS.workouts, workouts);
}

export function loadMeasurements(): BodyMeasurement[] {
  const stored = readJson<BodyMeasurement[] | null>(KEYS.measurements, null);
  if (stored === null) {
    const seed = makeSeedMeasurements();
    writeJson(KEYS.measurements, seed);
    return seed;
  }
  return stored;
}

export function saveMeasurements(measurements: BodyMeasurement[]): void {
  writeJson(KEYS.measurements, measurements);
}

export function loadPhotos(): ProgressPhoto[] {
  return readJson<ProgressPhoto[]>(KEYS.photos, []);
}

export function savePhotos(photos: ProgressPhoto[]): boolean {
  return writeJson(KEYS.photos, photos);
}

export async function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('READ_ERROR'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('INVALID_IMAGE'));
      img.onload = () => {
        const maxSide = 720;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          if (width >= height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('CANVAS_ERROR'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function triggerDownload(content: string, filename: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportDataAsJson(
  profile: UserProfile,
  workouts: WorkoutLog[],
  measurements: BodyMeasurement[]
): void {
  const payload = {
    exportedAt: new Date().toISOString(),
    app: 'calathltx.com',
    profile,
    workouts,
    measurements,
  };
  triggerDownload(
    JSON.stringify(payload, null, 2),
    `calathltx-export-${new Date().toISOString().slice(0, 10)}.json`,
    'application/json;charset=utf-8'
  );
}

function escapeCsvCell(val: string | number | boolean | undefined): string {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replaceAll('"', '""')}"`;
  }
  return s;
}

export function exportWorkoutsAsCsv(workouts: WorkoutLog[]): void {
  const header = [
    'Date',
    'Workout',
    'Mode',
    'Minutes',
    'Bodyweight (kg)',
    'Completed',
    'Exercises',
    'Notes',
  ];
  const rows = workouts.map((w) => [
    w.date,
    w.title,
    w.source==='gym'?'Gym':w.mode === 'emom' ? 'EMOM' : 'Circle',
    w.durationMin,
    w.bodyWeightKg ?? '',
    w.completed ? 'Yes' : 'No',
    w.exercises.map((e) => `${e.name}: ${e.repsOrSec} (RPE ${e.rpe})`).join(' | '),
    w.notes ?? '',
  ]);
  const csv = [header, ...rows]
    .map((row) => row.map(escapeCsvCell).join(','))
    .join('\n');
  triggerDownload(
    `\uFEFF${csv}`,
    `calathltx-workouts-${new Date().toISOString().slice(0, 10)}.csv`,
    'text/csv;charset=utf-8'
  );
}
