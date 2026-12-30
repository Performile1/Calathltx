import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useState,
} from 'react';
import { auth, onAuthStateChanged } from '../firebase';
import {
  communityAction,
  watchAccount,
  watchChallenges,
  watchCommunity,
  watchRedemptions,
} from '../services/community';
import {
  Challenge,
  CommunityAccount,
  CommunitySettings,
  DEFAULT_COMMUNITY,
  Redemption,
} from '../types/community';

interface State {
  readOnly: boolean;
  settings: CommunitySettings;
  ready: boolean;
  uid: string | null;
  account: CommunityAccount | null;
  redemptions: Redemption[];
  challenges: Challenge[];
  error: string;
  busy: boolean;
  run: <T = { ok: boolean }>(
    action: string,
    payload?: unknown
  ) => Promise<T | undefined>;
}
const Context = createContext<State | null>(null);
export function CommunityProvider({
  children,
  readOnly = false,
}: {
  children: ReactNode;
  readOnly?: boolean;
}) {
  const [settings, setSettings] = useState(DEFAULT_COMMUNITY);
  const [ready, setReady] = useState(false);
  const [uid, setUid] = useState<string | null>(null);
  const [account, setAccount] = useState<CommunityAccount | null>(null);
  const [redemptions, setRedemptions] = useState<Redemption[]>([]);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (readOnly) return;
    return watchCommunity(
      (s) => {
        setSettings(s || DEFAULT_COMMUNITY);
        setReady(Boolean(s));
      },
      () => {
        setReady(false);
        setError(
          'Shared services are unavailable. Rewards and billing changes are disabled; local workouts still work.'
        );
      }
    );
  }, [readOnly]);
  useEffect(() => {
    if (readOnly) return;
    return onAuthStateChanged(auth, (u) =>
      setUid(u?.emailVerified ? u.uid : null)
    );
  }, [readOnly]);
  useEffect(() => {
    setAccount(null);
    setRedemptions([]);
    setChallenges([]);
    if (!uid) return;
    const onError = () =>
      setError(
        'Could not load your shared account. No local points can be spent.'
      );
    const stops = [
      watchAccount(uid, setAccount, onError),
      watchRedemptions(uid, setRedemptions, onError),
      watchChallenges(uid, setChallenges, onError),
    ];
    return () => stops.forEach((stop) => stop());
  }, [uid]);
  async function run<T = { ok: boolean }>(
    action: string,
    payload: unknown = {}
  ): Promise<T | undefined> {
    if (readOnly) {
      setError('Demo mode: shared services are disabled.');
      return undefined;
    }
    setBusy(true);
    setError('');
    try {
      return await communityAction<T>(action, payload);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : 'Unable to save. Please try again.'
      );
      return undefined;
    } finally {
      setBusy(false);
    }
  }
  return (
    <Context.Provider
      value={{
        readOnly,
        settings,
        ready,
        uid,
        account,
        redemptions,
        challenges,
        error,
        busy,
        run,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useCommunity() {
  const c = useContext(Context);
  if (!c) throw new Error('CommunityProvider required');
  return c;
}
