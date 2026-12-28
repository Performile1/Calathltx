import { isOwnerToken } from '../functions/ownerPolicy.js';
import { explicitPrices, validPrices } from './utils/pricing';
import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  User as FirebaseUser,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  firebaseConnection,
  requireFirebaseConnection,
} from './config/firebaseConnection';
import {
  DEFAULT_PRICING_CONFIG,
  PricingConfig,
} from './services/socialRewardsStore';
import { Locale, ThemeMode } from './types/calcomp';

// Production entry imports this module only after the configuration gate passes.
// A non-credential placeholder permits offline component/unit imports; it is not
// a fallback to the old project and must never be used for real authentication.
const app = initializeApp({
  ...firebaseConnection.options,
  apiKey: firebaseConnection.options.apiKey || 'firebase-not-configured',
});
export const db = getFirestore(app);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export const BOOTSTRAPPED_ADMIN_EMAIL = 'wigrund81@gmail.com';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
    return false;
  }
}

export function isAdminEmail(
  email?: string | null,
  verified?: boolean
): boolean {
  return Boolean(
    verified &&
    email &&
    email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
  );
}

export async function signInWithGoogle(): Promise<FirebaseUser> {
  requireFirebaseConnection();
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

export { onAuthStateChanged };
export type { FirebaseUser };

export interface SyncedUserAccount {
  ownerId: string;
  displayName: string;
  email: string;
  plan: 'basic' | 'pro';
  theme: ThemeMode;
  locale: Locale;
}

export async function syncUserAccountDoc(
  fbUser: FirebaseUser,
  theme: ThemeMode,
  locale: Locale
): Promise<SyncedUserAccount> {
  const ref = doc(db, 'users', fbUser.uid);
  try {
    return await runTransaction(db, async (transaction) => {
      const snap = await transaction.get(ref);
      if (snap.exists()) {
        const data = snap.data() as Partial<SyncedUserAccount>;
        return {
          ownerId: fbUser.uid,
          displayName:
            data.displayName || fbUser.displayName || fbUser.email || 'Member',
          email: data.email || fbUser.email || '',
          plan: data.plan === 'pro' ? 'pro' : 'basic',
          theme: data.theme === 'night' ? 'night' : 'day',
          locale:
            data.locale === 'sv' ||
            data.locale === 'fr' ||
            data.locale === 'de' ||
            data.locale === 'en'
              ? data.locale
              : locale,
        };
      }

      const displayName = (
        fbUser.displayName ||
        fbUser.email?.split('@')[0] ||
        'Member'
      ).slice(0, 120);
      const email = (fbUser.email || 'member@example.com').slice(0, 200);
      transaction.set(ref, {
        ownerId: fbUser.uid,
        displayName,
        email,
        plan: 'basic',
        theme,
        locale,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return {
        ownerId: fbUser.uid,
        displayName,
        email,
        plan: 'basic',
        theme,
        locale,
      };
    });
  } catch (error) {
    // Let the UI classify the Firebase code; do not stringify tokens, profile
    // fields or the complete auth record into an account-bootstrap error.
    throw error;
  }
}

export async function updateUserPreferencesInFirestore(
  uid: string,
  patch: { theme?: ThemeMode; locale?: Locale; displayName?: string }
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (patch.theme) payload.theme = patch.theme;
    if (patch.locale) payload.locale = patch.locale;
    if (patch.displayName)
      payload.displayName = patch.displayName.slice(0, 120);
    await updateDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchPricingFromFirestore(): Promise<PricingConfig | null> {
  const path = 'settings/pricing';
  try {
    const snap = await getDoc(doc(db, 'settings', 'pricing'));
    if (!snap.exists()) return null;
    const d = snap.data() as Partial<PricingConfig>;
    const num = (v: unknown, fb: number) =>
      typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 999
        ? Math.round(v)
        : fb;
    return explicitPrices({
      ...Object.fromEntries(
        [
          'basicMonthlyWithoutCard',
          'basicYearlyWithoutCard',
          'proMonthlyWithoutCard',
          'proYearlyWithoutCard',
        ]
          .filter((key) => typeof d[key as keyof PricingConfig] === 'number')
          .map((key) => [key, num(d[key as keyof PricingConfig], 0)])
      ),
      basicYearlyMonthly: num(
        d.basicYearlyMonthly,
        DEFAULT_PRICING_CONFIG.basicYearlyMonthly
      ),
      basicMonthlyWithCard: num(
        d.basicMonthlyWithCard,
        DEFAULT_PRICING_CONFIG.basicMonthlyWithCard
      ),
      proYearlyMonthly: num(
        d.proYearlyMonthly,
        DEFAULT_PRICING_CONFIG.proYearlyMonthly
      ),
      proMonthlyWithCard: num(
        d.proMonthlyWithCard,
        DEFAULT_PRICING_CONFIG.proMonthlyWithCard
      ),
      noCardSurchargeMonthly: num(
        d.noCardSurchargeMonthly,
        DEFAULT_PRICING_CONFIG.noCardSurchargeMonthly
      ),
      referralDiscountBasicUsd: num(
        d.referralDiscountBasicUsd,
        DEFAULT_PRICING_CONFIG.referralDiscountBasicUsd
      ),
      referralDiscountProUsd: num(
        d.referralDiscountProUsd,
        DEFAULT_PRICING_CONFIG.referralDiscountProUsd
      ),
    });
  } catch (error) {
    console.warn(
      'Could not load Firestore pricing, using local fallback:',
      error
    );
    return null;
  }
}

export async function savePricingToFirestore(
  pricing: PricingConfig
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error(
      'Sign in with a verified Firebase administrator to save shared pricing.'
    );
  }
  validPrices(pricing);
  const path = 'settings/pricing';
  try {
    await setDoc(doc(db, 'settings', 'pricing'), {
      ...explicitPrices(pricing),
      basicYearlyMonthly: Math.min(
        999,
        Math.max(0, Math.round(pricing.basicYearlyMonthly))
      ),
      basicMonthlyWithCard: Math.min(
        999,
        Math.max(0, Math.round(pricing.basicMonthlyWithCard))
      ),
      proYearlyMonthly: Math.min(
        999,
        Math.max(0, Math.round(pricing.proYearlyMonthly))
      ),
      proMonthlyWithCard: Math.min(
        999,
        Math.max(0, Math.round(pricing.proMonthlyWithCard))
      ),
      noCardSurchargeMonthly: Math.min(
        999,
        Math.max(0, Math.round(pricing.noCardSurchargeMonthly))
      ),
      referralDiscountBasicUsd: Math.min(
        999,
        Math.max(0, Math.round(pricing.referralDiscountBasicUsd))
      ),
      referralDiscountProUsd: Math.min(
        999,
        Math.max(0, Math.round(pricing.referralDiscountProUsd))
      ),
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/** UI hint only; Firebase rules and callable policy enforce the same owner boundary. */
export async function hasVerifiedAdminAccess(
  user: FirebaseUser
): Promise<boolean> {
  if (!user.emailVerified || !isAdminEmail(user.email, user.emailVerified))
    return false;
  const token = await user.getIdTokenResult();
  return isOwnerToken(token.claims);
}
