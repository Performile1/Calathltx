import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { watchExerciseMedia } from '../services/exerciseMedia';
import type { SavedExerciseMedia } from '../utils/exerciseMedia';

const Context = createContext({
  records: {} as Record<string, SavedExerciseMedia>,
  loading: true,
  error: '',
});
export function ExerciseMediaProvider({ children }: { children: ReactNode }) {
  const [records, setRecords] = useState<Record<string, SavedExerciseMedia>>(
    {}
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(
    () =>
      watchExerciseMedia(
        (next) => {
          setRecords(next);
          setLoading(false);
          setError('');
        },
        () => {
          setRecords({});
          setLoading(false);
          setError(
            'Shared exercise media could not be loaded. Check Firestore rules and connectivity. Built-in illustrations are shown instead.'
          );
        }
      ),
    []
  );
  return (
    <Context.Provider value={{ records, loading, error }}>
      {children}
    </Context.Provider>
  );
}
export const useExerciseMedia = () => useContext(Context);
