import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { auth, onAuthStateChanged } from '../firebase';
import { watchExerciseMedia } from '../services/exerciseMedia';
import type { SavedExerciseMedia } from '../utils/exerciseMedia';

const Context = createContext({
  records: {} as Record<string, SavedExerciseMedia>,
  loading: true,
  error: '',
  retry: () => {},
});
export function ExerciseMediaProvider({ children }: { children: ReactNode }) {
  const [records, setRecords] = useState<Record<string, SavedExerciseMedia>>(
    {}
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [identity, setIdentity] = useState('');
  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  useEffect(
    () =>
      onAuthStateChanged(auth, (user) =>
        setIdentity(`${user?.uid ?? ''}:${user?.emailVerified ?? false}`)
      ),
    []
  );
  useEffect(() => {
    setLoading(true);
    setError('');
    return watchExerciseMedia(
      (next) => {
        setRecords(next);
        setLoading(false);
        setError('');
      },
      (e) => {
        setRecords({});
        setLoading(false);
        const code = (e as Error & { code?: string }).code;
        setError(
          code === 'permission-denied'
            ? 'permission-denied'
            : code === 'unavailable'
              ? 'unavailable'
              : 'shared-media-unavailable'
        );
      }
    );
  }, [attempt, identity]);
  return (
    <Context.Provider value={{ records, loading, error, retry }}>
      {children}
    </Context.Provider>
  );
}
export const useExerciseMedia = () => useContext(Context);
