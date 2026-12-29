import {privateSessionUid,readPrivate,writePrivate} from './privateSession';
import { LIFESTYLE_POSTS } from '../data/lifestylePosts';
import {
  AuditLogEntry,
  BillingSettings,
  BlogPost,
  MemberProgressPoint,
  MemberRecord,
  QaCheckItem,
  SiteMetricPoint,
} from '../types/calcomp';

const CMS_KEYS = {
  members: 'calcomp_cms_members_v1',
  posts: 'calcomp_cms_posts_v1',
  billing: 'calcomp_cms_billing_v1',
  qa: 'calcomp_cms_qa_v1',
  audit: 'calcomp_cms_audit_v1',
} as const;

export const BLOG_COVER_OPTIONS = [
  {
    id: 'morning',
    label: 'Morning Session',
    url: '/src/assets/images/hero_calcomp_morning_1798368513063.jpg',
  },
  {
    id: 'desk',
    label: 'Desk Mobility',
    url: '/src/assets/images/story_desk_worker_1798368513903.jpg',
  },
  {
    id: 'parent',
    label: 'Home Routine',
    url: '/src/assets/images/story_parent_home_1798368513738.jpg',
  },
  {
    id: 'runner',
    label: 'Runner Strength',
    url: '/src/assets/images/story_runner_strength_1798368514506.jpg',
  },
];

function daysFromNowIso(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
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

function writeJson<T>(key: string, value: T): void {
  if(privateSessionUid()){writePrivate(key,value);return;}
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in demo mode
  }
}

export async function hashPassword(plain: string): Promise<string> {
  const normalized = plain.trim();
  if (!normalized) return '';
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const data = new TextEncoder().encode(`calcomp_local_v1:${normalized}`);
    const digest = await window.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Minimal fallback for environments without SubtleCrypto
  let hash = 0;
  for (let i = 0; i < normalized.length; i += 1) {
    hash = (hash * 31 + normalized.charCodeAt(i)) >>> 0;
  }
  return `fb_${hash.toString(16)}`;
}

function makeProgress(
  startWeight: number,
  weightDelta: number,
  startPush: number,
  startSquat: number,
  startPlank: number,
  baseWorkouts: number
): MemberProgressPoint[] {
  return ['W1', 'W2', 'W3', 'W4', 'W5', 'W6'].map((week, idx) => ({
    week,
    workouts: Math.max(
      1,
      Math.min(
        6,
        Math.round(baseWorkouts + (idx % 2 === 0 ? 0 : 1) + idx * 0.2)
      )
    ),
    weightKg: Number((startWeight + weightDelta * (idx / 5)).toFixed(1)),
    pushups: Math.round(startPush + idx * 2.2),
    squats: Math.round(startSquat + idx * 3.1),
    plankSec: Math.round(startPlank + idx * 7),
  }));
}

function createSeedMembers(): MemberRecord[] {
  return [
    {
      id: 'mem_admin_owner',
      email: 'wigrund81@gmail.com',
      displayName: 'Site Owner',
      role: 'admin',
      plan: 'pro',
      status: 'active',
      billingStatus: 'paid',
      monthlyValueEur: 0,
      joinedDate: daysFromNowIso(-180),
      lastActiveDate: daysFromNowIso(0),
      nextBillingDate: daysFromNowIso(30),
      lastPaymentDate: daysFromNowIso(-1),
      totalWorkouts: 74,
      currentStreakDays: 14,
      readinessScore: 91,
      injuries: [],
      locale: 'sv',
      progress: makeProgress(81.2, -2.4, 24, 34, 65, 5),
    },
    {
      id: 'mem_01',
      email: 'erik.lindqvist@example.se',
      displayName: 'Erik Lindqvist',
      role: 'member',
      plan: 'pro',
      status: 'active',
      billingStatus: 'paid',
      monthlyValueEur: 9,
      joinedDate: daysFromNowIso(-135),
      lastActiveDate: daysFromNowIso(-1),
      nextBillingDate: daysFromNowIso(18),
      lastPaymentDate: daysFromNowIso(-12),
      totalWorkouts: 52,
      currentStreakDays: 9,
      readinessScore: 84,
      injuries: ['injury_neck', 'injury_wrist'],
      locale: 'sv',
      progress: makeProgress(86.4, -3.1, 12, 22, 40, 4),
    },
    {
      id: 'mem_02',
      email: 'sarah.meyer@example.de',
      displayName: 'Sarah Meyer',
      role: 'member',
      plan: 'pro',
      status: 'active',
      billingStatus: 'paid',
      monthlyValueEur: 9,
      joinedDate: daysFromNowIso(-98),
      lastActiveDate: daysFromNowIso(0),
      nextBillingDate: daysFromNowIso(24),
      lastPaymentDate: daysFromNowIso(-6),
      totalWorkouts: 41,
      currentStreakDays: 11,
      readinessScore: 88,
      injuries: [],
      locale: 'de',
      progress: makeProgress(68.2, -1.8, 14, 26, 52, 4),
    },
    {
      id: 'mem_03',
      email: 'lucas.bernard@example.fr',
      displayName: 'Lucas Bernard',
      role: 'member',
      plan: 'pro',
      status: 'past_due',
      billingStatus: 'overdue',
      monthlyValueEur: 9,
      joinedDate: daysFromNowIso(-84),
      lastActiveDate: daysFromNowIso(-4),
      nextBillingDate: daysFromNowIso(-5),
      lastPaymentDate: daysFromNowIso(-35),
      totalWorkouts: 29,
      currentStreakDays: 0,
      readinessScore: 76,
      injuries: ['injury_knee'],
      locale: 'fr',
      progress: makeProgress(79.5, -2.0, 16, 24, 48, 3),
    },
    {
      id: 'mem_04',
      email: 'maya.patel@example.com',
      displayName: 'Maya Patel',
      role: 'member',
      plan: 'pro',
      status: 'active',
      billingStatus: 'paid',
      monthlyValueEur: 9,
      joinedDate: daysFromNowIso(-120),
      lastActiveDate: daysFromNowIso(0),
      nextBillingDate: daysFromNowIso(12),
      lastPaymentDate: daysFromNowIso(-18),
      totalWorkouts: 61,
      currentStreakDays: 16,
      readinessScore: 90,
      injuries: ['injury_shoulder'],
      locale: 'en',
      progress: makeProgress(62.8, -0.9, 18, 30, 60, 5),
    },
    {
      id: 'mem_05',
      email: 'jonas.berg@example.se',
      displayName: 'Jonas Berg',
      role: 'member',
      plan: 'pro',
      status: 'suspended',
      billingStatus: 'failed',
      monthlyValueEur: 9,
      joinedDate: daysFromNowIso(-150),
      lastActiveDate: daysFromNowIso(-14),
      nextBillingDate: daysFromNowIso(-11),
      lastPaymentDate: daysFromNowIso(-41),
      suspendedAt: daysFromNowIso(-8),
      suspendedReason: 'Auto-suspended: payment overdue beyond grace period',
      totalWorkouts: 19,
      currentStreakDays: 0,
      readinessScore: 68,
      injuries: ['injury_lower_back'],
      locale: 'sv',
      progress: makeProgress(92.0, -1.5, 10, 18, 30, 2),
    },
    {
      id: 'mem_06',
      email: 'claire.dubois@example.fr',
      displayName: 'Claire Dubois',
      role: 'member',
      plan: 'basic',
      status: 'active',
      billingStatus: 'free',
      monthlyValueEur: 0,
      joinedDate: daysFromNowIso(-46),
      lastActiveDate: daysFromNowIso(-2),
      nextBillingDate: '',
      totalWorkouts: 17,
      currentStreakDays: 4,
      readinessScore: 73,
      injuries: [],
      locale: 'fr',
      progress: makeProgress(64.5, -0.6, 9, 20, 35, 3),
    },
    {
      id: 'mem_07',
      email: 'daniel.kowalski@example.de',
      displayName: 'Daniel Kowalski',
      role: 'member',
      plan: 'pro',
      status: 'active',
      billingStatus: 'paid',
      monthlyValueEur: 9,
      joinedDate: daysFromNowIso(-72),
      lastActiveDate: daysFromNowIso(-1),
      nextBillingDate: daysFromNowIso(21),
      lastPaymentDate: daysFromNowIso(-9),
      totalWorkouts: 33,
      currentStreakDays: 6,
      readinessScore: 81,
      injuries: ['injury_knee', 'injury_lower_back'],
      locale: 'de',
      progress: makeProgress(88.0, -3.4, 15, 21, 45, 4),
    },
    {
      id: 'mem_08',
      email: 'anna.holm@example.se',
      displayName: 'Anna Holm',
      role: 'member',
      plan: 'basic',
      status: 'active',
      billingStatus: 'free',
      monthlyValueEur: 0,
      joinedDate: daysFromNowIso(-30),
      lastActiveDate: daysFromNowIso(-1),
      nextBillingDate: '',
      totalWorkouts: 11,
      currentStreakDays: 3,
      readinessScore: 70,
      injuries: ['injury_wrist'],
      locale: 'sv',
      progress: makeProgress(70.2, -0.8, 7, 18, 32, 2),
    },
    {
      id: 'mem_09',
      email: 'tom.wright@example.com',
      displayName: 'Tom Wright',
      role: 'member',
      plan: 'pro',
      status: 'past_due',
      billingStatus: 'overdue',
      monthlyValueEur: 9,
      joinedDate: daysFromNowIso(-110),
      lastActiveDate: daysFromNowIso(-6),
      nextBillingDate: daysFromNowIso(-6),
      lastPaymentDate: daysFromNowIso(-36),
      totalWorkouts: 27,
      currentStreakDays: 0,
      readinessScore: 75,
      injuries: [],
      locale: 'en',
      progress: makeProgress(83.5, -2.2, 19, 28, 50, 3),
    },
    {
      id: 'mem_10',
      email: 'sofie.nielsen@example.com',
      displayName: 'Sofie Nielsen',
      role: 'member',
      plan: 'pro',
      status: 'active',
      billingStatus: 'paid',
      monthlyValueEur: 9,
      joinedDate: daysFromNowIso(-65),
      lastActiveDate: daysFromNowIso(0),
      nextBillingDate: daysFromNowIso(28),
      lastPaymentDate: daysFromNowIso(-2),
      totalWorkouts: 35,
      currentStreakDays: 8,
      readinessScore: 86,
      injuries: ['injury_neck'],
      locale: 'en',
      progress: makeProgress(61.0, -0.5, 13, 25, 55, 4),
    },
    {
      id: 'mem_11',
      email: 'martin.vogel@example.de',
      displayName: 'Martin Vogel',
      role: 'member',
      plan: 'basic',
      status: 'suspended',
      billingStatus: 'free',
      monthlyValueEur: 0,
      joinedDate: daysFromNowIso(-140),
      lastActiveDate: daysFromNowIso(-38),
      nextBillingDate: '',
      suspendedAt: daysFromNowIso(-16),
      suspendedReason: 'Manual suspension: community policy review',
      totalWorkouts: 8,
      currentStreakDays: 0,
      readinessScore: 62,
      injuries: [],
      locale: 'de',
      progress: makeProgress(95.0, -0.4, 8, 15, 25, 1),
    },
  ];
}

function createSeedPosts(): BlogPost[] {
  return [
    {
      id: 'post_1',
      title:
        'Why 15 Minutes of Daily Calisthenics Outperforms Random Gym Visits',
      slug: '15-minutes-daily-calisthenics',
      category: 'training',
      status: 'published',
      locale: 'all',
      author: 'calathltx.com Coach Team',
      date: daysFromNowIso(-4),
      readMinutes: 4,
      excerpt:
        'Consistency beats volume every time. Here is how the 90s / 12m / 90s structure builds measurable strength with zero equipment.',
      body: `Most busy adults quit training plans not because the exercises are too hard, but because the logistics take too long. Commuting, changing clothes, and waiting for machines turn a 45-minute workout into a 90-minute chore.

calathltx.com removes that friction. Every session lasts exactly 15 minutes: 90 seconds to wake up the shoulders, hips, and spine; 12 minutes of focused Circle 40/20 or EMOM work; and 90 seconds of decompression and breathing.

Track your reps, hold strict 3-second lowering tempos in Weeks 1–2, and advance to 45/15 intervals only when your form stays crisp. Five short sessions a week build more tendon resilience and real strength than one heroic workout every two weeks.`,
      imageUrl: '/src/assets/images/hero_calcomp_morning_1798368513063.jpg',
    },
    {
      id: 'post_2',
      title:
        'Wrist & Shoulder Friendly Push-Ups: Safe Swaps That Still Build Strength',
      slug: 'wrist-shoulder-friendly-pushups',
      category: 'injury',
      status: 'published',
      locale: 'all',
      author: 'calathltx.com Coach Team',
      date: daysFromNowIso(-10),
      readMinutes: 5,
      excerpt:
        'Pain during pressing movements does not mean stopping upper-body training. Use incline angles and tempo to stay consistent.',
      body: `Standard floor push-ups demand deep wrist extension and significant anterior shoulder load. If you work at a desk all day, jumping straight into high-volume push-ups can trigger discomfort quickly.

Elevating your hands on a sturdy bench, kitchen counter, or sofa back changes the angle immediately. You reduce joint compression while keeping full tension across the chest, triceps, and core.

Remember: training through sharp joint pain slows progress. calathltx.com automatically swaps contraindicated exercises whenever you flag wrist, shoulder, knee, lower back, or neck limitations in your profile.`,
      imageUrl: '/src/assets/images/story_desk_worker_1798368513903.jpg',
    },
    {
      id: 'post_3',
      title: 'How Parents Fit 5 Workouts a Week Between Naptime and Dinner',
      slug: 'parents-5-workouts-a-week',
      category: 'story',
      status: 'published',
      locale: 'all',
      author: 'calathltx.com Community',
      date: daysFromNowIso(-17),
      readMinutes: 3,
      excerpt:
        'A realistic look at building strength at home without sacrificing family evenings or needing a home gym.',
      body: `When time comes in 20-minute pockets, waiting for the perfect hour guarantees missed workouts. Parents in calathltx.com consistently report the best adherence by anchoring one 15-minute session to an existing daily cue — right after morning coffee or right before a shower.

With zero equipment to set up, the barrier drops to pressing Start on the timer. Even on hectic days, finishing a scaled 15-minute session preserves momentum and keeps the habit intact.`,
      imageUrl: '/src/assets/images/story_parent_home_1798368513738.jpg',
    },
    {
      id: 'post_4',
      title: 'Upper-Body Power & Core Stability for Distance Runners',
      slug: 'upper-body-core-for-runners',
      category: 'technique',
      status: 'published',
      locale: 'all',
      author: 'calathltx.com Coach Team',
      date: daysFromNowIso(-24),
      readMinutes: 4,
      excerpt:
        'Runners often neglect pulling, anti-rotation, and single-leg hip work. Two 15-minute EMOM sessions fix posture late in races.',
      body: `When fatigue sets in after kilometer 15, running economy breaks down through collapsed shoulders and an unstable pelvis. You do not need heavy barbells to prevent that.

Hollow body holds, single-leg glute bridges, and controlled tempo push-ups build postural endurance that transfers straight to your stride. Pair two EMOM days with your regular weekly mileage for stronger finishes without adding joint stress.`,
      imageUrl: '/src/assets/images/story_runner_strength_1798368514506.jpg',
    },
  ];
}

function createSeedQaChecks(): QaCheckItem[] {
  return [
    {
      id: 'qa_json_schema',
      group: 'ai_studio',
      label: 'Strict JSON schema for 15-min injury-adapted workouts',
      detail:
        'Validate structured workout output (warmup 90s, main 12m, cooldown 90s, swap reasons).',
      status: 'passed',
    },
    {
      id: 'qa_image_pipeline',
      group: 'ai_studio',
      label: 'Unified 2×2 flat-vector image pipeline',
      detail:
        'Consistent illustration style, neutral warm background, no text overlays baked into plates.',
      status: 'pending',
    },
    {
      id: 'qa_edge_knee',
      group: 'qa_edge',
      label: 'QA edge-case: Knee injury',
      detail:
        'Verify squats, lunges, and burpees swap cleanly to glute bridge / gentle hinge alternatives.',
      status: 'passed',
    },
    {
      id: 'qa_edge_shoulder',
      group: 'qa_edge',
      label: 'QA edge-case: Shoulder injury',
      detail:
        'Verify pike push-ups & chair dips swap to pain-free incline pressing and scapular work.',
      status: 'passed',
    },
    {
      id: 'qa_edge_wrist',
      group: 'qa_edge',
      label: 'QA edge-case: Wrist injury',
      detail:
        'Verify floor-loading movements convert to elevated/forearm options across all 7 days.',
      status: 'passed',
    },
    {
      id: 'qa_edge_back',
      group: 'qa_edge',
      label: 'QA edge-case: Lower back injury',
      detail:
        'Verify high-shear hinges and explosive jumps swap to bird-dog / dead-bug stability.',
      status: 'pending',
    },
    {
      id: 'yt_shorts_cadence',
      group: 'youtube',
      label: '3–5 Shorts/week (60s format)',
      detail:
        '1 exercise + 1 crisp form cue + clear CTA driving viewers to calathltx.com.',
      status: 'pending',
    },
    {
      id: 'yt_follow_along',
      group: 'youtube',
      label: '15-min real-time follow-along videos',
      detail:
        'Visible 40/20 clock overlay + on-screen injury-safe alternatives during every interval.',
      status: 'pending',
    },
    {
      id: 'yt_case_studies',
      group: 'youtube',
      label: '6–12 week realistic case studies',
      detail:
        'Short proof stories featuring desk workers, parents, and runners with verified numbers.',
      status: 'passed',
    },
  ];
}

function createSeedAuditLog(): AuditLogEntry[] {
  return [
    {
      id: 'aud_1',
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 4).toISOString(),
      actor: 'Billing Automator',
      type: 'auto_suspend',
      message:
        'Jonas Berg auto-suspended after invoice overdue > 3 days grace period.',
    },
    {
      id: 'aud_2',
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 26).toISOString(),
      actor: 'Creem Webhook',
      type: 'payment',
      message: 'Sofie Nielsen renewed Pro subscription (€9).',
    },
    {
      id: 'aud_3',
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(),
      actor: 'wigrund81@gmail.com',
      type: 'cms',
      message:
        'Published article "Why 15 Minutes of Daily Calisthenics Outperforms Random Gym Visits".',
    },
    {
      id: 'aud_4',
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 110).toISOString(),
      actor: 'wigrund81@gmail.com',
      type: 'manual_suspend',
      message: 'Martin Vogel suspended manually (community policy review).',
    },
  ];
}

export const INTERNAL_JSON_SCHEMA_SNIPPET = `{
  "schemaVersion": "1.0",
  "sessionDurationSec": 900,
  "mode": "circle_40_20 | emom",
  "injuries": ["injury_knee", "injury_shoulder", "injury_wrist", "injury_lower_back"],
  "blocks": {
    "warmup": { "range": "0:00-1:30", "exercises": [{ "id": "arm_circles", "sec": 45 }, { "id": "cat_cow", "sec": 45 }] },
    "main": {
      "range": "1:30-13:30",
      "workSec": 40,
      "restSec": 20,
      "rounds": 3,
      "exercises": [
        { "id": "pushup_incline", "replacedFrom": "pushup_standard", "reason": "injury_wrist" }
      ]
    },
    "cooldown": { "range": "13:30-15:00", "exercises": [{ "id": "child_pose_breathing", "sec": 90 }] }
  },
  "medicalDisclaimerRequired": true
}`;

export function buildSiteMetrics(members: MemberRecord[]): SiteMetricPoint[] {
  const activeProNow = members.filter(
    (m) => m.role === 'member' && m.plan === 'pro' && m.status === 'active'
  ).length;
  const totalNow = Math.max(members.length, 1);
  const mrrNow = members
    .filter(
      (m) => m.role === 'member' && m.plan === 'pro' && m.status === 'active'
    )
    .reduce((acc, m) => acc + (m.monthlyValueEur || 9), 0);
  const suspendedNow = members.filter((m) => m.status === 'suspended').length;
  const avgWorkoutsNow = Number(
    (
      members.reduce(
        (acc, m) => acc + (m.progress[m.progress.length - 1]?.workouts ?? 3),
        0
      ) / totalNow
    ).toFixed(1)
  );

  // Build 6-month historical trajectory anchored to live registry totals
  const now = new Date();
  const labels = Array.from({ length: 6 }, (_, idx) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - idx), 1);
    return d.toLocaleString('en-US', { month: 'short' });
  });

  const factors = [0.35, 0.48, 0.61, 0.76, 0.89, 1.0];
  return labels.map((month, i) => {
    const f = factors[i];
    const isLast = i === 5;
    const totalMembers = isLast
      ? totalNow
      : Math.max(2, Math.round(totalNow * f));
    const activePro = isLast
      ? activeProNow
      : Math.max(1, Math.round(activeProNow * f));
    const mrrEur = isLast ? mrrNow : Math.round(mrrNow * f * (0.94 + i * 0.01));
    const churned = isLast
      ? suspendedNow
      : Math.max(0, Math.round(suspendedNow * (0.5 + i * 0.08)));
    const avgWorkoutsPerMember = isLast
      ? avgWorkoutsNow
      : Number((2.6 + i * 0.25).toFixed(1));
    return {
      month,
      totalMembers,
      activePro,
      mrrEur,
      churned,
      avgWorkoutsPerMember,
    };
  });
}

export function loadMembers(): MemberRecord[] {
  const stored = readJson<MemberRecord[] | null>(CMS_KEYS.members, null);
  if (!stored || stored.length === 0) {
    const seed = createSeedMembers();
    writeJson(CMS_KEYS.members, seed);
    return seed;
  }
  return stored;
}

export function saveMembers(members: MemberRecord[]): void {
  writeJson(CMS_KEYS.members, members);
}

export function loadBlogPosts(): BlogPost[] {
  const stored = readJson<BlogPost[] | null>(CMS_KEYS.posts, null);
  if (!stored) {
    const seed = [...LIFESTYLE_POSTS, ...createSeedPosts()];
    writeJson('calcomp_lifestyle_migrated_v1', true);
    writeJson(CMS_KEYS.posts, seed);
    return seed;
  }
  if (!readJson<boolean>('calcomp_lifestyle_migrated_v1', false)) {
    const merged = [
      ...LIFESTYLE_POSTS.filter((p) => !stored.some((s) => s.id === p.id)),
      ...stored,
    ];
    writeJson(CMS_KEYS.posts, merged);
    writeJson('calcomp_lifestyle_migrated_v1', true);
    return merged;
  }
  return stored;
}

export function saveBlogPosts(posts: BlogPost[]): void {
  writeJson(CMS_KEYS.posts, posts);
}

export function loadBillingSettings(): BillingSettings {
  return readJson<BillingSettings>(CMS_KEYS.billing, {
    autoSuspendEnabled: true,
    graceDays: 3,
  });
}

export function saveBillingSettings(settings: BillingSettings): void {
  writeJson(CMS_KEYS.billing, settings);
}

export function loadQaChecks(): QaCheckItem[] {
  const stored = readJson<QaCheckItem[] | null>(CMS_KEYS.qa, null);
  if (!stored) {
    const seed = createSeedQaChecks();
    writeJson(CMS_KEYS.qa, seed);
    return seed;
  }
  return stored;
}

export function saveQaChecks(items: QaCheckItem[]): void {
  writeJson(CMS_KEYS.qa, items);
}

export function loadAuditLog(): AuditLogEntry[] {
  const stored = readJson<AuditLogEntry[] | null>(CMS_KEYS.audit, null);
  if (!stored) {
    const seed = createSeedAuditLog();
    writeJson(CMS_KEYS.audit, seed);
    return seed;
  }
  return stored;
}

export function saveAuditLog(entries: AuditLogEntry[]): void {
  writeJson(CMS_KEYS.audit, entries.slice(0, 120));
}

export interface AutoSuspendResult {
  updatedMembers: MemberRecord[];
  newlySuspended: MemberRecord[];
  newLogs: AuditLogEntry[];
}

export function runAutoSuspensionCheck(
  members: MemberRecord[],
  settings: BillingSettings
): AutoSuspendResult {
  if (!settings.autoSuspendEnabled) {
    return { updatedMembers: members, newlySuspended: [], newLogs: [] };
  }

  const now = new Date();
  now.setHours(12, 0, 0, 0);
  const newlySuspended: MemberRecord[] = [];
  const newLogs: AuditLogEntry[] = [];

  const updatedMembers = members.map((member) => {
    if (
      member.role === 'admin' ||
      member.plan !== 'pro' ||
      member.status === 'suspended'
    ) {
      return member;
    }

    const isUnpaid =
      member.billingStatus === 'overdue' || member.billingStatus === 'failed';
    if (!isUnpaid) return member;

    let isPastGrace = member.billingStatus === 'failed';
    if (member.nextBillingDate) {
      const due = new Date(`${member.nextBillingDate}T12:00:00`);
      const diffDays = Math.floor(
        (now.getTime() - due.getTime()) / (1000 * 60 * 60 * 24)
      );
      if (diffDays > settings.graceDays) {
        isPastGrace = true;
      }
    }

    if (!isPastGrace) return member;

    const reason = `Auto-suspended: payment overdue beyond ${settings.graceDays}-day grace period`;
    const suspendedMember: MemberRecord = {
      ...member,
      status: 'suspended',
      suspendedAt: new Date().toISOString().slice(0, 10),
      suspendedReason: reason,
    };
    newlySuspended.push(suspendedMember);
    newLogs.push({
      id: `aud_auto_${Date.now()}_${member.id}`,
      timestamp: new Date().toISOString(),
      actor: 'Billing Automator',
      type: 'auto_suspend',
      message: `${member.displayName} (${member.email}) auto-suspended — unpaid > ${settings.graceDays}d.`,
    });
    return suspendedMember;
  });

  return { updatedMembers, newlySuspended, newLogs };
}

export function exportMembersAsCsv(members: MemberRecord[]): void {
  const header = [
    'ID',
    'Name',
    'Email',
    'Role',
    'Plan',
    'Status',
    'Billing',
    'MRR (EUR)',
    'Joined',
    'Last Active',
    'Next Billing',
    'Total Workouts',
    'Readiness Score',
    'Suspended Reason',
  ];
  const esc = (v: unknown) => {
    const s = String(v ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replaceAll('"', '""')}"`;
    }
    return s;
  };
  const rows = members.map((m) => [
    m.id,
    m.displayName,
    m.email,
    m.role,
    m.plan,
    m.status,
    m.billingStatus,
    m.monthlyValueEur,
    m.joinedDate,
    m.lastActiveDate,
    m.nextBillingDate,
    m.totalWorkouts,
    m.readinessScore,
    m.suspendedReason ?? '',
  ]);
  const csv = [header, ...rows].map((r) => r.map(esc).join(',')).join('\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `calathltx-members-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
