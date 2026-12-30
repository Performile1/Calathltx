import {MemberSetup} from './MemberSetup';
import {needsPlanSetup} from '../utils/memberJourney';
import {MemberWellness} from './MemberWellness';
import { SignupSurveyCampaign } from './SignupSurvey';
import { MemberNotifications } from './MemberNotifications';
import { MemberOnly } from './MemberOnly';
import { WorkoutCalendar } from './WorkoutCalendar';
import { CommunityHub } from './CommunityHub';
import { TodayWorkout } from './TodayWorkout';
import { useState } from 'react';
import {
  Dumbbell,
  Sparkles,
  Globe,
  LogOut,
  Moon,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Timer,
  TrendingUp,
  Trophy,
  User,
} from 'lucide-react';
import { APP_SHELL_COPY } from '../data/appShellI18n';
import { SUPPORTED_LOCALES, useI18n } from '../i18n';
import { FriendCompetitor } from '../services/socialRewardsStore';
import {
  AppUser,
  BodyMeasurement,
  LOCALE_META,
  Locale,
  ProgressPhoto,
  ScheduledDay,
  ThemeMode,
  UserPlan,
  UserProfile,
  WorkoutLog,
} from '../types/calcomp';
import { GAMIFICATION_COPY } from '../data/gamificationI18n';
import { DailyReminderState } from '../hooks/useDailyReminder';
import { GamificationSummary } from '../services/gamificationStore';
import {
  DailyReminderBanner,
  NotificationSettingsCard,
} from './DailyReminderBanner';
import { ExerciseLibrary } from './ExerciseLibrary';
import { FriendsCompetitionSection } from './FriendsCompetitionSection';
import { GamificationSection } from './GamificationSection';
import { OnboardingBuilder } from './OnboardingBuilder';
import { PWAInstallButton } from './PWAInstallButton';
import { ProgressionDashboard } from './ProgressionDashboard';
import { WorkoutTimer } from './WorkoutTimer';

export type AppTab =
  'train' | 'exercises' | 'progress' | 'leaderboard' | 'community' | 'account' | 'wellness';

interface MobileAppShellProps {
  theme: ThemeMode;
  user: AppUser | null;
  plan: UserPlan;
  profile: UserProfile;
  schedule: ScheduledDay[];
  activeDay: ScheduledDay;
  workouts: WorkoutLog[];
  measurements: BodyMeasurement[];
  photos: ProgressPhoto[];
  userWeeklyWorkouts: number;
  userStreakDays: number;
  friends: FriendCompetitor[];
  gamification: GamificationSummary;
  reminder: DailyReminderState;
  onSelectDay: (dayIndex: number) => void;
  onSaveProfile: (next: UserProfile) => void;
  onStartDay: (day: ScheduledDay) => void;
  onLogWorkout: (entry: Omit<WorkoutLog, 'id'>) => void;
  onDeleteWorkout: (id: string) => void;
  onAddMeasurement: (entry: Omit<BodyMeasurement, 'id'>) => void;
  onAddPhoto: (photo: Omit<ProgressPhoto, 'id'>) => boolean;
  onDeletePhoto: (id: string) => void;
  onAddFriend: (name: string, email: string) => void;
  onRemoveFriend: (id: string) => void;
  onNudgeFriend: (id: string) => void;
  onToggleTheme: () => void;
  onOpenAuth: () => void;
  onGoogleSignIn: () => Promise<void>;
  onSignOut: () => void;
  onOpenAdmin: () => void;
  canOpenAdmin?: boolean;
  onOpenMembership: () => void;
  onSwitchToFullSite: () => void;
}

export function MobileAppShell({
  theme,
  user,
  plan,
  profile,
  schedule,
  activeDay,
  workouts,
  measurements,
  photos,
  userWeeklyWorkouts,
  userStreakDays,
  friends,
  gamification,
  reminder,
  onSelectDay,
  onSaveProfile,
  onStartDay,
  onLogWorkout,
  onDeleteWorkout,
  onAddMeasurement,
  onAddPhoto,
  onDeletePhoto,
  onAddFriend,
  onRemoveFriend,
  onNudgeFriend,
  onToggleTheme,
  onOpenAuth,
  onGoogleSignIn,
  onSignOut,
  onOpenAdmin,
  canOpenAdmin = false,
  onOpenMembership,
  onSwitchToFullSite,
}: MobileAppShellProps) {
  const { locale, setLocale, t } = useI18n();
  const copy = APP_SHELL_COPY[locale];
  const gCopy = GAMIFICATION_COPY[locale];

  const [startRequest, setStartRequest] = useState(0);
  const [activeTab, setActiveTab] = useState<AppTab>('train');
  const [guestPreviewing, setGuestPreviewing] = useState(false);
  const [showPlanEditor, setShowPlanEditor] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);

  const tabs: { id: AppTab; label: string; icon: typeof Timer }[] = [
    { id: 'train', label: copy.tabs.train, icon: Timer },
    { id: 'exercises', label: copy.tabs.exercises, icon: Dumbbell },
    { id: 'progress', label: copy.tabs.progress, icon: TrendingUp },
    { id: 'leaderboard', label: copy.tabs.leaderboard, icon: Trophy },
    { id: 'community', label: 'Community', icon: Globe },
    { id: 'account', label: copy.tabs.account, icon: User },
    { id: 'wellness', label: locale==='sv'?'Mat & AI':'Meals & AI', icon: Sparkles },
  ];

  async function handleGoogleClick() {
    setGoogleError(null);
    setGoogleBusy(true);
    try {
      await onGoogleSignIn();
    } catch (err) {
      setGoogleError(
        err instanceof Error ? err.message : 'Google sign-in failed.'
      );
    } finally {
      setGoogleBusy(false);
    }
  }

  if(user&&needsPlanSetup(profile))return <MemberSetup onSignOut={onSignOut}><OnboardingBuilder profile={profile} schedule={schedule} onSaveProfile={onSaveProfile} onStartDay={day=>{onStartDay(day);setActiveTab('train');setStartRequest(n=>n+1);}}/></MemberSetup>;

  // Focused mobile app sign-in gate when logged out (unless user chose to preview)
  if (!user && !guestPreviewing) {
    return (
      <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col pt-safe pb-safe">
        <header className="flex h-14 items-center justify-between border-b border-[var(--border-subtle)] px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <img
              src="/pwa-192x192.png"
              alt="calathltx"
              className="h-7 w-7 rounded-lg"
            />
            <span className="font-display text-base font-extrabold tracking-tight">
              calathltx
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'day' ? t.nav.nightMode : t.nav.dayMode}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] cursor-pointer"
            >
              {theme === 'day' ? (
                <Moon className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Sun className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={onSwitchToFullSite}
              className="inline-flex h-9 items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copy.fullSiteBtn}
            </button>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-10">
          <div className="flex flex-col items-center text-center">
            <img
              src="/pwa-192x192.png"
              alt="calathltx.com"
              className="h-16 w-16 rounded-2xl border border-[var(--border-subtle)] shadow-sm"
            />
            <h1 className="mt-6 font-display text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
              {copy.loginTitle}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
              {copy.loginSubtitle}
            </p>
          </div>

          <div className="mt-8 space-y-3">
            <button
              type="button"
              onClick={handleGoogleClick}
              disabled={googleBusy}
              className="flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-xl bg-[var(--accent-primary)] px-4 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-primary-hover)] disabled:opacity-60 cursor-pointer"
            >
              <svg
                className="h-4 w-4 shrink-0"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  fill="currentColor"
                  d="M21.35 11.1H12v2.98h5.35c-.23 1.25-.94 2.31-2 3.02v2.5h3.23c1.89-1.74 2.97-4.3 2.97-7.35 0-.4-.04-.79-.2-1.15z"
                />
                <path
                  fill="currentColor"
                  opacity="0.85"
                  d="M12 22c2.7 0 4.96-.89 6.62-2.4l-3.23-2.5c-.9.6-2.04.96-3.39.96-2.6 0-4.81-1.76-5.6-4.12H3.06v2.58A9.99 9.99 0 0012 22z"
                />
                <path
                  fill="currentColor"
                  opacity="0.7"
                  d="M6.4 13.94a6 6 0 010-3.88V7.48H3.06a9.99 9.99 0 000 9.04l3.34-2.58z"
                />
                <path
                  fill="currentColor"
                  opacity="0.9"
                  d="M12 5.94c1.47 0 2.79.5 3.83 1.5l2.87-2.87C16.95 2.94 14.7 2 12 2a9.99 9.99 0 00-8.94 5.48l3.34 2.58c.79-2.36 3-4.12 5.6-4.12z"
                />
              </svg>
              <span>{googleBusy ? copy.googleLoading : copy.googleBtn}</span>
            </button>

            {googleError && (
              <p className="rounded-lg border border-[var(--accent-warning)]/40 bg-[var(--accent-warning-soft)] px-3 py-2 text-xs text-[var(--text-primary)]">
                {googleError}
              </p>
            )}

            <button
              type="button"
              onClick={onOpenAuth}
              className="flex min-h-[48px] w-full items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              {copy.emailLoginBtn}
            </button>

            <button
              type="button"
              onClick={() => {
                setGuestPreviewing(true);
                setActiveTab('exercises');
              }}
              className="flex min-h-[44px] w-full items-center justify-center rounded-xl text-sm font-semibold text-[var(--accent-primary)] hover:underline underline-offset-4 cursor-pointer"
            >
              {copy.previewExercisesBtn}
            </button>
          </div>

          <div className="mt-8 flex flex-col items-center gap-4 border-t border-[var(--border-subtle)] pt-6">
            <PWAInstallButton variant="secondary" className="w-full" />
            <div className="flex items-center gap-1 rounded-lg bg-[var(--bg-subtle)] p-1">
              {SUPPORTED_LOCALES.map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLocale(code)}
                  className={`min-h-[34px] rounded-md px-3 text-xs font-semibold cursor-pointer ${
                    locale === code
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {LOCALE_META[code].label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onSwitchToFullSite}
              className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {copy.backToFullSite}
            </button>
          </div>
        </main>
        <footer className="p-4 text-center text-sm text-[var(--text-secondary)]"><a className="inline-flex min-h-[44px] items-center underline" href="/?page=privacy">{locale==='sv'?'Integritet':'Privacy'}</a></footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col">
      {/* Compact Sticky Top App Bar (48px — stays within 15% mobile sticky cap with bottom nav) */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/95 backdrop-blur-md pt-safe">
        <div className="mx-auto flex h-12 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-2 min-w-0">
            <img
              src="/pwa-192x192.png"
              alt="calathltx"
              className="h-6 w-6 rounded-md shrink-0"
            />
            <span className="font-display text-sm font-extrabold tracking-tight truncate">
              calathltx
            </span>
          </div>

          {/* Desktop horizontal tab bar */}
          <nav
            aria-label={copy.appModeLabel}
            className="hidden md:flex min-w-0 items-center gap-1 overflow-x-auto"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onSwitchToFullSite}
              className="inline-flex h-8 items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copy.fullSiteBtn}
            </button>
          </div>
        </div>
      </header>

      {/* Main Focused App Workspace */}
      <main className="member-workspace member-content mx-auto w-full max-w-6xl flex-1 pb-24 md:pb-12">
        {user && <MemberNotifications workouts={workouts} bestStreak={gamification.bestStreak} />}
        <div hidden={activeTab !== 'wellness'}>
          <MemberOnly signedIn={Boolean(user)} onSignIn={onOpenAuth}>
            {user&&<MemberWellness appMode key={user.uid} workouts={workouts} onNavigate={id=>{setActiveTab(id==='timer'?'train':id==='gym-workouts'?'progress':'wellness');setTimeout(()=>document.getElementById(id)?.scrollIntoView({behavior:'smooth',block:'start'}),0);}}/>}
          </MemberOnly>
        </div>
        {activeTab === 'community' && (
          <MemberOnly signedIn={Boolean(user)} onSignIn={onOpenAuth}>
            <CommunityHub onSignIn={onOpenAuth} />
          </MemberOnly>
        )}
        {activeTab === 'train' && (
          <MemberOnly signedIn={Boolean(user)} onSignIn={onOpenAuth}>
          <div>
            <TodayWorkout
              day={schedule[(new Date().getDay() + 6) % 7]}
              onStart={() => {
                onSelectDay((new Date().getDay() + 6) % 7);
                setStartRequest((n) => n + 1);
                document
                  .getElementById('timer')
                  ?.scrollIntoView({ behavior: 'smooth' });
              }}
            />
            <DailyReminderBanner
              reminder={reminder}
              onStartWorkout={() => {
                setActiveTab('progress');
                requestAnimationFrame(() => document.getElementById('workout-calendar')?.scrollIntoView({ behavior: 'smooth' }));
              }}
              compact
            />
            {/* Compact horizontal week-day scroller & plan toggle */}
            <div className="border-b border-[var(--border-subtle)] px-4 py-4 sm:px-6">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-semibold text-[var(--text-secondary)]">
                  {copy.todayWorkout}
                </p>
                <button
                  type="button"
                  onClick={() => setShowPlanEditor((prev) => !prev)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <SlidersHorizontal
                    className="h-3.5 w-3.5"
                    aria-hidden="true"
                  />
                  <span>
                    {showPlanEditor ? copy.closePlanBtn : copy.editPlanBtn}
                  </span>
                </button>
              </div>
              <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                {schedule.map((day) => {
                  const isActive = day.dayIndex === activeDay.dayIndex;
                  const dc = t.builder.days[day.dayKey];
                  return (
                    <button
                      key={day.dayKey}
                      type="button"
                      onClick={() => onSelectDay(day.dayIndex)}
                      className={`inline-flex min-w-0 min-h-[44px] flex-col items-center justify-center rounded-xl border px-3.5 py-1.5 text-left transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <span className="text-xs font-bold leading-tight">
                        {dc.dayName.slice(0, 3)}
                      </span>
                      <span
                        className={`text-[11px] leading-tight ${
                          isActive
                            ? 'text-white/85'
                            : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {day.isRestDay ? t.builder.restLabel : dc.title}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {showPlanEditor && (
              <OnboardingBuilder
                profile={profile}
                schedule={schedule}
                onSaveProfile={onSaveProfile}
                onStartDay={(day) => {
                  onStartDay(day);
                  setShowPlanEditor(false);
                }}
              />
            )}

            <WorkoutTimer
              startRequest={startRequest}
              activeDay={activeDay}
              progressionPhase={profile.progressionPhase}
              bodyWeightKg={profile.weightKg}
              onLogWorkout={onLogWorkout}
            />
          </div>
          </MemberOnly>
        )}

        {activeTab === 'exercises' && (
          <ExerciseLibrary
            isLoggedIn={Boolean(user)}
            plan={plan}
            userInjuries={profile.injuries}
            onUpgradeClick={onOpenMembership}
            onOpenAuth={onOpenAuth}
          />
        )}

        {activeTab === 'progress' && (
          <MemberOnly signedIn={Boolean(user)} onSignIn={onOpenAuth}>
          <div>
            {user && (
              <WorkoutCalendar
                workouts={workouts}
                onLogWorkout={onLogWorkout}
                onDeleteWorkout={onDeleteWorkout}
              />
            )}
            <GamificationSection
              summary={gamification}
              reminder={reminder}
              showNotifControls={false}
              compact
            />
            <ProgressionDashboard
              onLogWorkout={onLogWorkout}
              plan={plan}
              profile={profile}
              workouts={workouts}
              measurements={measurements}
              photos={photos}
              onAddMeasurement={onAddMeasurement}
              onAddPhoto={onAddPhoto}
              onDeletePhoto={onDeletePhoto}
              onDeleteWorkout={onDeleteWorkout}
              onUpgradeClick={onOpenMembership}
            />
          </div>
          </MemberOnly>
        )}

        {activeTab === 'leaderboard' && (
          <MemberOnly signedIn={Boolean(user)} onSignIn={onOpenAuth}>
          <FriendsCompetitionSection
            user={user}
            userWeeklyWorkouts={userWeeklyWorkouts}
            userStreakDays={userStreakDays}
            friends={friends}
            onAddFriend={onAddFriend}
            onRemoveFriend={onRemoveFriend}
            onNudgeFriend={onNudgeFriend}
            onOpenAuth={onOpenAuth}
          />
          </MemberOnly>
        )}

        {activeTab === 'account' && user && <SignupSurveyCampaign />}
        {activeTab === 'account' && (
          <section className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
            <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              {copy.accountTitle}
            </h1>

            {/* Profile Card */}
            <div className="mt-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
              {user ? (
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-xs text-[var(--text-muted)]">
                      {copy.signedInAs}
                    </p>
                    <p className="mt-0.5 font-display text-lg font-bold text-[var(--text-primary)] truncate">
                      {user.displayName}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)] truncate">
                      {user.email}
                    </p>
                    <p className="mt-2 text-xs text-[var(--text-secondary)]">
                      {copy.planLabel}:{' '}
                      <span className="font-semibold text-[var(--text-primary)]">
                        {plan === 'pro' ? 'Pro' : 'Basic'}
                      </span>
                      {' · '}
                      <span className="tabular-nums font-semibold text-[var(--accent-primary)]">
                        {gCopy.levelLabel} {gamification.level} (
                        {gamification.totalXp} {gCopy.xpLabel})
                      </span>
                      {' · '}
                      <span className="tabular-nums">
                        {workouts.length} {t.hero.loggedWorkouts}
                      </span>
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={onOpenMembership}
                      className="inline-flex min-h-[44px] items-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                    >
                      {t.nav.membership}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setGuestPreviewing(false);
                        onSignOut();
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-4 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{copy.signOutBtn}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-[var(--text-secondary)]">
                    {copy.loginSubtitle}
                  </p>
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[var(--accent-primary)] px-5 text-sm font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copy.signInBtn}
                  </button>
                </div>
              )}
            </div>

            {/* Daily Workout Reminders */}
            <div className="mt-4">
              <MemberOnly signedIn={Boolean(user)}>
                <NotificationSettingsCard reminder={reminder} />
              </MemberOnly>
            </div>

            {/* Install iOS & Android App Card */}
            <div className="mt-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
              <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                {copy.installCardTitle}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                {copy.installCardBody}
              </p>
              <div className="mt-4">
                <PWAInstallButton variant="primary" />
              </div>
            </div>

            {/* Preferences */}
            <div className="mt-4 divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              <div className="flex items-center justify-between gap-4 p-4">
                <span className="text-sm font-medium text-[var(--text-primary)]">
                  {copy.themeLabel}
                </span>
                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                >
                  {theme === 'day' ? (
                    <>
                      <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t.nav.nightMode}</span>
                    </>
                  ) : (
                    <>
                      <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t.nav.dayMode}</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <span className="inline-flex items-center gap-2 text-sm font-medium text-[var(--text-primary)]">
                  <Globe
                    className="h-4 w-4 text-[var(--text-muted)]"
                    aria-hidden="true"
                  />
                  <span>{copy.languageLabel}</span>
                </span>
                <div className="flex items-center gap-1 rounded-lg bg-[var(--bg-subtle)] p-1">
                  {SUPPORTED_LOCALES.map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setLocale(code)}
                      className={`min-h-[38px] rounded-md px-3 text-xs font-semibold cursor-pointer ${
                        locale === code
                          ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                          : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {LOCALE_META[code].label}
                    </button>
                  ))}
                </div>
              </div>

              {canOpenAdmin && (
                <div className="p-4">
                  <button
                    type="button"
                    onClick={onOpenAdmin}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] px-4 text-sm font-semibold text-[var(--accent-primary)] cursor-pointer"
                  >
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    <span>{copy.adminBtn}</span>
                  </button>
                </div>
              )}

              <div className="p-4">
                <button
                  type="button"
                  onClick={onSwitchToFullSite}
                  className="flex min-h-[44px] w-full items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 text-sm font-semibold text-[var(--text-primary)] cursor-pointer"
                >
                  {copy.backToFullSite}
                </button>
              </div>
            </div>
          </section>
        )}
      </main>
      <footer className="px-4 pb-24 pt-4 text-center text-sm text-[var(--text-secondary)] md:pb-6">
        <a href="/?page=privacy" className="inline-flex min-h-[44px] items-center underline">{locale==='sv'?'Integritet':'Privacy'}</a>
      </footer>

      {/* Fixed Bottom Tab Bar for iOS & Android (60px + safe area) */}
      <nav
        aria-label={copy.appModeLabel}
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]/95 backdrop-blur-md pb-safe md:hidden"
      >
        <div className="grid h-15 grid-cols-7 items-center">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex min-w-0 min-h-[44px] flex-col items-center justify-center gap-0.5 px-1 transition-colors cursor-pointer ${
                  active
                    ? 'text-[var(--accent-primary)]'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                <Icon
                  className="h-5 w-5 shrink-0"
                  strokeWidth={active ? 2.4 : 1.9}
                  aria-hidden="true"
                />
                <span className="text-[11px] font-medium leading-none truncate max-w-full">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
