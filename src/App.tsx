import {DashboardView} from './components/DashboardViews';
import {DashboardPanel,revealDashboardTarget} from './components/DashboardPanel';
import {Users,ChartNoAxesCombined,Utensils,Globe,BookOpen,CalendarDays,CreditCard,ClipboardList} from 'lucide-react';
import {MemberSetup} from './components/MemberSetup';
import {needsPlanSetup,onboardingDestination} from './utils/memberJourney';
import {communityAction} from './services/community';
import {MemberWellness} from './components/MemberWellness';
import {appendWorkoutSafely} from './utils/gymWorkouts';
import {MemberOffer} from './components/MemberOffer';
import {AcceptFriendInvitation} from './components/FriendInvitations';
import {PrivacyPage} from './components/PrivacyPage';
import {privateSessionUid,privateSessionHasUnsaved} from './services/privateSession';
import { SignupSurveyCampaign } from './components/SignupSurvey';
import { MemberDashboard } from './components/MemberDashboard';
import ShopPage from './components/ShopPage';
import { useCmsOwner } from './hooks/useCmsOwner';
import { MemberNotifications } from './components/MemberNotifications';
import { explicitPrices } from './utils/pricing';
import { AccountInitializationNotice } from './components/AccountInitializationNotice';
import { withDeadline, initializationError } from './utils/asyncRecovery';
import type { FirebaseUser } from './firebase';
import { MemberOnly } from './components/MemberOnly';
import { WorkoutCalendar } from './components/WorkoutCalendar';
import { hasVerifiedAdminAccess } from './firebase';
import { PublicShowcase } from './components/PublicShowcase';
import { useExerciseMedia } from './context/ExerciseMediaContext';
import { applyCatalogPolicy } from './utils/catalogPolicy';
import { EXERCISES } from './data/exerciseCatalog';
import { SponsorBanners } from './components/SponsorBanners';
import { publishPost, removePost, watchPosts } from './services/blog';
import { useCommunity } from './context/CommunityContext';
import { CommunityHub } from './components/CommunityHub';
import { TodayWorkout } from './components/TodayWorkout';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import {
  clearCheckoutStatusFromUrl,
  CheckoutStatus,
  getCheckoutStatusFromUrl,
} from './config/creem';
import {
  auth,
  fetchPricingFromFirestore,
  onAuthStateChanged,
  savePricingToFirestore,
  signInWithGoogle,
  signOutFirebase,
  syncUserAccountDoc,
  testConnection,
  updateUserPreferencesInFirestore,
} from './firebase';
import { ADMIN_COPY } from './data/adminI18n';
import {
  DICTIONARIES,
  formatLocaleDate,
  formatLocaleNumber,
  I18nContext,
} from './i18n';
import {
  loadAuditLog,
  loadBillingSettings,
  loadMembers,
  loadQaChecks,
  runAutoSuspensionCheck,
  saveAuditLog,
  saveBillingSettings,
  saveMembers,
  saveQaChecks,
} from './services/cmsStore';
import {
  createLocalUser,
  loadLocale,
  loadMeasurements,
  loadPhotos,
  loadProfile,
  loadTheme,
  loadUser,
  loadWorkouts,
  saveLocale,
  saveMeasurements,
  savePhotos,
  saveProfile,
  saveTheme,
  saveUser,
  saveWorkouts,
} from './services/localStore';
import {
  DEFAULT_PRICING_CONFIG,
  FriendCompetitor,
  PricingConfig,
  RewardsState,
  generateGiftCode,
  loadFriends,
  loadPricingConfig,
  loadRewards,
  saveFriends,
  savePricingConfig,
  saveRewards,
} from './services/socialRewardsStore';
import {
  AppUser,
  AuditLogEntry,
  BillingSettings,
  BlogPost,
  BodyMeasurement,
  Locale,
  MemberRecord,
  ProgressPhoto,
  QaCheckItem,
  ScheduledDay,
  ThemeMode,
  UserPlan,
  UserProfile,
  WorkoutLog,
} from './types/calcomp';
import { generateWeeklySchedule } from './utils/scheduleGenerator';
import { AdminDashboard } from './components/AdminDashboard';
import { ArchitectureModal } from './components/ArchitectureModal';
import { AuthModal } from './components/AuthModal';
import { BlogSection } from './components/BlogSection';
import { CheckoutBanner } from './components/CheckoutBanner';
import { ExerciseLibrary } from './components/ExerciseLibrary';
import { FriendsCompetitionSection } from './components/FriendsCompetitionSection';
import { Header } from './components/Header';
import { LandingHero } from './components/LandingHero';
import { useDailyReminder } from './hooks/useDailyReminder';
import {
  computeGamification,
  computeStreaks,
} from './services/gamificationStore';
import { DailyReminderBanner } from './components/DailyReminderBanner';
import { GamificationSection } from './components/GamificationSection';
import { MembershipSection } from './components/MembershipSection';
import { MobileAppShell } from './components/MobileAppShell';
import { OfflineIndicator } from './components/OfflineIndicator';
import { OnboardingBuilder } from './components/OnboardingBuilder';
import { ProgressionDashboard } from './components/ProgressionDashboard';
import { SuccessStories } from './components/SuccessStories';
import { WorkoutTimer } from './components/WorkoutTimer';

function addDaysIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function getInitialViewMode(): 'site' | 'app' {
  if (typeof window === 'undefined') return 'site';
  const params = new URLSearchParams(window.location.search);
  if (['shop','dashboard','privacy'].includes(params.get('page') ?? '')) return 'site';
  const modeParam = params.get('mode');
  if (modeParam === 'app') return 'app';
  if (modeParam === 'site') return 'site';
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone ===
      true;
  return isStandalone ? 'app' : 'site';
}

export default function App() {
  const [page,setPage] = useState(()=>new URLSearchParams(window.location.search).get('page'));
  useEffect(()=>{const update=()=>setPage(new URLSearchParams(window.location.search).get('page'));window.addEventListener('popstate',update);return()=>window.removeEventListener('popstate',update);},[]);
  const isShop = page === 'shop';
  const isPrivacy = page === 'privacy';
  const isDashboard = page === 'dashboard';
  const [publicGoal,setPublicGoal] = useState<UserProfile['goal']>('strength');
  const cmsOwnerUid = useCmsOwner();
  const community = useCommunity();
  const { records: exerciseRecords } = useExerciseMedia();
  const activeCatalog = useMemo(() => applyCatalogPolicy(EXERCISES, exerciseRecords), [exerciseRecords]);
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [locale, setLocaleState] = useState<Locale>(() => loadLocale());
  const [user, setUser] = useState<AppUser | null>(() => privateSessionUid()?loadUser():null);
  const canOpenAdmin = cmsOwnerUid !== null
    && auth.currentUser?.uid === cmsOwnerUid
    && user?.uid === cmsOwnerUid && user.authSource === 'firebase';
  const [plan, setPlan] = useState<UserPlan>(() => privateSessionUid()?loadUser()?.plan ?? 'basic':'basic');
  const [profile, setProfile] = useState<UserProfile>(() => loadProfile());
  const hadCompletedSetup=useRef(!needsPlanSetup(profile));
  useEffect(()=>{const completed=!needsPlanSetup(profile);if(completed&&!hadCompletedSetup.current&&isDashboard){requestAnimationFrame(()=>{const id=window.location.hash==='#timer'?'timer':'schema';revealDashboardTarget(id);});}hadCompletedSetup.current=completed;},[profile.onboardingCompletedAt,isDashboard]);
  const [workouts, setWorkouts] = useState<WorkoutLog[]>(() => loadWorkouts());
  const [measurements, setMeasurements] = useState<BodyMeasurement[]>(() =>
    loadMeasurements()
  );
  const [photos, setPhotos] = useState<ProgressPhoto[]>(() => loadPhotos());
  const [checkoutStatus, setCheckoutStatus] = useState<CheckoutStatus>(() =>
    getCheckoutStatusFromUrl()
  );
  const [activeDayIndex, setActiveDayIndex] = useState(
    () => (new Date().getDay() + 6) % 7
  );
  const [startRequest, setStartRequest] = useState(0);
  const [viewMode, setViewMode] = useState<'site' | 'app'>(() =>
    getInitialViewMode()
  );
  const [authModalOpen, setAuthModalOpen] = useState(()=>new URLSearchParams(window.location.search).get('signup')==='1');
  const [authInitialMode,setAuthInitialMode]=useState<'login'|'register'>(()=>new URLSearchParams(window.location.search).get('signup')==='1'?'register':'login');
  function openRegistration(){setAuthInitialMode('register');setAuthModalOpen(true);}
  function openLogin(){setAuthInitialMode('login');setAuthModalOpen(true);}
  const [docsModalOpen, setDocsModalOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  useEffect(() => {
    if (!canOpenAdmin) { setAdminOpen(false); setDocsModalOpen(false); }
  }, [canOpenAdmin]);
  function openAdmin() {
    if (canOpenAdmin) setAdminOpen(true);
    else setAuthModalOpen(true);
  }


  // CMS, Member Registry, Billing & Playbook state
  const [members, setMembers] = useState<MemberRecord[]>(() => loadMembers());
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [billingSettings, setBillingSettings] = useState<BillingSettings>(() =>
    loadBillingSettings()
  );
  const [qaChecks, setQaChecks] = useState<QaCheckItem[]>(() => loadQaChecks());
  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>(() =>
    loadAuditLog()
  );
  const [rewards, setRewards] = useState<RewardsState>(() => loadRewards());
  const [friends, setFriends] = useState<FriendCompetitor[]>(() =>
    loadFriends()
  );
  const [pricing, setPricing] = useState<PricingConfig>(() =>
    loadPricingConfig()
  );
  const firebaseUidRef = useRef<string | null>(null);
  const [accountIssue, setAccountIssue] = useState<
    ReturnType<typeof initializationError> | null
  >(null);
  const [accountInitializing, setAccountInitializing] = useState(false);
  const accountAttempt = useRef(0);

  useEffect(() => {
    return watchPosts(
      canOpenAdmin,
      (next) => {setPosts(next);setPostError('');},
      () =>
        setPostError(
          'Unable to load shared articles. Publishing is not confirmed.'
        )
    );
  }, [canOpenAdmin]);
  const [postError, setPostError] = useState('');

  const t = DICTIONARIES[locale];
  const adminCopy = ADMIN_COPY[locale];

  const appendAudit = useCallback(
    (entry: Omit<AuditLogEntry, 'id' | 'timestamp'>) => {
      const nextEntry: AuditLogEntry = {
        ...entry,
        id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
      };
      setAuditLog((prev) => {
        const next = [nextEntry, ...prev].slice(0, 120);
        saveAuditLog(next);
        return next;
      });
    },
    []
  );

  useEffect(() => { const update=()=>{if(auth.currentUser)void initializeAccount(auth.currentUser);};window.addEventListener('family-membership-changed',update);return()=>window.removeEventListener('family-membership-changed',update);},[]);

  useEffect(()=>{
    const destination=onboardingDestination({verified:!!auth.currentUser?.emailVerified,signedIn:user?.authSource==='firebase',incomplete:needsPlanSetup(profile),page,app:viewMode==='app'});
    if(destination){const url=new URL(window.location.href);url.searchParams.set('page',destination);url.searchParams.delete('signup');url.hash='schema';window.history.replaceState(null,'',url);setPage(destination);setAuthModalOpen(false);}
  },[user?.uid,user?.authSource,profile.onboardingCompletedAt,page,viewMode]);

  // Run automatic unpaid suspension check on initial app load
  useEffect(() => {
    const initialMembers = loadMembers();
    const initialSettings = loadBillingSettings();
    const result = runAutoSuspensionCheck(initialMembers, initialSettings);
    if (result.newlySuspended.length > 0) {
      setMembers(result.updatedMembers);
      saveMembers(result.updatedMembers);
      setAuditLog((prev) => {
        const next = [...result.newLogs, ...prev].slice(0, 120);
        saveAuditLog(next);
        return next;
      });
    }
  }, []);

  async function initializeAccount(fbUser: FirebaseUser, refresh = false) {
    const attempt = ++accountAttempt.current;
    setAccountInitializing(true);
    setAccountIssue(null);
    try {
      const [account, admin] = await withDeadline((async () => {
        if (refresh) await fbUser.getIdToken(true);
        return Promise.all([
          syncUserAccountDoc(fbUser, theme, locale),
          hasVerifiedAdminAccess(fbUser),
        ]);
      })(), 15000, 'Firebase account initialization timed out.');
      if (
        attempt !== accountAttempt.current ||
        auth.currentUser?.uid !== fbUser.uid
      ) return;
      let familyPlan: string | null = null;
      try { familyPlan = (await withDeadline(communityAction<{plan:string|null}>('familyAccess'),8000,'Family lookup timed out')).plan; } catch { /* Older backend: no family entitlement inferred. */ }
      if(attempt !== accountAttempt.current || auth.currentUser?.uid !== fbUser.uid) return;
      const role = admin ? 'admin' : 'member';
      const appUser: AppUser = {
        uid: fbUser.uid,
        email: account.email,
        displayName: account.displayName,
        role,
        status: 'active',
        plan: role === 'admin' || familyPlan === 'pro' ? 'pro' : account.plan,
        authSource: 'firebase',
        theme: account.theme,
        locale: account.locale,
        updatedAt: new Date().toISOString(),
      };
      setUser(appUser);
      setPlan(appUser.plan);
      saveUser(appUser);
      appendAudit({
        actor: appUser.email,
        type: 'auth',
        message: `${appUser.displayName} signed in with Google (Firebase, ${role}).`,
      });
    } catch (error) {
      if (
        attempt === accountAttempt.current &&
        auth.currentUser?.uid === fbUser.uid
      ) setAccountIssue(initializationError(error));
    } finally {
      if (attempt === accountAttempt.current) setAccountInitializing(false);
    }
  }
  function retryAccount() {
    if (auth.currentUser) void initializeAccount(auth.currentUser, true);
    else setAuthModalOpen(true);
  }

  // Firebase startup connectivity check, public pricing fetch, and Auth state gate
  useEffect(() => {
    void testConnection();
    void fetchPricingFromFirestore().then((remote) => {
      if (remote) {
        setPricing(remote);
        savePricingConfig(remote);
      }
    });

    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      if (!fbUser) {
        accountAttempt.current++;
        setAccountInitializing(false);
        setAccountIssue(null);
        if (firebaseUidRef.current || loadUser()?.authSource === 'firebase') {
          firebaseUidRef.current = null;
          saveUser(null);
          setUser(null);
          setPlan('basic');
          setAdminOpen(false);
        }
        return;
      }

      firebaseUidRef.current = fbUser.uid;
      void initializeAccount(fbUser);
    });

    return () => {
      accountAttempt.current++;
      unsubscribe();
    };
    // Intentionally run once on boot for auth readiness gate
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync active user session whenever the member registry updates
  useEffect(() => {
    if (!user || user.authSource === 'firebase') return;
    const match = members.find(
      (m) => m.email.toLowerCase() === user.email.toLowerCase()
    );
    if (!match) return;
    if (
      match.status !== user.status ||
      match.plan !== user.plan ||
      user.role !== 'member' ||
      match.suspendedReason !== user.suspendedReason
    ) {
      const updated: AppUser = {
        ...user,
        status: match.status,
        plan: match.plan,
        role: 'member',
        suspendedReason: match.suspendedReason,
        updatedAt: new Date().toISOString(),
      };
      setUser(updated);
      setPlan(match.plan);
      saveUser(updated);
    }
  }, [members, user]);

  // Apply Day/Night mode to <html> and persist locally
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'night') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
    setUser((prev) => {
      if (!prev || prev.theme === theme) return prev;
      const updated: AppUser = {
        ...prev,
        theme,
        updatedAt: new Date().toISOString(),
      };
      saveUser(updated);
      return updated;
    });
  }, [theme]);

  // Sync locale with <html lang>, document title/meta, and localStorage
  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = t.meta.title;
    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) {
      descMeta.setAttribute('content', t.meta.description);
    }
    saveLocale(locale);
    setUser((prev) => {
      if (!prev || prev.locale === locale) return prev;
      const updated: AppUser = {
        ...prev,
        locale,
        updatedAt: new Date().toISOString(),
      };
      saveUser(updated);
      return updated;
    });
  }, [locale, t.meta.description, t.meta.title]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
  }, []);

  const formatDate = useCallback(
    (isoDate: string) => formatLocaleDate(isoDate, locale),
    [locale]
  );

  const formatNumber = useCallback(
    (value: number, decimals = 1) =>
      formatLocaleNumber(value, locale, decimals),
    [locale]
  );

  const i18nValue = useMemo(
    () => ({
      locale,
      t,
      setLocale,
      formatDate,
      formatNumber,
    }),
    [locale, t, setLocale, formatDate, formatNumber]
  );

  const campaignActive =
    community.uid === user?.uid &&
    community.account?.grant &&
    Date.parse(community.account.grant.freeUntil) > Date.now();
  const effectivePlan: UserPlan =
    user?.status === 'suspended'
      ? 'basic'
      : campaignActive
        ? 'pro'
        : user?.authSource === 'firebase'
          ? user.plan
          : plan;
  const schedule = useMemo(() => generateWeeklySchedule(profile, activeCatalog.filter((e) => effectivePlan === 'pro' || !e.isPro)), [profile, activeCatalog, effectivePlan]);
  const activeDay = schedule[activeDayIndex] ?? schedule[0];

  const userWeeklyWorkouts = useMemo(() => {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const cutoff = sevenDaysAgo.toISOString().slice(0, 10);
    return workouts.filter((w) => w.completed && w.date >= cutoff).length;
  }, [workouts]);

  const userStreakDays = useMemo(() => {
    if(user?.authSource==='firebase')return computeStreaks(workouts).currentStreak;
    if (user) {
      const match = members.find(
        (m) => m.email.toLowerCase() === user.email.toLowerCase()
      );
      if (match) return match.currentStreakDays;
    }
    return workouts.length;
  }, [members, user, workouts]);

  const gamification = useMemo(
    () => computeGamification(workouts, measurements.length, friends.length),
    [workouts, measurements.length, friends.length]
  );

  const reminder = useDailyReminder(Boolean(user) && (isDashboard || viewMode === 'app'), workouts, locale);

  function scrollToId(id: string) {
    revealDashboardTarget(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function switchViewMode(nextMode: 'site' | 'app', scrollTarget?: string) {
    setViewMode(nextMode);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (nextMode === 'app') {
        url.searchParams.set('mode', 'app');
      } else {
        url.searchParams.delete('mode');
      }
      window.history.replaceState({}, '', url.toString());
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    if (nextMode === 'site' && scrollTarget) {
      window.setTimeout(() => scrollToId(scrollTarget), 80);
    }
  }

  function persistMembers(updater: (prev: MemberRecord[]) => MemberRecord[]) {
    setMembers((prev) => {
      const next = updater(prev);
      saveMembers(next);
      return next;
    });
  }

  function handleToggleTheme() {
    setTheme((prev) => {
      const next = prev === 'day' ? 'night' : 'day';
      if (firebaseUidRef.current) {
        void updateUserPreferencesInFirestore(firebaseUidRef.current, {
          theme: next,
        }).catch(() => {});
      }
      return next;
    });
  }

  function handleSaveProfile(next: UserProfile) {
    setProfile(next);
    if(privateSessionUid())saveProfile(next);
    if (user) {
      persistMembers((prev) =>
        prev.map((m) =>
          m.email.toLowerCase() === user.email.toLowerCase()
            ? { ...m, injuries: next.injuries }
            : m
        )
      );
    }
  }

  function handleStartDay(day: ScheduledDay) {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    setActiveDayIndex(day.dayIndex);
    window.history.replaceState(null,'',`${window.location.pathname}${window.location.search}#timer`);
    requestAnimationFrame(()=>scrollToId('timer'));
  }

  function handleLogWorkout(entry: Omit<WorkoutLog, 'id'>) {
    if (
      entry.source === 'calendar' &&
      workouts.some((w) => w.completed && w.date === entry.date)
    )
      return;
    const newLog: WorkoutLog = {
      ...entry,
      id: entry.source==='gym'&&entry.importId?entry.importId:`w_${crypto.randomUUID()}`,
    };
    const next = [newLog, ...workouts];
    setWorkouts(previous=>{const merged=appendWorkoutSafely(previous,newLog);if(merged===previous)return previous;if(privateSessionUid())saveWorkouts(merged);return merged;});

    // Sync live progress back to logged-in member's record for admin charts
    if (user) {
      persistMembers((prev) =>
        prev.map((m) => {
          if (m.email.toLowerCase() !== user.email.toLowerCase()) return m;
          const nextProgress = m.progress.map((pt, idx) =>
            idx === m.progress.length - 1
              ? { ...pt, workouts: pt.workouts + 1 }
              : pt
          );
          return {
            ...m,
            totalWorkouts: m.totalWorkouts + 1,
            currentStreakDays: computeStreaks(next).currentStreak,
            lastActiveDate: new Date().toISOString().slice(0, 10),
            progress: nextProgress,
          };
        })
      );
    }
  }

  function handleDeleteWorkout(id: string) {
    const removed = workouts.find((w) => w.id === id);
    const next = workouts.filter((w) => w.id !== id);
    setWorkouts(next);
    if(privateSessionUid())saveWorkouts(next);
    if (user && removed?.completed) {
      persistMembers((previous) => previous.map((member) =>
        member.email.toLowerCase() === user.email.toLowerCase()
          ? {
              ...member,
              totalWorkouts: Math.max(0, member.totalWorkouts - 1),
              currentStreakDays: computeStreaks(next).currentStreak,
            }
          : member
      ));
    }
  }

  function handleAddMeasurement(entry: Omit<BodyMeasurement, 'id'>) {
    const nextEntry: BodyMeasurement = {
      ...entry,
      id: `m_${Date.now()}`,
    };
    const next = [...measurements, nextEntry];
    setMeasurements(next);
    if(privateSessionUid())saveMeasurements(next);
    handleSaveProfile({ ...profile, weightKg: entry.weightKg });

    if (user) {
      persistMembers((prev) =>
        prev.map((m) => {
          if (m.email.toLowerCase() !== user.email.toLowerCase()) return m;
          const nextProgress = m.progress.map((pt, idx) =>
            idx === m.progress.length - 1
              ? { ...pt, weightKg: entry.weightKg }
              : pt
          );
          return { ...m, progress: nextProgress };
        })
      );
    }
  }

  function handleAddPhoto(photo: Omit<ProgressPhoto, 'id'>): boolean {
    const newPhoto: ProgressPhoto = {
      ...photo,
      id: `p_${Date.now()}`,
    };
    const next = [newPhoto, ...photos];
    const ok = savePhotos(next);
    if (ok) {
      setPhotos(next);
    }
    return ok;
  }

  function handleDeletePhoto(id: string) {
    const next = photos.filter((p) => p.id !== id);
    setPhotos(next);
    savePhotos(next);
  }

  // Kept as compatibility callbacks for isolated demos; never authenticate a real member locally.
  function handleLoginMember(_member:MemberRecord) {setAuthModalOpen(true);}
  function handleRegisterMember(_email:string,_name:string,_passwordHash:string):MemberRecord {
    throw new Error('Local account creation is disabled. Use Firebase registration.');
  }

  async function handleGoogleSignIn() {
    await signInWithGoogle();
  }

  function handleSignOut() {
    if(privateSessionHasUnsaved()&&!window.confirm('Det finns osparade privata ändringar. Logga ut ändå? / Unsaved private changes will be lost. Sign out anyway?'))return;
    accountAttempt.current++;
    setAccountInitializing(false);
    setAccountIssue(null);
    if (firebaseUidRef.current) {
      firebaseUidRef.current = null;
      void signOutFirebase();
    }
    saveUser(null);
    setUser(null);
    setPlan('basic');
    setAdminOpen(false);
  }

  function handleSelectPlan(nextPlan: UserPlan) {
    if (user?.authSource === 'firebase') {
      scrollToId('medlemskap');
      return; // Plan previews cannot change a shared paid entitlement.
    }
    setPlan(nextPlan);
    if (user) {
      const updated: AppUser = {
        ...user,
        plan: nextPlan,
        updatedAt: new Date().toISOString(),
      };
      setUser(updated);
      saveUser(updated);
      persistMembers((prev) =>
        prev.map((m) =>
          m.email.toLowerCase() === user.email.toLowerCase()
            ? {
                ...m,
                plan: nextPlan,
                billingStatus: nextPlan === 'pro' ? 'paid' : 'free',
                monthlyValueEur:
                  nextPlan === 'pro' && m.role === 'member' ? 9 : 0,
                nextBillingDate: nextPlan === 'pro' ? addDaysIso(30) : '',
              }
            : m
        )
      );
    }
  }

  function handleDismissCheckoutBanner() {
    setCheckoutStatus(null);
    clearCheckoutStatusFromUrl();
  }

  // --- Rewards, Referrals, Gift Subscriptions & Friends Competition ---
  function handleUpdateRewards(next: RewardsState) {
    setRewards(next);
    saveRewards(next);
  }

  async function handleStartFreeMonth() {
    if (!community.uid) {
      setAuthModalOpen(true);
      return;
    }
    await community.run('claimCampaign');
  }

  function handleSendReferral(email: string) {
    const trimmed = email.trim().toLowerCase();
    if (!trimmed) return;
    const today = new Date().toISOString().slice(0, 10);
    const nextRewards: RewardsState = {
      ...rewards,
      referrals: [
        {
          id: `ref_${Date.now()}`,
          email: trimmed,
          status: 'invited',
          date: today,
        },
        ...rewards.referrals,
      ],
    };
    handleUpdateRewards(nextRewards);
    appendAudit({
      actor: user?.email || 'guest',
      type: 'auth',
      message: `Referral invite sent to ${trimmed}.`,
    });
  }

  function handleAcceptReferralDemo(referralId: string) {
    const nextRewards: RewardsState = {
      ...rewards,
      referrals: rewards.referrals.map((r) =>
        r.id === referralId ? { ...r, status: 'accepted' as const } : r
      ),
    };
    handleUpdateRewards(nextRewards);
  }

  function handleCreateGiftSubscription(recipientEmail: string) {
    const trimmed = recipientEmail.trim().toLowerCase();
    if (!trimmed) return;
    const today = new Date().toISOString().slice(0, 10);
    const code = generateGiftCode();
    const nextRewards: RewardsState = {
      ...rewards,
      giftSubscriptions: [
        {
          id: `gift_${Date.now()}`,
          code,
          recipientEmail: trimmed,
          createdAt: today,
          status: 'active',
        },
        ...rewards.giftSubscriptions,
      ],
    };
    handleUpdateRewards(nextRewards);
    appendAudit({
      actor: user?.email || 'member',
      type: 'plan',
      message: `Gift subscription ${code} created for ${trimmed}.`,
    });
  }

  function handleAddFriend(name: string, email: string) {
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanName || !cleanEmail) return;
    if(user?.authSource==='firebase')return; // Real friends use accepted server relationships, never simulated stats.
    const weekly = 0;
    const nextFriend: FriendCompetitor = {
      id: `fr_${Date.now()}`,
      name: cleanName,
      email: cleanEmail,
      weeklyWorkouts: weekly,
      streakDays: 0,
      totalMinutes: weekly * 15,
    };
    setFriends((prev) => {
      const next = [nextFriend, ...prev];
      saveFriends(next);
      return next;
    });
  }

  function handleRemoveFriend(id: string) {
    setFriends((prev) => {
      const next = prev.filter((f) => f.id !== id);
      saveFriends(next);
      return next;
    });
  }

  function handleNudgeFriend(id: string) {
    const now = new Date().toISOString().slice(0, 10);
    setFriends((prev) => {
      const next = prev.map((f) =>
        f.id === id ? { ...f, lastNudgedAt: now } : f
      );
      saveFriends(next);
      return next;
    });
  }

  // --- Admin CMS handlers ---
  function handleUpdateBillingSettings(next: BillingSettings) {
    setBillingSettings(next);
    saveBillingSettings(next);
  }

  async function handleUpdatePricing(next: PricingConfig) {
    if (!auth.currentUser || !await hasVerifiedAdminAccess(auth.currentUser)) {
      throw new Error('Sign in as a verified Firebase administrator to publish pricing.');
    }
    await savePricingToFirestore(next);
    setPricing(next);
    savePricingConfig(next);
    appendAudit({
      actor: user?.email || 'admin',
      type: 'plan',
      message: 'Saved explicit shared membership pricing. Payment-provider billing is unchanged.',
    });
  }
  async function handleResetPricing() {
    await handleUpdatePricing(explicitPrices(DEFAULT_PRICING_CONFIG));
  }

  function handleRunBillingCheck(): number {
    const result = runAutoSuspensionCheck(members, billingSettings);
    if (result.newlySuspended.length > 0) {
      setMembers(result.updatedMembers);
      saveMembers(result.updatedMembers);
      setAuditLog((prev) => {
        const next = [...result.newLogs, ...prev].slice(0, 120);
        saveAuditLog(next);
        return next;
      });
    }
    return result.newlySuspended.length;
  }

  function handleToggleSuspendMember(memberId: string, reason?: string) {
    let targetName = '';
    let becameSuspended = false;
    persistMembers((prev) =>
      prev.map((m) => {
        if (m.id !== memberId) return m;
        targetName = m.displayName;
        if (m.status === 'suspended') {
          becameSuspended = false;
          return {
            ...m,
            status: m.billingStatus === 'overdue' ? 'past_due' : 'active',
            suspendedAt: undefined,
            suspendedReason: undefined,
          };
        }
        becameSuspended = true;
        return {
          ...m,
          status: 'suspended',
          suspendedAt: new Date().toISOString().slice(0, 10),
          suspendedReason: reason || 'Manual suspension by admin',
        };
      })
    );
    if (targetName) {
      appendAudit({
        actor: user?.email || 'admin',
        type: becameSuspended ? 'manual_suspend' : 'reactivate',
        message: becameSuspended
          ? `${targetName} suspended manually (${reason || 'admin action'}).`
          : `${targetName} reactivated by admin.`,
      });
    }
  }

  function handleMarkMemberPaid(memberId: string) {
    let targetName = '';
    persistMembers((prev) =>
      prev.map((m) => {
        if (m.id !== memberId) return m;
        targetName = m.displayName;
        return {
          ...m,
          status: 'active',
          billingStatus: 'paid',
          lastPaymentDate: new Date().toISOString().slice(0, 10),
          nextBillingDate: addDaysIso(30),
          suspendedAt: undefined,
          suspendedReason: undefined,
        };
      })
    );
    if (targetName) {
      appendAudit({
        actor: user?.email || 'admin',
        type: 'payment',
        message: `${targetName} payment settled — account active (+30 days).`,
      });
    }
  }

  function handleMarkMemberOverdue(memberId: string) {
    let targetName = '';
    persistMembers((prev) =>
      prev.map((m) => {
        if (m.id !== memberId) return m;
        targetName = m.displayName;
        return {
          ...m,
          status: 'past_due',
          billingStatus: 'overdue',
          nextBillingDate: addDaysIso(-5),
        };
      })
    );
    if (targetName) {
      appendAudit({
        actor: user?.email || 'admin',
        type: 'payment',
        message: `${targetName} marked overdue (-5 days).`,
      });
    }
  }

  function handleSimulateRestorePayment(email: string) {
    const match = members.find(
      (m) => m.email.toLowerCase() === email.toLowerCase()
    );
    if (match) {
      handleMarkMemberPaid(match.id);
    }
  }

  function handleToggleMemberPlan(memberId: string) {
    let targetName = '';
    let nextPlanLabel = '';
    persistMembers((prev) =>
      prev.map((m) => {
        if (m.id !== memberId) return m;
        const nextPlan: UserPlan = m.plan === 'pro' ? 'basic' : 'pro';
        targetName = m.displayName;
        nextPlanLabel = nextPlan.toUpperCase();
        return {
          ...m,
          plan: nextPlan,
          billingStatus: nextPlan === 'pro' ? 'paid' : 'free',
          monthlyValueEur: nextPlan === 'pro' ? 9 : 0,
          nextBillingDate: nextPlan === 'pro' ? addDaysIso(30) : '',
        };
      })
    );
    if (targetName) {
      appendAudit({
        actor: user?.email || 'admin',
        type: 'plan',
        message: `${targetName} switched to ${nextPlanLabel}.`,
      });
    }
  }

  function handleAddMember(name: string, email: string, memberPlan: UserPlan) {
    const today = new Date().toISOString().slice(0, 10);
    const created: MemberRecord = {
      id: `mem_${Date.now()}`,
      email,
      displayName: name,
      role: 'member',
      plan: memberPlan,
      status: 'active',
      billingStatus: memberPlan === 'pro' ? 'paid' : 'free',
      monthlyValueEur: memberPlan === 'pro' ? 9 : 0,
      joinedDate: today,
      lastActiveDate: today,
      nextBillingDate: memberPlan === 'pro' ? addDaysIso(30) : '',
      lastPaymentDate: memberPlan === 'pro' ? today : undefined,
      totalWorkouts: 0,
      currentStreakDays: 0,
      readinessScore: 72,
      injuries: [],
      locale,
      progress: ['W1', 'W2', 'W3', 'W4', 'W5', 'W6'].map((week) => ({
        week,
        workouts: 0,
        weightKg: 75,
        pushups: 10,
        squats: 20,
        plankSec: 30,
      })),
    };
    persistMembers((prev) => [created, ...prev]);
    appendAudit({
      actor: user?.email || 'admin',
      type: 'auth',
      message: `Added member ${name} (${memberPlan.toUpperCase()}) manually.`,
    });
  }

  async function handleSavePost(
    postData: Omit<BlogPost, 'id'> & { id?: string }
  ): Promise<boolean> {
    setPostError('');
    try {
      await publishPost(postData);
      return true;
    } catch {
      setPostError(
        'Article was not published. Deploy the Firestore rules and sign in as an authorized administrator.'
      );
      return false;
    }
  }

  async function handleDeletePost(postId: string) {
    setPostError('');
    try {
      await removePost(postId);
    } catch {
      setPostError('Article deletion failed. Shared articles are unchanged.');
    }
  }

  async function handleTogglePostStatus(postId: string) {
    const post = posts.find((p) => p.id === postId);
    if (post)
      await handleSavePost({
        ...post,
        status: post.status === 'published' ? 'draft' : 'published',
      });
  }

  function handleCycleQaStatus(qaId: string) {
    setQaChecks((prev) => {
      const order: QaCheckItem['status'][] = ['pending', 'passed', 'blocked'];
      const next = prev.map((item) => {
        if (item.id !== qaId) return item;
        const nextStatus =
          order[(order.indexOf(item.status) + 1) % order.length];
        return { ...item, status: nextStatus };
      });
      saveQaChecks(next);
      return next;
    });
  }

  return (
    <I18nContext.Provider value={i18nValue}>
      {!adminOpen && (isDashboard || viewMode === 'app') && (
        <AccountInitializationNotice
          issue={accountIssue}
          busy={accountInitializing}
          onRetry={retryAccount}
          onSignIn={openLogin}
        />
      )}
      {viewMode === 'app' ? (
        <>
          <MobileAppShell
            theme={theme}
            user={user}
            plan={effectivePlan}
            profile={profile}
            schedule={schedule}
            activeDay={activeDay}
            workouts={workouts}
            measurements={measurements}
            photos={photos}
            userWeeklyWorkouts={userWeeklyWorkouts}
            userStreakDays={userStreakDays}
            friends={friends}
            gamification={gamification}
            reminder={reminder}
            onSelectDay={setActiveDayIndex}
            onSaveProfile={handleSaveProfile}
            onStartDay={handleStartDay}
            onLogWorkout={handleLogWorkout}
            onDeleteWorkout={handleDeleteWorkout}
            onAddMeasurement={handleAddMeasurement}
            onAddPhoto={handleAddPhoto}
            onDeletePhoto={handleDeletePhoto}
            onAddFriend={handleAddFriend}
            onRemoveFriend={handleRemoveFriend}
            onNudgeFriend={handleNudgeFriend}
            onToggleTheme={handleToggleTheme}
            onOpenAuth={openLogin}
            onGoogleSignIn={handleGoogleSignIn}
            onSignOut={handleSignOut}
            onOpenAdmin={openAdmin}
        canOpenAdmin={canOpenAdmin}
            onOpenMembership={() => window.location.assign('/?page=dashboard#medlemskap')}
            onSwitchToFullSite={() => window.location.assign('/')}
          />
          <OfflineIndicator />
        </>
      ) : (
        <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
          <Header
            homeLinkPrefix={isShop || isDashboard ? '/' : ''}
            theme={theme}
            user={user}
            onToggleTheme={handleToggleTheme}
            primaryLabel={user&&needsPlanSetup(profile)?({sv:'Bygg min plan',en:'Build my plan',fr:'Créer mon programme',de:'Meinen Plan erstellen'}[locale]):undefined}
            onPrimaryAction={() => isDashboard && user ? scrollToId(needsPlanSetup(profile)?'schema':'timer') : window.location.assign(user?'/?page=dashboard#timer':'/?page=dashboard&signup=1#schema')}
            onOpenAuth={openLogin}
            onOpenAdmin={openAdmin}
        canOpenAdmin={canOpenAdmin}
            onOpenAppMode={() => window.location.assign('/?mode=app')}
          />

          <MemberOnly signedIn={Boolean(user) && isDashboard}>
            <DailyReminderBanner
              reminder={reminder}
              onStartWorkout={() => scrollToId('workout-calendar')}
            />
          </MemberOnly>

          {isDashboard && user?.status === 'suspended' && (
            <div className="border-b border-[var(--accent-warning)]/40 bg-[var(--accent-warning)]/12">
              <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
                <div className="flex items-start gap-2.5 text-xs sm:text-sm">
                  <AlertTriangle
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-warning)]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-bold text-[var(--text-primary)]">
                      {adminCopy.suspendedBannerTitle}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {user.suspendedReason || adminCopy.suspendedBannerBody}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleSimulateRestorePayment(user.email)}
                    className="inline-flex min-h-[34px] items-center rounded-lg bg-[var(--accent-primary)] px-3 text-xs font-semibold text-white cursor-pointer"
                  >
                    {adminCopy.suspendedPayBtn}
                  </button>
                  <button
                    type="button"
                    onClick={openLogin}
                    className="inline-flex min-h-[34px] items-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                  >
                    {adminCopy.suspendedContactBtn}
                  </button>
                </div>
              </div>
            </div>
          )}

          <CheckoutBanner
            status={checkoutStatus}
            onDismiss={handleDismissCheckoutBanner}
          />

          <main>
            {isPrivacy?<PrivacyPage/>:isShop ? <ShopPage /> : isDashboard ? <MemberDashboard signedIn={Boolean(user)} onSignIn={openLogin} onboarding={user&&needsPlanSetup(profile)?<MemberSetup onSignOut={handleSignOut}><OnboardingBuilder profile={profile} schedule={schedule} onSaveProfile={handleSaveProfile} onStartDay={handleStartDay}/></MemberSetup>:undefined}>
            {user&&new URLSearchParams(window.location.search).get('friendInvite')&&<AcceptFriendInvitation id={new URLSearchParams(window.location.search).get('friendInvite')!}/>}
            {user && (
              <DashboardView page="overview"><GamificationSection
                summary={gamification}
                reminder={reminder}
                showNotifControls
              /></DashboardView>
            )}

            {user && <>
            <DashboardPanel title={locale==='sv'?'Framsteg och gympass':'Progress & gym workouts'} description={locale==='sv'?'Vikt, historik, import och diagram':'Weight, history, import and charts'} page="progress" icon={ChartNoAxesCombined} defaultOpen><ProgressionDashboard
              onLogWorkout={handleLogWorkout}
              plan={effectivePlan}
              profile={profile}
              workouts={workouts}
              measurements={measurements}
              photos={photos}
              onAddMeasurement={handleAddMeasurement}
              onAddPhoto={handleAddPhoto}
              onDeletePhoto={handleDeletePhoto}
              onDeleteWorkout={handleDeleteWorkout}
              onUpgradeClick={() => scrollToId('medlemskap')}
            /></DashboardPanel>

            <DashboardPanel title={locale==='sv'?'Vänner och meddelanden':'Friends & messages'} description={locale==='sv'?'Bjud in, godkänn vänskap och skriv privat':'Invite, accept friendships and message privately'} page="friends" icon={Users}><FriendsCompetitionSection
              user={user}
              userWeeklyWorkouts={userWeeklyWorkouts}
              userStreakDays={userStreakDays}
              friends={friends}
              onAddFriend={handleAddFriend}
              onRemoveFriend={handleRemoveFriend}
              onNudgeFriend={handleNudgeFriend}
              onOpenAuth={openLogin}
            /></DashboardPanel>

            </>}
            {user && <>
            <MemberWellness key={user.uid} workouts={workouts}/>
            <DashboardView page="membership"><SignupSurveyCampaign /></DashboardView>
            <DashboardView page="overview"><MemberNotifications workouts={workouts} bestStreak={gamification.bestStreak} /></DashboardView>
            <DashboardView page="overview"><TodayWorkout
              day={schedule[(new Date().getDay() + 6) % 7]}
              onStart={() => {
                setActiveDayIndex((new Date().getDay() + 6) % 7);
                setStartRequest((n) => n + 1);
                scrollToId('timer');
              }}
            /></DashboardView>
            <DashboardView page="membership"><MemberOffer/></DashboardView>
            <DashboardPanel title={locale==='sv'?'Community och belöningar':'Community & rewards'} description={locale==='sv'?'Dina erbjudanden och utmaningar':'Your offers and challenges'} page="community" icon={Globe}><CommunityHub onSignIn={openLogin} /></DashboardPanel>
            </>}
            <DashboardPanel title={locale==='sv'?'Min plan':'My plan'} description={locale==='sv'?'Veckoschema och profilinställningar':'Weekly schedule and profile settings'} page="training" icon={ClipboardList}><OnboardingBuilder
              profile={profile}
              schedule={schedule}
              onSaveProfile={handleSaveProfile}
              onStartDay={handleStartDay}
            /></DashboardPanel>

            <MemberOnly signedIn={Boolean(user)}>
              <DashboardView page="training"><WorkoutTimer
                startRequest={startRequest}
                activeDay={activeDay}
                progressionPhase={profile.progressionPhase}
                bodyWeightKg={profile.weightKg}
                onLogWorkout={handleLogWorkout}
              /></DashboardView>
            </MemberOnly>
            <DashboardView page="training"><SponsorBanners placement="before-exercises" /></DashboardView>
            <DashboardPanel title={locale==='sv'?'Övningsbibliotek':'Exercise library'} description={locale==='sv'?'Teknik, bilder och alternativ':'Technique, images and alternatives'} page="training" icon={BookOpen}><ExerciseLibrary
              isLoggedIn={Boolean(user)}
              plan={effectivePlan}
              userInjuries={profile.injuries}
              onUpgradeClick={() => scrollToId('medlemskap')}
              onOpenAuth={openLogin}
            /></DashboardPanel>

            {user && (
              <DashboardPanel title={locale==='sv'?'Träningskalender':'Workout calendar'} description={locale==='sv'?'Dagar, pass och kontinuitet':'Days, workouts and consistency'} page="progress" icon={CalendarDays}><WorkoutCalendar
                workouts={workouts}
                onLogWorkout={handleLogWorkout}
                onDeleteWorkout={handleDeleteWorkout}
              /></DashboardPanel>
            )}
            <DashboardPanel title={locale==='sv'?'Mitt medlemskap':'My membership'} description={locale==='sv'?'Planer, priser och kontoalternativ':'Plans, pricing and account options'} page="membership" icon={CreditCard}><MembershipSection
              user={user}
              plan={effectivePlan}
              pricing={pricing}
              rewards={rewards}
              onUpdateRewards={handleUpdateRewards}
              onStartFreeMonth={handleStartFreeMonth}
              onSendReferral={handleSendReferral}
              onAcceptReferralDemo={handleAcceptReferralDemo}
              onCreateGiftSubscription={handleCreateGiftSubscription}
              onSelectPlanPreview={handleSelectPlan}
              onOpenAuth={openRegistration}
            /></DashboardPanel>
            </MemberDashboard> : <>

            <LandingHero
              goal={publicGoal}
              onSelectGoal={setPublicGoal}
              user={null}
              plan="basic"
              completedCount={0}
              onBuildSchedule={() => window.location.assign('/?page=dashboard&signup=1#schema')}
              onComparePlans={() => scrollToId('medlemskap')}
              onOpenAuth={() => window.location.assign('/?page=dashboard&signup=1')}
              onOpenAppMode={() => window.location.assign('/?mode=app')}
            />

            <MemberOffer/>
            <SignupSurveyCampaign homepage />
            <SponsorBanners placement="after-hero" />
            <PublicShowcase />
            <SuccessStories />

            <BlogSection posts={posts} />

            <SponsorBanners placement="before-exercises" />
            <ExerciseLibrary isLoggedIn={false} plan="basic" userInjuries={[]}
              onUpgradeClick={() => window.location.assign('/?page=dashboard#ovningar')}
              onOpenAuth={() => window.location.assign('/?page=dashboard&signup=1')} />

            <SponsorBanners placement="before-membership" />
            <MembershipSection
              user={null}
              plan="basic"
              pricing={pricing}
              rewards={rewards}
              onUpdateRewards={handleUpdateRewards}
              onStartFreeMonth={() => window.location.assign('/?page=dashboard#medlemskap')}
              onSendReferral={handleSendReferral}
              onAcceptReferralDemo={handleAcceptReferralDemo}
              onCreateGiftSubscription={handleCreateGiftSubscription}
              onSelectPlanPreview={(plan) => window.location.assign(`/?demo=${plan}`)}
              onOpenAuth={() => window.location.assign('/?page=dashboard&signup=1')}
            />
            </>}
          </main>

          <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)]/55 py-10">
            <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
              <div>
                <p className="font-display text-lg font-extrabold text-[var(--text-primary)]">
                  calathltx.com
                </p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  {t.footer.tagline}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-[var(--text-secondary)]">
                <a href="/?page=dashboard#schema" className="hover:text-[var(--text-primary)]">
                  {t.nav.schedule}
                </a>
                <a href="/?page=dashboard#timer" className="hover:text-[var(--text-primary)]">
                  {t.nav.timer}
                </a>
                <a
                  href={`${isShop || isDashboard ? '/' : ''}#ovningar`}
                  className="hover:text-[var(--text-primary)]"
                >
                  {t.nav.exercises}
                </a>
                <a href={`${isShop || isDashboard ? '/' : ''}#blogg`} className="hover:text-[var(--text-primary)]">
                  {adminCopy.navBlog}
                </a>
                <a href="/?page=privacy" className="hover:text-[var(--text-primary)]">{locale==='sv'?'Integritet':'Privacy'}</a>
                <a href="/?page=dashboard" className="hover:text-[var(--text-primary)]">Dashboard</a>
                <a href="/?page=shop" className="hover:text-[var(--text-primary)]">{locale === 'sv' ? 'Webbshop' : 'Shop'}</a>
                {canOpenAdmin && <>
                <button
                  type="button"
                  onClick={openAdmin}
                  className="font-semibold text-[var(--accent-primary)] hover:underline underline-offset-4 cursor-pointer"
                >
                  {adminCopy.adminAccessBtn}
                </button>
                </>}
              </div>
            </div>
          </footer>
          <OfflineIndicator />
        </div>
      )}

      <AuthModal
        open={authModalOpen}
        initialMode={authInitialMode}
        user={user}
        plan={effectivePlan}
        members={members}
        onClose={() => setAuthModalOpen(false)}
        onLoginMember={handleLoginMember}
        onRegisterMember={handleRegisterMember}
        onGoogleSignIn={handleGoogleSignIn}
        onSignOut={handleSignOut}
        onSwitchPlan={handleSelectPlan}
        onOpenAdmin={openAdmin}
        canOpenAdmin={canOpenAdmin}
        onSimulateRestorePayment={handleSimulateRestorePayment}
      />

      {canOpenAdmin && <AdminDashboard
        open={adminOpen}
        accountRecovery={
          <AccountInitializationNotice
            issue={accountIssue}
            busy={accountInitializing}
            onRetry={retryAccount}
            onSignIn={() => { setAdminOpen(false); setAuthModalOpen(true); }}
          />
        }
        canEditExerciseMedia={canOpenAdmin}
        postError={postError}
        members={members}
        posts={posts}
        billingSettings={billingSettings}
        pricing={pricing}
        qaChecks={qaChecks}
        auditLog={auditLog}
        onClose={() => setAdminOpen(false)}
        onUpdateBillingSettings={handleUpdateBillingSettings}
        onUpdatePricing={handleUpdatePricing}
        onResetPricing={handleResetPricing}
        onRunBillingCheck={handleRunBillingCheck}
        onToggleSuspendMember={handleToggleSuspendMember}
        onMarkMemberPaid={handleMarkMemberPaid}
        onMarkMemberOverdue={handleMarkMemberOverdue}
        onToggleMemberPlan={handleToggleMemberPlan}
        onAddMember={handleAddMember}
        onSavePost={handleSavePost}
        onDeletePost={handleDeletePost}
        onTogglePostStatus={handleTogglePostStatus}
        onCycleQaStatus={handleCycleQaStatus}
        onOpenDocs={() => {if (canOpenAdmin) setDocsModalOpen(true);}}
      />}

      {canOpenAdmin && <ArchitectureModal
        open={docsModalOpen}
        onClose={() => setDocsModalOpen(false)}
      />}
    </I18nContext.Provider>
  );
}
