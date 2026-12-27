import { Locale } from '../types/calcomp';

export interface AppShellCopy {
  openAppBtn: string;
  fullSiteBtn: string;
  appModeLabel: string;
  offlineNotice: string;
  installBtn: string;
  installIosBtn: string;
  installGuideTitle: string;
  installIosStep1: string;
  installIosStep2: string;
  installIosStep3: string;
  installAndroidTitle: string;
  installAndroidStep1: string;
  installAndroidStep2: string;
  installDesktopHint: string;
  close: string;
  tabs: {
    train: string;
    exercises: string;
    progress: string;
    leaderboard: string;
    account: string;
  };
  loginTitle: string;
  loginSubtitle: string;
  googleBtn: string;
  googleLoading: string;
  emailLoginBtn: string;
  previewExercisesBtn: string;
  backToFullSite: string;
  todayWorkout: string;
  editPlanBtn: string;
  closePlanBtn: string;
  accountTitle: string;
  signedInAs: string;
  planLabel: string;
  themeLabel: string;
  languageLabel: string;
  adminBtn: string;
  signOutBtn: string;
  signInBtn: string;
  installCardTitle: string;
  installCardBody: string;
  heroStripLabel: string;
  heroStripBody: string;
}

export const APP_SHELL_COPY: Record<Locale, AppShellCopy> = {
  en: {
    openAppBtn: 'Open App',
    fullSiteBtn: 'Full website',
    appModeLabel: 'App view',
    offlineNotice: 'Offline mode — cached data is being used.',
    installBtn: 'Install app',
    installIosBtn: 'Install on iOS',
    installGuideTitle: 'Install calathltx on iPhone & iPad',
    installIosStep1: 'Open this page in Safari on your iPhone or iPad.',
    installIosStep2: 'Tap the Share button in Safari’s toolbar.',
    installIosStep3: 'Scroll down and tap "Add to Home Screen", then Add.',
    installAndroidTitle: 'Install calathltx on Android',
    installAndroidStep1: 'Open this page in Chrome on your Android phone.',
    installAndroidStep2: 'Tap the menu (⋮) and choose "Install app" or "Add to Home screen".',
    installDesktopHint: 'On Chrome or Edge desktop, click the install icon in the address bar.',
    close: 'Close',
    tabs: {
      train: 'Train',
      exercises: 'Exercises',
      progress: 'Progress',
      leaderboard: 'Board',
      account: 'Account',
    },
    loginTitle: '15-minute training in your pocket',
    loginSubtitle:
      'Sign in to unlock all 30 animated exercises, track progress, and compete on the friend leaderboard.',
    googleBtn: 'Continue with Google',
    googleLoading: 'Signing in…',
    emailLoginBtn: 'Sign in with email or create account',
    previewExercisesBtn: 'Preview 4 exercises first',
    backToFullSite: 'Open full website',
    todayWorkout: 'Weekly schedule',
    editPlanBtn: 'Edit plan & injuries',
    closePlanBtn: 'Hide plan editor',
    accountTitle: 'Account & App',
    signedInAs: 'Signed in as',
    planLabel: 'Membership',
    themeLabel: 'Appearance',
    languageLabel: 'Language',
    adminBtn: 'Open Admin Console',
    signOutBtn: 'Sign out',
    signInBtn: 'Sign in',
    installCardTitle: 'Get the iOS & Android app',
    installCardBody:
      'Install calathltx directly to your home screen for instant full-screen access to login, workouts, exercises, progress, and leaderboard.',
    heroStripLabel: 'iOS & Android app ready',
    heroStripBody: 'Use the focused workout app alongside the full website.',
  },
  sv: {
    openAppBtn: 'Öppna app',
    fullSiteBtn: 'Hela sajten',
    appModeLabel: 'Appvy',
    offlineNotice: 'Offlineläge — cachad data används.',
    installBtn: 'Installera app',
    installIosBtn: 'Installera på iOS',
    installGuideTitle: 'Installera calathltx på iPhone & iPad',
    installIosStep1: 'Öppna sidan i Safari på din iPhone eller iPad.',
    installIosStep2: 'Tryck på Dela-knappen i Safaris verktygsfält.',
    installIosStep3: 'Scrolla ner och välj "Lägg till på hemskärmen", tryck sedan Lägg till.',
    installAndroidTitle: 'Installera calathltx på Android',
    installAndroidStep1: 'Öppna sidan i Chrome på din Android-telefon.',
    installAndroidStep2: 'Tryck på menyn (⋮) och välj "Installera app" eller "Lägg till på startskärmen".',
    installDesktopHint: 'I Chrome eller Edge på datorn klickar du på installationsikonen i adressfältet.',
    close: 'Stäng',
    tabs: {
      train: 'Träna',
      exercises: 'Övningar',
      progress: 'Framsteg',
      leaderboard: 'Topplista',
      account: 'Konto',
    },
    loginTitle: '15 minuters träning i fickan',
    loginSubtitle:
      'Logga in för alla 30 animerade övningar, progressionslogg och topplista mot vänner.',
    googleBtn: 'Fortsätt med Google',
    googleLoading: 'Loggar in…',
    emailLoginBtn: 'Logga in med e-post eller skapa konto',
    previewExercisesBtn: 'Förhandsvisa 4 övningar först',
    backToFullSite: 'Öppna hela webbplatsen',
    todayWorkout: 'Veckoschema',
    editPlanBtn: 'Justera schema & skador',
    closePlanBtn: 'Dölj schemaredigerare',
    accountTitle: 'Konto & App',
    signedInAs: 'Inloggad som',
    planLabel: 'Medlemskap',
    themeLabel: 'Utseende',
    languageLabel: 'Språk',
    adminBtn: 'Öppna Adminpanel',
    signOutBtn: 'Logga ut',
    signInBtn: 'Logga in',
    installCardTitle: 'Ladda ner iOS- & Android-appen',
    installCardBody:
      'Installera calathltx direkt på hemskärmen för snabb helskärmsåtkomst till inloggning, pass, övningar, framsteg och topplista.',
    heroStripLabel: 'iOS- & Android-app redo',
    heroStripBody: 'Använd den fokuserade träningsappen vid sidan av hela webbplatsen.',
  },
  fr: {
    openAppBtn: 'Ouvrir l’app',
    fullSiteBtn: 'Site complet',
    appModeLabel: 'Vue app',
    offlineNotice: 'Mode hors ligne — données en cache utilisées.',
    installBtn: 'Installer l’app',
    installIosBtn: 'Installer sur iOS',
    installGuideTitle: 'Installer calathltx sur iPhone & iPad',
    installIosStep1: 'Ouvrez cette page dans Safari sur votre iPhone ou iPad.',
    installIosStep2: 'Appuyez sur le bouton Partager dans la barre Safari.',
    installIosStep3: 'Faites défiler et appuyez sur « Sur l’écran d’accueil », puis Ajouter.',
    installAndroidTitle: 'Installer calathltx sur Android',
    installAndroidStep1: 'Ouvrez cette page dans Chrome sur votre téléphone Android.',
    installAndroidStep2: 'Appuyez sur le menu (⋮) puis « Installer l’application » ou « Ajouter à l’écran d’accueil ».',
    installDesktopHint: 'Sur Chrome ou Edge ordinateur, cliquez sur l’icône d’installation dans la barre d’adresse.',
    close: 'Fermer',
    tabs: {
      train: 'Séance',
      exercises: 'Exercices',
      progress: 'Progrès',
      leaderboard: 'Classement',
      account: 'Compte',
    },
    loginTitle: '15 minutes d’entraînement dans votre poche',
    loginSubtitle:
      'Connectez-vous pour accéder aux 30 exercices animés, suivre vos progrès et défier vos amis.',
    googleBtn: 'Continuer avec Google',
    googleLoading: 'Connexion…',
    emailLoginBtn: 'Connexion par e-mail ou créer un compte',
    previewExercisesBtn: 'Voir 4 exercices d’abord',
    backToFullSite: 'Ouvrir le site complet',
    todayWorkout: 'Programme hebdo',
    editPlanBtn: 'Modifier plan & blessures',
    closePlanBtn: 'Masquer l’éditeur',
    accountTitle: 'Compte & App',
    signedInAs: 'Connecté en tant que',
    planLabel: 'Abonnement',
    themeLabel: 'Apparence',
    languageLabel: 'Langue',
    adminBtn: 'Ouvrir la console Admin',
    signOutBtn: 'Se déconnecter',
    signInBtn: 'Se connecter',
    installCardTitle: 'Installer l’app iOS & Android',
    installCardBody:
      'Ajoutez calathltx sur votre écran d’accueil pour un accès direct en plein écran à la connexion, aux séances, aux exercices, aux progrès et au classement.',
    heroStripLabel: 'App iOS & Android prête',
    heroStripBody: 'Utilisez l’app d’entraînement dédiée en plus du site complet.',
  },
  de: {
    openAppBtn: 'App öffnen',
    fullSiteBtn: 'Ganze Website',
    appModeLabel: 'App-Ansicht',
    offlineNotice: 'Offlinemodus — gespeicherte Daten werden genutzt.',
    installBtn: 'App installieren',
    installIosBtn: 'Auf iOS installieren',
    installGuideTitle: 'calathltx auf iPhone & iPad installieren',
    installIosStep1: 'Öffne diese Seite in Safari auf deinem iPhone oder iPad.',
    installIosStep2: 'Tippe in der Safari-Leiste auf Teilen.',
    installIosStep3: 'Scrolle nach unten und tippe auf „Zum Home-Bildschirm“, dann Hinzufügen.',
    installAndroidTitle: 'calathltx auf Android installieren',
    installAndroidStep1: 'Öffne diese Seite in Chrome auf deinem Android-Smartphone.',
    installAndroidStep2: 'Tippe auf das Menü (⋮) und wähle „App installieren“ oder „Zum Startbildschirm hinzufügen“.',
    installDesktopHint: 'In Chrome oder Edge am Desktop klicke auf das Installationssymbol in der Adressleiste.',
    close: 'Schließen',
    tabs: {
      train: 'Training',
      exercises: 'Übungen',
      progress: 'Fortschritt',
      leaderboard: 'Rangliste',
      account: 'Konto',
    },
    loginTitle: '15-Minuten-Training für unterwegs',
    loginSubtitle:
      'Melde dich an für alle 30 animierten Übungen, Fortschritts-Log und die Freunde-Rangliste.',
    googleBtn: 'Weiter mit Google',
    googleLoading: 'Anmeldung…',
    emailLoginBtn: 'Mit E-Mail anmelden oder Konto erstellen',
    previewExercisesBtn: 'Erst 4 Übungen testen',
    backToFullSite: 'Zur vollständigen Website',
    todayWorkout: 'Wochenplan',
    editPlanBtn: 'Plan & Verletzungen ändern',
    closePlanBtn: 'Plan-Editor schließen',
    accountTitle: 'Konto & App',
    signedInAs: 'Angemeldet als',
    planLabel: 'Mitgliedschaft',
    themeLabel: 'Darstellung',
    languageLabel: 'Sprache',
    adminBtn: 'Admin-Konsole öffnen',
    signOutBtn: 'Abmelden',
    signInBtn: 'Anmelden',
    installCardTitle: 'iOS- & Android-App holen',
    installCardBody:
      'Installiere calathltx direkt auf deinem Startbildschirm für direkten Vollbildzugriff auf Login, Training, Übungen, Fortschritt und Rangliste.',
    heroStripLabel: 'iOS- & Android-App bereit',
    heroStripBody: 'Nutze die fokussierte Trainings-App zusätzlich zur Website.',
  },
};
