import {
  privateAccountError,
  type PrivateAccountStage,
} from '../utils/privateAccountError';
import { withDeadline } from '../utils/asyncRecovery';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  auth,
  onAuthStateChanged,
  syncUserAccountDoc,
  signOutFirebase,
} from '../firebase';
import {
  openPrivateSession,
  closePrivateSession,
  privateValues,
  readPrivate,
  writePrivate,
  setPrivateUnsavedCheck,
} from '../services/privateSession';
import {
  readMember,
  hydratePhotos,
  persistMember,
  stateValues,
  sessionState,
} from '../services/memberPrivate';
import { loadLocale, loadTheme } from '../services/localStore';
/** Auth changes unmount the entire member view before new private data is loaded. */
export function PrivateMemberSession({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<{
      uid: string;
      generation: number;
    } | null>(null),
    [loading, setLoading] = useState(false),
    [error, setError] = useState(''),
    [status, setStatus] = useState('');
  const retry = useRef<() => void>(() => {});
  const [loadAttempt, setLoadAttempt] = useState(0);
  useEffect(() => {
    let generation = 0,
      stopSaving = () => {};
    const unsubscribe = onAuthStateChanged(auth, async (fb) => {
      const turn = ++generation;
      stopSaving();
      closePrivateSession();
      setSession(null);
      setError('');
      setStatus('');
      setLoading(!!fb);
      if (!fb) return;
      if (!fb.emailVerified) {
        setLoading(false);
        setError(
          'Verifiera din e-post via mejlet och logga in igen. / Verify your email using the email link, then sign in again.'
        );
        return;
      }
      let stage: PrivateAccountStage = 'account';
      try {
        const account = await withDeadline(
          syncUserAccountDoc(fb, loadTheme(), loadLocale()),
          15000,
          'Account setup timed out'
        );
        stage = 'backend';
        const saved = await withDeadline(
          readMember(),
          15000,
          'Private data loading timed out'
        );
        stage = 'photos';
        const state = await withDeadline(
          hydratePhotos(saved.state),
          30000,
          'Private photo loading timed out'
        );
        if (turn !== generation || auth.currentUser?.uid !== fb.uid) return;
        let revision = saved.revision,
          timer: ReturnType<typeof setTimeout> | undefined,
          inFlight = false,
          pending = false,
          stopped = false;
        let accepted = JSON.stringify(sessionState(stateValues(state)));
        async function flush() {
          if (stopped || inFlight || auth.currentUser?.uid !== fb!.uid) return;
          const snapshot = sessionState(privateValues()),
            json = JSON.stringify(snapshot);
          if (json === accepted) return;
          pending = false;
          inFlight = true;
          setStatus('Sparar privat data… / Saving private data…');
          setError('');
          try {
            const result = await persistMember(fb!.uid, snapshot, revision);
            if (stopped || turn !== generation) return;
            revision = result.revision;
            accepted = json;
            // Retain uploaded paths without overwriting edits made while the save was running.
            const current = readPrivate<typeof snapshot.photos>(
              'calcomp_photos_v1',
              []
            );
            writePrivate(
              'calcomp_photos_v1',
              current.map((p) => ({
                ...p,
                storagePath:
                  result.photos.find((v) => v.id === p.id)?.storagePath ||
                  p.storagePath,
              }))
            );
            accepted = JSON.stringify({
              ...snapshot,
              photos: snapshot.photos.map((p) => ({
                ...p,
                storagePath:
                  result.photos.find((v) => v.id === p.id)?.storagePath ||
                  p.storagePath,
              })),
            });
            window.dispatchEvent(new Event('member-data-saved'));
            setStatus(
              'Privat data sparad på servern. / Private data saved on server.'
            );
          } catch (e) {
            if (!stopped) {
              setError(e instanceof Error ? e.message : 'Private save failed');
              setStatus(
                'Osparade ändringar finns i denna session. / Unsaved changes remain in this session.'
              );
              pending = false;
            }
          } finally {
            inFlight = false;
            if (pending && !stopped) timer = setTimeout(flush, 500);
          }
        }
        const onChange = () => {
          pending = true;
          if (timer) clearTimeout(timer);
          timer = setTimeout(() => void flush(), 500);
        };
        openPrivateSession(
          fb.uid,
          {
            ...stateValues(state),
            calcomp_user_v2: {
              uid: fb.uid,
              email: account.email,
              displayName: account.displayName,
              authSource: 'firebase',
              role: 'member',
              status: 'active',
              plan: account.plan,
              theme: account.theme,
              locale: account.locale,
            },
          },
          onChange
        );
        const beforeUnload = (e: BeforeUnloadEvent) => {
          if (
            inFlight ||
            JSON.stringify(sessionState(privateValues())) !== accepted
          ) {
            e.preventDefault();
            e.returnValue = '';
          }
        };
        setPrivateUnsavedCheck(
          () =>
            inFlight ||
            JSON.stringify(sessionState(privateValues())) !== accepted
        );
        window.addEventListener('beforeunload', beforeUnload);
        retry.current = () => void flush();
        stopSaving = () => {
          stopped = true;
          if (timer) clearTimeout(timer);
          window.removeEventListener('beforeunload', beforeUnload);
        };
        setSession({ uid: fb.uid, generation: turn });
        setLoading(false);
      } catch (error) {
        if (turn === generation) {
          setLoading(false);
          setError(privateAccountError(error, stage).message);
        }
      }
    });
    return () => {
      generation++;
      unsubscribe();
      stopSaving();
      closePrivateSession();
    };
  }, [loadAttempt]);
  if (loading)
    return (
      <main className="p-8" role="status">
        Läser ditt privata konto… / Loading your private account…
      </main>
    );
  if (auth.currentUser && !session)
    return (
      <main className="p-8 space-y-4">
        <p role="alert">{error}</p>
        <button
          className="experience-button"
          onClick={() => setLoadAttempt((value) => value + 1)}
        >
          Försök igen / Retry
        </button>
        <a
          className="underline block"
          href="https://github.com/Performile1/Calathltx/blob/main/docs/private-members.md"
          target="_blank"
          rel="noopener noreferrer"
        >
          Ägarens aktiveringsguide / Owner activation guide
        </a>
        <button
          className="experience-button secondary"
          onClick={() => void signOutFirebase()}
        >
          Logga ut / Sign out
        </button>
      </main>
    );
  return (
    <div key={session ? `${session.uid}:${session.generation}` : 'guest'}>
      {session && (
        <section className="experience-card m-4 text-sm">
          <p role="status">
            {status || 'Privat medlemskonto · Private member account'}
          </p>
          {error && (
            <>
              <p role="alert">{error}</p>
              <button
                className="experience-button"
                onClick={() => retry.current()}
              >
                Försök spara igen / Retry save
              </button>
              <button
                type="button"
                className="experience-button secondary"
                onClick={() => {
                  const url = URL.createObjectURL(
                    new Blob(
                      [JSON.stringify(sessionState(privateValues()), null, 2)],
                      { type: 'application/json' }
                    )
                  );
                  const link = document.createElement('a');
                  link.href = url;
                  link.download = 'calathltx-unsaved-private-data.json';
                  link.click();
                  URL.revokeObjectURL(url);
                }}
              >
                Exportera osparade ändringar / Export unsaved changes
              </button>
            </>
          )}
          <a className="underline ml-3" href="/?page=privacy">
            Integritet / Privacy
          </a>
        </section>
      )}
      {children}
    </div>
  );
}
