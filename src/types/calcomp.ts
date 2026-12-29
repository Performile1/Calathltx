export type ThemeMode = 'day' | 'night';

export type Locale = 'en' | 'fr' | 'de' | 'sv';

export type UserPlan = 'basic' | 'pro';

export type TrainingLevel = 'beginner' | 'intermediate' | 'advanced';

export type ProgressionPhase = 'week_1_2' | 'week_3_4' | 'week_5_plus';

export type InjuryArea =
  | 'injury_knee'
  | 'injury_shoulder'
  | 'injury_wrist'
  | 'injury_lower_back'
  | 'injury_neck';

export type ExerciseCategory =
  'push' | 'pull' | 'legs' | 'core' | 'cardio' | 'mobility' | 'advanced';

export type WorkoutMode = 'circle' | 'emom';

export type PhotoCategory = 'front' | 'side' | 'back' | 'form';

export type UserRole = 'member' | 'admin';

export type MemberStatus = 'active' | 'past_due' | 'suspended';

export type BillingStatus = 'paid' | 'free' | 'overdue' | 'failed';

export interface AppUser {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  status: MemberStatus;
  suspendedReason?: string;
  plan: UserPlan;
  authSource: 'local' | 'firebase';
  creemCustomerId?: string;
  creemSubscriptionId?: string;
  theme: ThemeMode;
  locale: Locale;
  updatedAt: string;
}

export interface MemberProgressPoint {
  week: string;
  workouts: number;
  weightKg: number;
  pushups: number;
  squats: number;
  plankSec: number;
}

export interface MemberRecord {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  plan: UserPlan;
  status: MemberStatus;
  billingStatus: BillingStatus;
  passwordHash?: string;
  monthlyValueEur: number;
  joinedDate: string;
  lastActiveDate: string;
  nextBillingDate: string;
  lastPaymentDate?: string;
  suspendedAt?: string;
  suspendedReason?: string;
  totalWorkouts: number;
  currentStreakDays: number;
  readinessScore: number;
  injuries: InjuryArea[];
  locale: Locale;
  progress: MemberProgressPoint[];
}

export interface SiteMetricPoint {
  month: string;
  totalMembers: number;
  activePro: number;
  mrrEur: number;
  churned: number;
  avgWorkoutsPerMember: number;
}

export type BlogCategory =
  | 'training'
  | 'technique'
  | 'injury'
  | 'story'
  | 'update'
  | 'nutrition'
  | 'sleep'
  | 'recovery';

export type BlogStatus = 'published' | 'draft';

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  category: BlogCategory;
  status: BlogStatus;
  locale: Locale | 'all';
  author: string;
  date: string;
  readMinutes: number;
  excerpt: string;
  body: string;
  imageUrl: string;
  authorCredentials?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  sourceUrl?: string;
  relatedExerciseIds?: string[];
  seoTitle?: string;
  seoDescription?: string;
  canonicalUrl?: string;
  socialImageUrl?: string;
  imageAlt?: string;
  imageCaption?: string;
  tags?: string;
}

export interface BillingSettings {
  autoSuspendEnabled: boolean;
  graceDays: number;
}

export interface QaCheckItem {
  id: string;
  group: 'ai_studio' | 'qa_edge' | 'youtube';
  label: string;
  detail: string;
  status: 'passed' | 'pending' | 'blocked';
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  type:
    | 'auto_suspend'
    | 'manual_suspend'
    | 'reactivate'
    | 'payment'
    | 'plan'
    | 'cms'
    | 'auth';
  message: string;
}

export type FunnelGoal = 'endurance' | 'strength' | 'recomp' | 'mobility';

export interface UserBaseline {
  pushups: number;
  squats: number;
  plankSec: number;
}

export interface UserProfile {
  onboardingCompletedAt?: string;
  weightKg: number;
  heightCm: number;
  age: number;
  level: TrainingLevel;
  goal: FunnelGoal;
  baseline: UserBaseline;
  preferredMode: WorkoutMode;
  progressionPhase: ProgressionPhase;
  injuries: InjuryArea[];
  injuryNotes: string;
  updatedAt: string;
}

export interface ExerciseMeta {
  id: string;
  category: ExerciseCategory;
  level: TrainingLevel;
  isPro: boolean;
  defaultRepsOrSecKey: string;
  defaultRepsValue: string;
  targetSeconds: number;
  contraindications: InjuryArea[];
  safeAlternativeId?: string;
}

export interface ScheduledExercise {
  exerciseId: string;
  category: ExerciseCategory;
  repsOrSec: string;
  phase: 'warmup' | 'main' | 'cooldown';
  replacedFrom?: {
    id: string;
    injuryKeys: InjuryArea[];
    reasonType: 'injury' | 'beginner';
  };
}

export interface ScheduledDay {
  dayIndex: number;
  dayKey: 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
  mode: WorkoutMode;
  durationMin: number;
  isRestDay: boolean;
  warmup: ScheduledExercise[];
  main: ScheduledExercise[];
  cooldown: ScheduledExercise[];
  adaptationsCount: number;
}

export interface WorkoutExerciseEntry {
  sets?:number;
  reps?:number;
  loadKg?:number;
  id: string;
  name: string;
  repsOrSec: string;
  rpe: number;
}

export interface WorkoutLog {
  importId?:string;
  source?: 'calendar' | 'gym';
  id: string;
  date: string;
  title: string;
  mode: WorkoutMode;
  durationMin: number;
  bodyWeightKg?: number;
  exercises: WorkoutExerciseEntry[];
  completed: boolean;
  notes?: string;
}

export interface BodyMeasurement {
  id: string;
  date: string;
  weightKg: number;
  waistCm?: number;
  chestCm?: number;
  armCm?: number;
}

export interface ProgressPhoto {
  id: string;
  date: string;
  storagePath: string;
  downloadUrl: string;
  caption: string;
  category: PhotoCategory;
  weightKg: number;
}

export const LOCALE_META: Record<
  Locale,
  { label: string; intl: string; nativeName: string }
> = {
  en: { label: 'EN', intl: 'en-US', nativeName: 'English' },
  fr: { label: 'FR', intl: 'fr-FR', nativeName: 'Français' },
  de: { label: 'DE', intl: 'de-DE', nativeName: 'Deutsch' },
  sv: { label: 'SV', intl: 'sv-SE', nativeName: 'Svenska' },
};

export const ALL_INJURIES: InjuryArea[] = [
  'injury_knee',
  'injury_shoulder',
  'injury_wrist',
  'injury_lower_back',
  'injury_neck',
];

export const ALL_CATEGORIES: ExerciseCategory[] = [
  'push',
  'pull',
  'legs',
  'core',
  'cardio',
  'mobility',
  'advanced',
];
