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
    bannerTitle: 'Have you logged your workout?',
    bannerBody: 'If you completed a workout, add it to your calendar. Rest and recovery matter too.',
    bannerStartBtn: 'Open workout calendar',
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
    pushTitle: 'Have you logged your workout?',
    pushBody: 'Add a completed workout to your calendar. Take a rest day when you need one.',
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
    bannerTitle: 'Har du loggat ditt träningspass?',
    bannerBody: 'Har du genomfört ett pass? Lägg till det i kalendern. Vila och återhämtning är också viktiga.',
    bannerStartBtn: 'Öppna träningskalendern',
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
    pushTitle: 'Har du loggat ditt träningspass?',
    pushBody: 'Lägg till ett genomfört pass i kalendern. Vila när du behöver det.',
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
    bannerTitle: 'Avez-vous enregistré votre séance ?',
    bannerBody: 'Si vous avez terminé une séance, ajoutez-la au calendrier. Le repos compte aussi.',
    bannerStartBtn: 'Ouvrir le calendrier',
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
    pushTitle: 'Avez-vous enregistré votre séance ?',
    pushBody: 'Ajoutez une séance terminée au calendrier. Reposez-vous si nécessaire.',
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
    bannerTitle: 'Hast du dein Training eingetragen?',
    bannerBody: 'Trage ein abgeschlossenes Training im Kalender ein. Ruhe und Erholung sind ebenfalls wichtig.',
    bannerStartBtn: 'Trainingskalender öffnen',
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
    pushTitle: 'Hast du dein Training eingetragen?',
    pushBody: 'Trage ein abgeschlossenes Training im Kalender ein. Ruhe dich bei Bedarf aus.',
  },
};
