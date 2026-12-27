import { Locale } from '../types/calcomp';
import { BadgeId } from '../services/gamificationStore';

export interface GamificationCopy {
  sectionHeading: string;
  sectionSub: string;
  levelLabel: string;
  xpLabel: string;
  ranks: [string, string, string, string, string, string, string];
  todayLabel: string;
  todayDone: string;
  todayPending: string;
  streakLabel: string;
  bestStreakLabel: string;
  daysUnit: string;
  weeklyGoalLabel: string;
  achievementsHeading: string;
  unlockedOf: string;
  badges: Record<BadgeId, { title: string; desc: string }>;
  bannerTitle: string;
  bannerBody: string;
  bannerStartBtn: string;
  bannerEnableBtn: string;
  bannerDismiss: string;
  notifCardTitle: string;
  notifCardBody: string;
  notifToggleOn: string;
  notifToggleOff: string;
  notifTimeLabel: string;
  notifTestBtn: string;
  notifTestSent: string;
  notifBlocked: string;
  notifUnsupported: string;
  pushTitle: string;
  pushBody: string;
}

export const GAMIFICATION_COPY: Record<Locale, GamificationCopy> = {
  en: {
    sectionHeading: 'Streaks, XP & Achievements',
    sectionSub: 'Earn XP for every logged session, keep your streak alive, and unlock milestones.',
    levelLabel: 'Level',
    xpLabel: 'XP',
    ranks: ['Starter', 'Mover', 'Consistent', 'Athlete', 'Iron', 'Elite', 'Master'],
    todayLabel: 'Today',
    todayDone: 'Logged',
    todayPending: 'Not yet logged',
    streakLabel: 'Current streak',
    bestStreakLabel: 'Best streak',
    daysUnit: 'days',
    weeklyGoalLabel: 'Weekly goal',
    achievementsHeading: 'Achievements',
    unlockedOf: 'unlocked',
    badges: {
      first_rep: { title: 'First Rep', desc: 'Complete your first workout.' },
      week_warrior: { title: 'Week Warrior', desc: 'Log 3 workouts in 7 days.' },
      streak_3: { title: '3-Day Spark', desc: 'Train 3 days in a row.' },
      streak_7: { title: '7-Day Flame', desc: 'Train 7 days in a row.' },
      streak_5: { title: '5-Day Consistency', desc: 'Log a workout on 5 consecutive days.' },
      streak_14: { title: '14-Day Consistency', desc: 'Log a workout on 14 consecutive days.' },
      streak_30: { title: '30-Day Consistency', desc: 'Log a workout on 30 consecutive days.' },
      volume_10: { title: 'Dedicated 10', desc: 'Complete 10 total workouts.' },
      iron_core: { title: 'Measured', desc: 'Log 5 body measurements.' },
      social_spark: { title: 'Rival Ready', desc: 'Add a friend to the leaderboard.' },
      emom_grinder: { title: 'EMOM Finisher', desc: 'Complete an EMOM session.' },
    },
    bannerTitle: "You haven't logged a workout today",
    bannerBody: 'A 15-minute session earns +140 XP and protects your streak.',
    bannerStartBtn: 'Train now',
    bannerEnableBtn: 'Enable daily alerts',
    bannerDismiss: 'Dismiss for today',
    notifCardTitle: 'Daily workout reminders',
    notifCardBody: 'Get a browser or phone notification if you have not logged a workout by your chosen time.',
    notifToggleOn: 'Reminders on',
    notifToggleOff: 'Turn on reminders',
    notifTimeLabel: 'Reminder time',
    notifTestBtn: 'Send test alert',
    notifTestSent: 'Test notification sent.',
    notifBlocked: 'Notifications are blocked in your browser settings.',
    notifUnsupported: 'Browser notifications are not supported on this device.',
    pushTitle: 'Time for your 15-minute workout',
    pushBody: "You haven't registered a session today. Jump in to keep your streak alive!",
  },
  sv: {
    sectionHeading: 'Sviter, XP & Utmärkelser',
    sectionSub: 'Tjäna XP för varje loggat pass, håll din svit vid liv och lås upp mål.',
    levelLabel: 'Nivå',
    xpLabel: 'XP',
    ranks: ['Start', 'Rörlig', 'Konsekvent', 'Atlet', 'Järn', 'Elit', 'Mästare'],
    todayLabel: 'Idag',
    todayDone: 'Loggat',
    todayPending: 'Ej loggat än',
    streakLabel: 'Nuvarande svit',
    bestStreakLabel: 'Bästa svit',
    daysUnit: 'dagar',
    weeklyGoalLabel: 'Veckomål',
    achievementsHeading: 'Utmärkelser',
    unlockedOf: 'upplåsta',
    badges: {
      first_rep: { title: 'Första passet', desc: 'Slutför ditt första träningspass.' },
      week_warrior: { title: 'Veckokrigare', desc: 'Logga 3 pass inom 7 dagar.' },
      streak_3: { title: '3-dagars gnista', desc: 'Träna 3 dagar i rad.' },
      streak_7: { title: '7-dagars låga', desc: 'Träna 7 dagar i rad.' },
      streak_5: { title: '5-dagars svit', desc: 'Logga pass 5 dagar i rad.' },
      streak_14: { title: '14-dagars svit', desc: 'Logga pass 14 dagar i rad.' },
      streak_30: { title: '30-dagars svit', desc: 'Logga pass 30 dagar i rad.' },
      volume_10: { title: 'Tio i rad', desc: 'Slutför 10 pass totalt.' },
      iron_core: { title: 'Mätningsfokus', desc: 'Logga 5 kroppsmätningar.' },
      social_spark: { title: 'Tävlingsklar', desc: 'Lägg till en vän på topplistan.' },
      emom_grinder: { title: 'EMOM-avslutare', desc: 'Slutför ett EMOM-pass.' },
    },
    bannerTitle: 'Du har inte loggat något pass idag',
    bannerBody: 'Ett 15-minuterspass ger +140 XP och räddar din svit.',
    bannerStartBtn: 'Träna nu',
    bannerEnableBtn: 'Aktivera påminnelser',
    bannerDismiss: 'Stäng för idag',
    notifCardTitle: 'Dagliga träningspåminnelser',
    notifCardBody: 'Få en notis i mobilen eller webbläsaren om du inte loggat dagens pass före vald tid.',
    notifToggleOn: 'Påminnelser på',
    notifToggleOff: 'Aktivera påminnelser',
    notifTimeLabel: 'Tid för påminnelse',
    notifTestBtn: 'Skicka testnotis',
    notifTestSent: 'Testnotis skickad.',
    notifBlocked: 'Notiser är blockerade i webbläsarens inställningar.',
    notifUnsupported: 'Webbläsarnotiser stöds inte på den här enheten.',
    pushTitle: 'Dags för ditt 15-minuterspass',
    pushBody: 'Du har inte registrerat något pass idag. Logga ett pass för att behålla din svit!',
  },
  fr: {
    sectionHeading: 'Séries, XP & Succès',
    sectionSub: 'Gagnez de l’XP à chaque séance enregistrée, gardez votre série et débloquez des badges.',
    levelLabel: 'Niveau',
    xpLabel: 'XP',
    ranks: ['Débutant', 'Actif', 'Régulier', 'Athlète', 'Acier', 'Élite', 'Maître'],
    todayLabel: 'Aujourd’hui',
    todayDone: 'Enregistré',
    todayPending: 'Pas encore fait',
    streakLabel: 'Série actuelle',
    bestStreakLabel: 'Meilleure série',
    daysUnit: 'jours',
    weeklyGoalLabel: 'Objectif hebdo',
    achievementsHeading: 'Succès',
    unlockedOf: 'débloqués',
    badges: {
      first_rep: { title: 'Première séance', desc: 'Terminez votre première séance.' },
      week_warrior: { title: 'Guerrier hebdo', desc: '3 séances en 7 jours.' },
      streak_3: { title: 'Étincelle 3j', desc: '3 jours consécutifs.' },
      streak_7: { title: 'Flamme 7j', desc: '7 jours consécutifs.' },
      streak_5: { title: 'Série de 5 jours', desc: 'Enregistrez une séance 5 jours consécutifs.' },
      streak_14: { title: 'Série de 14 jours', desc: 'Enregistrez une séance 14 jours consécutifs.' },
      streak_30: { title: 'Série de 30 jours', desc: 'Enregistrez une séance 30 jours consécutifs.' },
      volume_10: { title: 'Dix séances', desc: '10 séances au total.' },
      iron_core: { title: 'Suivi précis', desc: 'Enregistrez 5 mesures.' },
      social_spark: { title: 'Esprit rival', desc: 'Ajoutez un ami au classement.' },
      emom_grinder: { title: 'Finisher EMOM', desc: 'Terminez une séance EMOM.' },
    },
    bannerTitle: 'Aucune séance enregistrée aujourd’hui',
    bannerBody: 'Une séance de 15 min rapporte +140 XP et maintient votre série.',
    bannerStartBtn: 'S’entraîner',
    bannerEnableBtn: 'Activer alertes',
    bannerDismiss: 'Masquer aujourd’hui',
    notifCardTitle: 'Rappels quotidiens',
    notifCardBody: 'Recevez une notification si vous n’avez pas enregistré de séance à l’heure choisie.',
    notifToggleOn: 'Rappels actifs',
    notifToggleOff: 'Activer les rappels',
    notifTimeLabel: 'Heure du rappel',
    notifTestBtn: 'Tester la notification',
    notifTestSent: 'Notification de test envoyée.',
    notifBlocked: 'Les notifications sont bloquées dans votre navigateur.',
    notifUnsupported: 'Les notifications ne sont pas prises en charge sur cet appareil.',
    pushTitle: 'C’est l’heure de vos 15 minutes',
    pushBody: 'Vous n’avez pas encore enregistré de séance aujourd’hui.',
  },
  de: {
    sectionHeading: 'Serien, XP & Erfolge',
    sectionSub: 'Sammle XP für jede Trainingseinheit, halte deine Serie und schalte Abzeichen frei.',
    levelLabel: 'Level',
    xpLabel: 'XP',
    ranks: ['Starter', 'Aktiv', 'Konstant', 'Athlet', 'Eisen', 'Elite', 'Meister'],
    todayLabel: 'Heute',
    todayDone: 'Erfasst',
    todayPending: 'Noch offen',
    streakLabel: 'Aktuelle Serie',
    bestStreakLabel: 'Beste Serie',
    daysUnit: 'Tage',
    weeklyGoalLabel: 'Wochenziel',
    achievementsHeading: 'Erfolge',
    unlockedOf: 'freigeschaltet',
    badges: {
      first_rep: { title: 'Erste Einheit', desc: 'Schließe dein erstes Training ab.' },
      week_warrior: { title: 'Wochenheld', desc: '3 Trainings in 7 Tagen.' },
      streak_3: { title: '3-Tage-Funke', desc: '3 Tage in Folge trainieren.' },
      streak_7: { title: '7-Tage-Flamme', desc: '7 Tage in Folge trainieren.' },
      streak_5: { title: '5-Tage-Serie', desc: 'Erfasse Training an 5 aufeinanderfolgenden Tagen.' },
      streak_14: { title: '14-Tage-Serie', desc: 'Erfasse Training an 14 aufeinanderfolgenden Tagen.' },
      streak_30: { title: '30-Tage-Serie', desc: 'Erfasse Training an 30 aufeinanderfolgenden Tagen.' },
      volume_10: { title: 'Zehn gesamt', desc: '10 Trainings abgeschlossen.' },
      iron_core: { title: 'Messprofi', desc: '5 Körperwerte eingetragen.' },
      social_spark: { title: 'Rivalen bereit', desc: 'Füge einen Freund zur Rangliste hinzu.' },
      emom_grinder: { title: 'EMOM-Finisher', desc: 'Schließe eine EMOM-Einheit ab.' },
    },
    bannerTitle: 'Heute noch kein Training eingetragen',
    bannerBody: 'Eine 15-Minuten-Einheit bringt +140 XP und hält deine Serie.',
    bannerStartBtn: 'Jetzt trainieren',
    bannerEnableBtn: 'Erinnerungen an',
    bannerDismiss: 'Heute ausblenden',
    notifCardTitle: 'Tägliche Erinnerungen',
    notifCardBody: 'Erhalte eine Benachrichtigung, falls du bis zur gewählten Uhrzeit noch kein Training eingetragen hast.',
    notifToggleOn: 'Erinnerungen aktiv',
    notifToggleOff: 'Erinnerungen aktivieren',
    notifTimeLabel: 'Uhrzeit',
    notifTestBtn: 'Test-Benachrichtigung',
    notifTestSent: 'Test-Benachrichtigung gesendet.',
    notifBlocked: 'Benachrichtigungen sind im Browser blockiert.',
    notifUnsupported: 'Browser-Benachrichtigungen werden auf diesem Gerät nicht unterstützt.',
    pushTitle: 'Zeit für dein 15-Minuten-Training',
    pushBody: 'Du hast heute noch keine Einheit eingetragen. Halte deine Serie!',
  },
};
