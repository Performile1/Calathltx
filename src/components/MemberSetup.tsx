import {CheckCircle2} from 'lucide-react';
import type { ReactNode } from 'react';
import { useI18n } from '../i18n';
export function MemberSetup({
  children,
  onSignOut,
}: {
  children: ReactNode;
  onSignOut?: () => void;
}) {
  const { locale } = useI18n();
  const copy = {
    sv: [
      'Välkommen! Bygg din personliga plan',
      'Börja med dina förutsättningar, mål och eventuella begränsningar. Slutför de åtta stegen för att öppna din träningsdashboard.',
      '1. Skapa och verifiera konto',
      '2. Bygg din plan',
      '3. Träna och följ dina framsteg',
      'Ändringar sparas till ditt konto. Kontrollera sparbekräftelsen innan du lämnar sidan. Du kan redigera din profil senare utan att radera träningshistorik.',
      'Logga ut',
    ],
    en: [
      'Welcome! Build your personal plan',
      'Start with your profile, goals and any limitations. Complete the eight steps to open your workout dashboard.',
      '1. Create and verify account',
      '2. Build your plan',
      '3. Train and track progress',
      'Changes are saved to your account. Check the save confirmation before leaving. You can edit your profile later without deleting workout history.',
      'Sign out',
    ],
    fr: [
      'Bienvenue ! Créez votre programme',
      'Renseignez votre profil, vos objectifs et vos limites. Terminez les huit étapes pour accéder à votre tableau de bord.',
      '1. Compte vérifié',
      '2. Créez votre programme',
      '3. Suivez vos progrès',
      'Vérifiez la confirmation de sauvegarde avant de quitter. Votre profil reste modifiable sans supprimer votre historique.',
      'Déconnexion',
    ],
    de: [
      'Willkommen! Erstelle deinen Plan',
      'Beginne mit Profil, Zielen und Einschränkungen. Schließe die acht Schritte ab, um dein Dashboard zu öffnen.',
      '1. Konto bestätigen',
      '2. Plan erstellen',
      '3. Fortschritte verfolgen',
      'Prüfe die Speicherbestätigung vor dem Verlassen. Dein Profil bleibt bearbeitbar, ohne den Trainingsverlauf zu löschen.',
      'Abmelden',
    ],
  }[locale];
  return (
    <div className="member-workspace member-content member-setup">
      <header className="member-page-heading mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <div className="flex flex-wrap justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold">{copy[0]}</h1>
            <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)]">
              {copy[1]}
            </p>
          </div>
          {onSignOut && (
            <button
              type="button"
              className="experience-button secondary self-start"
              onClick={onSignOut}
            >
              {copy[6]}
            </button>
          )}
        </div>
        <ol
          aria-label={locale === 'sv' ? 'Kom igång' : 'Getting started'}
          className="mt-5 grid gap-2 text-sm sm:grid-cols-3"
        >
          <li className="rounded-lg bg-[var(--accent-success-soft)] p-3">
            {copy[2]} <CheckCircle2 className="inline h-4 w-4 ml-1" aria-hidden="true"/>
          </li>
          <li
            aria-current="step"
            className="rounded-lg border border-[var(--accent-primary)] bg-[var(--accent-soft)] p-3 font-semibold"
          >
            {copy[3]}
          </li>
          <li className="rounded-lg bg-[var(--bg-subtle)] p-3 text-[var(--text-secondary)]">
            {copy[4]}
          </li>
        </ol>
        <p className="mt-3 text-xs text-[var(--text-secondary)]">{copy[5]}</p>
      </header>
      {children}
      <footer className="p-5 text-center text-sm">
        <a href="/?page=privacy" className="underline">
          {locale === 'sv' ? 'Integritet' : 'Privacy'}
        </a>
      </footer>
    </div>
  );
}
