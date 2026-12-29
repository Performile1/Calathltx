import {privateSessionUid,readPrivate,writePrivate} from './privateSession';
import { explicitPrices } from '../utils/pricing';
export interface ReferralEntry {
  id: string;
  email: string;
  status: 'invited' | 'accepted';
  date: string;
}

export interface GiftSubscriptionEntry {
  id: string;
  code: string;
  recipientEmail: string;
  createdAt: string;
  status: 'active' | 'claimed';
}

export interface RewardsState {
  trialStartedAt?: string;
  cardAddedUpfront: boolean;
  paidMonths: number;
  referralCode: string;
  referrals: ReferralEntry[];
  giftSubscriptions: GiftSubscriptionEntry[];
}

export interface FriendCompetitor {
  id: string;
  name: string;
  email: string;
  weeklyWorkouts: number;
  streakDays: number;
  totalMinutes: number;
  lastNudgedAt?: string;
}

export interface PricingConfig {
  basicMonthlyWithoutCard?: number;
  basicYearlyWithoutCard?: number;
  proMonthlyWithoutCard?: number;
  proYearlyWithoutCard?: number;
  basicYearlyMonthly: number;
  basicMonthlyWithCard: number;
  proYearlyMonthly: number;
  proMonthlyWithCard: number;
  noCardSurchargeMonthly: number;
  referralDiscountBasicUsd: number;
  referralDiscountProUsd: number;
}

const KEYS = {
  rewards: 'calcomp_rewards_v1',
  friends: 'calcomp_friends_v1',
  pricing: 'calcomp_pricing_v1',
} as const;

export const DEFAULT_PRICING_CONFIG: PricingConfig = {
  basicYearlyMonthly: 29,
  basicMonthlyWithCard: 39,
  proYearlyMonthly: 49,
  proMonthlyWithCard: 59,
  noCardSurchargeMonthly: 5,
  referralDiscountBasicUsd: 5,
  referralDiscountProUsd: 10,
};

export const PRICING_TIERS = {
  usd: {
    basic: {
      yearlyMonthly: 29,
      monthlyWithCard: 39,
    },
    pro: {
      yearlyMonthly: 49,
      monthlyWithCard: 59,
    },
    noCardSurchargeMonthly: 5,
  },
} as const;

export const REFERRAL_DISCOUNT_PER_INVITE_PCT = 20;
export const MAX_REFERRAL_DISCOUNT_PCT = 100;
export const PAID_MONTHS_PER_GIFT = 6;

function readJson<T>(key: string, fallback: T): T {
  if(privateSessionUid() && key!==KEYS.pricing)return readPrivate(key,fallback);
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
  if(privateSessionUid() && key!==KEYS.pricing){writePrivate(key,value);return;}
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors
  }
}

function createDefaultRewards(): RewardsState {
  return {
    cardAddedUpfront: false,
    paidMonths: 6,
    referralCode: `CC-${Math.floor(1000 + Math.random() * 9000)}`,
    referrals: [
      {
        id: 'ref_seed_1',
        email: 'erik.lindqvist@example.se',
        status: 'accepted',
        date: new Date(Date.now() - 1000 * 60 * 60 * 24 * 12).toISOString().slice(0, 10),
      },
    ],
    giftSubscriptions: [],
  };
}

function createDefaultFriends(): FriendCompetitor[] {
  return [
    {
      id: 'fr_1',
      name: 'Maya Patel',
      email: 'maya.patel@example.com',
      weeklyWorkouts: 5,
      streakDays: 16,
      totalMinutes: 75,
    },
    {
      id: 'fr_2',
      name: 'Sarah Meyer',
      email: 'sarah.meyer@example.de',
      weeklyWorkouts: 4,
      streakDays: 11,
      totalMinutes: 60,
    },
    {
      id: 'fr_3',
      name: 'Erik Lindqvist',
      email: 'erik.lindqvist@example.se',
      weeklyWorkouts: 3,
      streakDays: 9,
      totalMinutes: 45,
    },
    {
      id: 'fr_4',
      name: 'Lucas Bernard',
      email: 'lucas.bernard@example.fr',
      weeklyWorkouts: 2,
      streakDays: 4,
      totalMinutes: 30,
    },
  ];
}

export function loadRewards(): RewardsState {
  if(privateSessionUid())return readPrivate(KEYS.rewards,{cardAddedUpfront:false,paidMonths:0,referralCode:'',referrals:[],giftSubscriptions:[]});
  const saved = readJson<RewardsState | null>(KEYS.rewards, null);
  if (!saved) {
    const seed = createDefaultRewards();
    writeJson(KEYS.rewards, seed);
    return seed;
  }
  return saved;
}

export function saveRewards(state: RewardsState): void {
  writeJson(KEYS.rewards, state);
}

export function loadFriends(): FriendCompetitor[] {
  if(privateSessionUid())return readPrivate(KEYS.friends,[]);
  const saved = readJson<FriendCompetitor[] | null>(KEYS.friends, null);
  if (!saved) {
    const seed = createDefaultFriends();
    writeJson(KEYS.friends, seed);
    return seed;
  }
  return saved;
}

export function saveFriends(list: FriendCompetitor[]): void {
  writeJson(KEYS.friends, list);
}

export function computeReferralDiscountPct(referrals: ReferralEntry[]): number {
  const acceptedCount = referrals.filter((r) => r.status === 'accepted').length;
  return Math.min(
    MAX_REFERRAL_DISCOUNT_PCT,
    acceptedCount * REFERRAL_DISCOUNT_PER_INVITE_PCT
  );
}

export function computeGiftCredits(rewards: RewardsState): {
  earned: number;
  used: number;
  available: number;
} {
  const earned = Math.floor(rewards.paidMonths / PAID_MONTHS_PER_GIFT);
  const used = rewards.giftSubscriptions.length;
  return {
    earned,
    used,
    available: Math.max(0, earned - used),
  };
}

export function computeReferralDiscountUsd(
  referrals: ReferralEntry[],
  perInviteUsd: number
): number {
  const acceptedCount = referrals.filter((r) => r.status === 'accepted').length;
  return acceptedCount * Math.max(0, perInviteUsd);
}

export function loadPricingConfig(): PricingConfig {
  const saved = readJson<Partial<PricingConfig> | null>(KEYS.pricing, null);
  if (!saved) {
    return { ...DEFAULT_PRICING_CONFIG };
  }
  const safeNum = (val: unknown, fallback: number): number =>
    typeof val === 'number' && Number.isFinite(val) && val >= 0
      ? Math.round(val)
      : fallback;
  return explicitPrices({
    ...Object.fromEntries(['basicMonthlyWithoutCard','basicYearlyWithoutCard','proMonthlyWithoutCard','proYearlyWithoutCard'].filter((key) => typeof saved[key as keyof PricingConfig] === 'number').map((key) => [key, safeNum(saved[key as keyof PricingConfig], 0)])),
    basicYearlyMonthly: safeNum(
      saved.basicYearlyMonthly,
      DEFAULT_PRICING_CONFIG.basicYearlyMonthly
    ),
    basicMonthlyWithCard: safeNum(
      saved.basicMonthlyWithCard,
      DEFAULT_PRICING_CONFIG.basicMonthlyWithCard
    ),
    proYearlyMonthly: safeNum(
      saved.proYearlyMonthly,
      DEFAULT_PRICING_CONFIG.proYearlyMonthly
    ),
    proMonthlyWithCard: safeNum(
      saved.proMonthlyWithCard,
      DEFAULT_PRICING_CONFIG.proMonthlyWithCard
    ),
    noCardSurchargeMonthly: safeNum(
      saved.noCardSurchargeMonthly,
      DEFAULT_PRICING_CONFIG.noCardSurchargeMonthly
    ),
    referralDiscountBasicUsd: safeNum(
      saved.referralDiscountBasicUsd,
      DEFAULT_PRICING_CONFIG.referralDiscountBasicUsd
    ),
    referralDiscountProUsd: safeNum(
      saved.referralDiscountProUsd,
      DEFAULT_PRICING_CONFIG.referralDiscountProUsd
    ),
  });
}

export function savePricingConfig(config: PricingConfig): void {
  writeJson(KEYS.pricing, config);
}

export function generateGiftCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let part = '';
  for (let i = 0; i < 6; i += 1) {
    part += chars[Math.floor(Math.random() * chars.length)];
  }
  return `GIFT-CC-${part}`;
}
