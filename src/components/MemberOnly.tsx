import type { ReactNode } from 'react';
import { useI18n } from '../i18n';

/** Visibility boundary, not an authorization bypass for Firebase services. */
export function MemberOnly({
  signedIn,
  children,
  onSignIn,
}: {
  signedIn: boolean;
  children: ReactNode;
  onSignIn?: () => void;
}) {
  const { locale } = useI18n();
  if (signedIn) return <>{children}</>;
  if (!onSignIn) return null;
  const copy = {
    en: [
      'Sign in to use your workout tools',
      'Your timer, daily focus, progress, reminders and community features are available after signing in.',
      'Sign in',
    ],
    sv: [
      'Logga in för dina träningsverktyg',
      'Timer, dagligt fokus, framsteg, påminnelser och community visas när du är inloggad.',
      'Logga in',
    ],
    fr: [
      'Connectez-vous pour vos outils',
      'Le minuteur, le programme du jour, le suivi, les rappels et la communauté nécessitent une connexion.',
      'Connexion',
    ],
    de: [
      'Melde dich für deine Trainingswerkzeuge an',
      'Timer, Tagesplan, Fortschritt, Erinnerungen und Community sind nach der Anmeldung verfügbar.',
      'Anmelden',
    ],
  }[locale];
  return (
    <section className="experience-card m-4 space-y-3">
      <h2 className="text-xl font-bold">{copy[0]}</h2>
      <p>{copy[1]}</p>
      <button type="button" className="experience-button" onClick={onSignIn}>
        {copy[2]}
      </button>
    </section>
  );
}
