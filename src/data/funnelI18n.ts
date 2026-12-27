import { FunnelGoal, Locale } from '../types/calcomp';

export interface FunnelCopy {
  tabFunnel: string;
  tabSchedule: string;
  stepOf: (step: number, total: number) => string;
  back: string;
  continue: string;
  calculate: string;
  launchTimer: string;
  viewFullSchedule: string;
  kbdHint: string;
  ageKicker: string;
  ageTitle: string;
  ageSub: string;
  ageUnit: string;
  ageHint: string;
  ageBrackets: {
    young: string;
    prime: string;
    masters: string;
  };
  hwTitle: string;
  hwSub: string;
  heightLabel: string;
  weightLabel: string;
  bmiLabel: string;
  loadIndexLabel: string;
  goalTitle: string;
  goalSub: string;
  goals: Record<FunnelGoal, { title: string; desc: string }>;
  injTitle: string;
  injSub: string;
  injNone: string;
  injNotesLabel: string;
  injNotesPlaceholder: string;
  baseTitle: string;
  baseSub: string;
  pushupsLabel: string;
  squatsLabel: string;
  plankLabel: string;
  modeTitle: string;
  modeSub: string;
  circleTitle: string;
  circleDesc: string;
  emomTitle: string;
  emomDesc: string;
  readyTitle: string;
  readySub: string;
  readyChecks: string[];
  planTitle: string;
  planSub: string;
  readinessScore: string;
  bmiShort: string;
  autoSwapTag: string;
  milestonesTitle: string;
  milestones: string[];
  restartFunnel: string;
}

export const FUNNEL_COPY: Record<Locale, FunnelCopy> = {
  en: {
    tabFunnel: 'Guided setup (8 steps)',
    tabSchedule: 'Weekly schedule (5+2)',
    stepOf: (i, n) => `Step ${i} of ${n}`,
    back: 'Back',
    continue: 'Continue',
    calculate: 'Calculate Readiness',
    launchTimer: 'Start 15-min timer',
    viewFullSchedule: 'Open weekly schedule',
    kbdHint: 'Keys: ← / → and Enter',
    ageKicker: 'Calibration · Age',
    ageTitle: 'What is your age?',
    ageSub:
      'Calibrated recovery windows and joint-load pacing start with your age bracket.',
    ageUnit: 'years',
    ageHint: 'Drag the slider, type directly, or use ← / → keys.',
    ageBrackets: {
      young: 'High-turnover recovery (48h standard)',
      prime: 'Peak tactical work capacity',
      masters: 'Extended tendon & mobility buffer',
    },
    hwTitle: 'Height & body weight',
    hwSub:
      'Used for relative bodyweight leverage, live BMI, and recovery load estimation.',
    heightLabel: 'Height (cm)',
    weightLabel: 'Weight (kg)',
    bmiLabel: 'Live BMI',
    loadIndexLabel: 'Relative load index',
    goalTitle: 'Primary training objective',
    goalSub:
      'Select the focus profile that guides your 15-minute daily progression.',
    goals: {
      endurance: {
        title: 'Endurance & Engine',
        desc: 'Sustained push/squat volume and aerobic resilience.',
      },
      strength: {
        title: 'Relative Strength',
        desc: 'Strict leverage progressions, pike work, and control.',
      },
      recomp: {
        title: 'Lean Recomposition',
        desc: 'High-density circuits to trim fat and preserve muscle.',
      },
      mobility: {
        title: 'Mobility & Stability',
        desc: 'Joint durability, core stability, and posture.',
      },
    },
    injTitle: 'Injuries & joint restrictions',
    injSub:
      'Select any sensitive areas. Contraindicated movements are auto-swapped in your plan.',
    injNone: 'No restrictions',
    injNotesLabel: 'Optional notes / specific limitations',
    injNotesPlaceholder:
      'e.g. mild right shoulder irritation on overhead press...',
    baseTitle: 'Current baseline (max clean reps / hold)',
    baseSub: 'Honest numbers set your starting EMOM & 40/20 circle targets.',
    pushupsLabel: 'Strict push-ups',
    squatsLabel: 'Bodyweight squats',
    plankLabel: 'Forearm plank (sec)',
    modeTitle: '15-minute daily protocol',
    modeSub: '90s warm-up → 12m main block → 90s cool-down. Choose your cadence.',
    circleTitle: 'Circle 40/20',
    circleDesc:
      '40s work / 20s rest × 3 rounds — steady conditioning & technique.',
    emomTitle: 'EMOM 60s',
    emomDesc: 'Every minute on the minute — crisp pacing & rep density.',
    readyTitle: 'Calculating readiness telemetry…',
    readySub: 'Cross-referencing age, leverage, baseline reps, and joint swaps.',
    readyChecks: [
      'Mapping age-adjusted recovery curve',
      'Applying joint-safe exercise substitutions',
      'Calibrating 15-min EMOM & 40/20 targets',
      'Generating 4-week milestone projection',
    ],
    planTitle: 'Your personalized 15-min calathltx.com plan',
    planSub: 'Ready to train. Safe swaps are applied automatically.',
    readinessScore: 'Readiness Score',
    bmiShort: 'BMI',
    autoSwapTag: 'Auto-swapped',
    milestonesTitle: '4-Week Milestone Projection',
    milestones: [
      'W1: Tempo control (3s eccentric)',
      'W2: +15% clean rep density',
      'W3: Shorter rest (45/15) / EMOM crispness',
      'W4: Next progression tier unlock',
    ],
    restartFunnel: 'Restart setup',
  },
  fr: {
    tabFunnel: 'Configuration guidée (8 étapes)',
    tabSchedule: 'Programme hebdo (5+2)',
    stepOf: (i, n) => `Étape ${i} sur ${n}`,
    back: 'Retour',
    continue: 'Continuer',
    calculate: 'Calculer l’état de forme',
    launchTimer: 'Lancer le minuteur 15 min',
    viewFullSchedule: 'Voir le programme complet',
    kbdHint: 'Touches : ← / → et Entrée',
    ageKicker: 'Calibrage · Âge',
    ageTitle: 'Quel est votre âge ?',
    ageSub:
      'La récupération et la charge articulaire sont calibrées selon votre tranche d’âge.',
    ageUnit: 'ans',
    ageHint: 'Glissez le curseur, saisissez votre âge ou utilisez ← / →.',
    ageBrackets: {
      young: 'Récupération rapide (48 h standard)',
      prime: 'Pic de capacité tactique',
      masters: 'Marge tendons & mobilité étendue',
    },
    hwTitle: 'Taille et poids corporel',
    hwSub:
      'Utilisés pour l’effet de levier, l’IMC en direct et l’estimation de récupération.',
    heightLabel: 'Taille (cm)',
    weightLabel: 'Poids (kg)',
    bmiLabel: 'IMC actuel',
    loadIndexLabel: 'Indice de charge',
    goalTitle: 'Objectif principal',
    goalSub:
      'Choisissez l’objectif qui guide votre progression quotidienne de 15 minutes.',
    goals: {
      endurance: {
        title: 'Endurance & Moteur',
        desc: 'Volume durable et résilience cardio.',
      },
      strength: {
        title: 'Force relative',
        desc: 'Progressions strictes, pike et contrôle.',
      },
      recomp: {
        title: 'Recomposition',
        desc: 'Circuits denses pour affiner et maintenir le muscle.',
      },
      mobility: {
        title: 'Mobilité & Gainage',
        desc: 'Solidité articulaire, tronc et posture.',
      },
    },
    injTitle: 'Blessures et restrictions articulaires',
    injSub:
      'Les exercices contre-indiqués sont remplacés automatiquement dans votre plan.',
    injNone: 'Aucune restriction',
    injNotesLabel: 'Notes optionnelles / limitations',
    injNotesPlaceholder: 'Ex. légère gêne à l’épaule droite…',
    baseTitle: 'Niveau actuel (reps propres / maintien)',
    baseSub: 'Des chiffres réalistes fixent vos cibles EMOM et 40/20.',
    pushupsLabel: 'Pompes strictes',
    squatsLabel: 'Squats poids du corps',
    plankLabel: 'Planche avant-bras (s)',
    modeTitle: 'Protocole quotidien de 15 minutes',
    modeSub: '90 s échauffement → 12 min bloc principal → 90 s retour au calme.',
    circleTitle: 'Circuit 40/20',
    circleDesc: '40 s effort / 20 s repos × 3 tours — endurance régulière.',
    emomTitle: 'EMOM 60 s',
    emomDesc: 'Chaque minute — cadence nette et densité.',
    readyTitle: 'Calcul de la télémétrie de préparation…',
    readySub: 'Croisement de l’âge, du levier, du niveau et des adaptations.',
    readyChecks: [
      'Courbe de récupération selon l’âge',
      'Substitutions articulaires actives',
      'Calibrage EMOM & 40/20 sur 15 min',
      'Projection des jalons sur 4 semaines',
    ],
    planTitle: 'Votre plan calathltx.com 15 min personnalisé',
    planSub: 'Prêt à démarrer. Les adaptations sont appliquées.',
    readinessScore: 'Score de préparation',
    bmiShort: 'IMC',
    autoSwapTag: 'Adapté',
    milestonesTitle: 'Projection sur 4 semaines',
    milestones: [
      'S1 : Tempo contrôlé (3 s excentrique)',
      'S2 : +15 % de reps propres',
      'S3 : Repos réduit (45/15) / précision EMOM',
      'S4 : Déblocage palier supérieur',
    ],
    restartFunnel: 'Recommencer le bilan',
  },
  de: {
    tabFunnel: 'Geführtes Setup (8 Schritte)',
    tabSchedule: 'Wochenplan (5+2)',
    stepOf: (i, n) => `Schritt ${i} von ${n}`,
    back: 'Zurück',
    continue: 'Weiter',
    calculate: 'Bereitschaft berechnen',
    launchTimer: '15-Min-Timer starten',
    viewFullSchedule: 'Wochenplan öffnen',
    kbdHint: 'Tasten: ← / → und Enter',
    ageKicker: 'Kalibrierung · Alter',
    ageTitle: 'Wie alt bist du?',
    ageSub:
      'Erholungsfenster und Gelenkbelastung starten mit deinem Altersbereich.',
    ageUnit: 'Jahre',
    ageHint: 'Regler ziehen, Zahl eingeben oder ← / → nutzen.',
    ageBrackets: {
      young: 'Schnelle Regeneration (48 h Standard)',
      prime: 'Maximale taktische Belastbarkeit',
      masters: 'Erweiterter Sehnen- & Mobilitätspuffer',
    },
    hwTitle: 'Größe & Körpergewicht',
    hwSub: 'Für Hebelverhältnisse, Live-BMI und Erholungsindex.',
    heightLabel: 'Größe (cm)',
    weightLabel: 'Gewicht (kg)',
    bmiLabel: 'Live-BMI',
    loadIndexLabel: 'Lastindex',
    goalTitle: 'Primäres Trainingsziel',
    goalSub: 'Wähle den Fokus für deine tägliche 15-Minuten-Progression.',
    goals: {
      endurance: {
        title: 'Ausdauer & Motor',
        desc: 'Stabiles Volumen und aerobe Belastbarkeit.',
      },
      strength: {
        title: 'Relativkraft',
        desc: 'Saubere Hebel, Pike-Arbeit & Kontrolle.',
      },
      recomp: {
        title: 'Rekomposition',
        desc: 'Dichte Zirkel für Körperfett & Muskelschutz.',
      },
      mobility: {
        title: 'Mobilität & Rumpf',
        desc: 'Gelenkschutz, Core-Stabilität & Haltung.',
      },
    },
    injTitle: 'Verletzungen & Einschränkungen',
    injSub: 'Kontraindizierte Übungen werden automatisch ersetzt.',
    injNone: 'Keine Einschränkungen',
    injNotesLabel: 'Optionale Notizen',
    injNotesPlaceholder: 'z. B. leichte Reizung rechte Schulter…',
    baseTitle: 'Aktuelle Basis (saubere Reps / Halten)',
    baseSub: 'Ehrliche Werte bestimmen EMOM- und 40/20-Ziele.',
    pushupsLabel: 'Saubere Liegestütze',
    squatsLabel: 'Kniebeugen',
    plankLabel: 'Unterarmstütz (Sek.)',
    modeTitle: 'Tägliches 15-Minuten-Protokoll',
    modeSub: '90 s Warm-up → 12 m Hauptblock → 90 s Cool-down.',
    circleTitle: 'Zirkel 40/20',
    circleDesc: '40 s Arbeit / 20 s Pause × 3 Runden — gleichmäßige Ausdauer.',
    emomTitle: 'EMOM 60 s',
    emomDesc: 'Jede Minute — präzises Tempo & Dichte.',
    readyTitle: 'Berechne Bereitschaftstelemetrie…',
    readySub: 'Abgleich von Alter, Hebel, Basiswerten und Ersatzübungen.',
    readyChecks: [
      'Altersgerechte Erholungskurve',
      'Gelenkschonende Ersatzübungen aktiv',
      '15-Min EMOM- & 40/20-Ziele kalibriert',
      '4-Wochen-Meilensteinprognose erstellt',
    ],
    planTitle: 'Dein personalisierter 15-Min calathltx.com-Plan',
    planSub: 'Einsatzbereit. Ersatzübungen sind aktiv.',
    readinessScore: 'Bereitschafts-Score',
    bmiShort: 'BMI',
    autoSwapTag: 'Ersetzt',
    milestonesTitle: '4-Wochen-Meilensteine',
    milestones: [
      'W1: Tempo-Kontrolle (3 s exzentrisch)',
      'W2: +15 % saubere Wiederholungen',
      'W3: Kürzere Pause (45/15) / EMOM-Präzision',
      'W4: Nächste Progressionsstufe',
    ],
    restartFunnel: 'Setup neu starten',
  },
  sv: {
    tabFunnel: 'Guidad onboarding (8 steg)',
    tabSchedule: 'Veckoschema (5+2)',
    stepOf: (i, n) => `Steg ${i} av ${n}`,
    back: 'Tillbaka',
    continue: 'Fortsätt',
    calculate: 'Beräkna beredskap',
    launchTimer: 'Starta 15-min timer',
    viewFullSchedule: 'Visa veckoschema',
    kbdHint: 'Tangenter: ← / → och Enter',
    ageKicker: 'Kalibrering · Ålder',
    ageTitle: 'Hur gammal är du?',
    ageSub: 'Återhämtning och ledbelastning kalibreras direkt från din ålder.',
    ageUnit: 'år',
    ageHint: 'Dra reglaget, skriv in åldern eller använd ← / →.',
    ageBrackets: {
      young: 'Snabb återhämtning (48 h standard)',
      prime: 'Maximal taktisk arbetskapacitet',
      masters: 'Utökad sen- & rörlighetsbuffert',
    },
    hwTitle: 'Längd & kroppsvikt',
    hwSub: 'Används för hävstång, live-BMI och uppskattad belastning.',
    heightLabel: 'Längd (cm)',
    weightLabel: 'Vikt (kg)',
    bmiLabel: 'Aktuellt BMI',
    loadIndexLabel: 'Belastningsindex',
    goalTitle: 'Primärt träningsmål',
    goalSub: 'Välj fokus som styr din 15-minuters progression varje dag.',
    goals: {
      endurance: {
        title: 'Uthållighet & Motor',
        desc: 'Jämn volym och konditionsstyrka.',
      },
      strength: {
        title: 'Relativ styrka',
        desc: 'Strikt progression, pike och kontroll.',
      },
      recomp: {
        title: 'Rekompensation',
        desc: 'Täta cirklar för form och muskelstöd.',
      },
      mobility: {
        title: 'Rörlighet & Bål',
        desc: 'Ledstabilitet, bålstyrka och hållning.',
      },
    },
    injTitle: 'Skador & ledbesvär',
    injSub: 'Kontraindicerade övningar byts automatiskt ut i ditt schema.',
    injNone: 'Inga begränsningar',
    injNotesLabel: 'Valfri notering',
    injNotesPlaceholder: 'T.ex. lätt irritation i höger axel…',
    baseTitle: 'Nuläge (rena reps / statisk hållning)',
    baseSub: 'Ärliga siffror sätter dina EMOM- och 40/20-mål.',
    pushupsLabel: 'Strikta armhävningar',
    squatsLabel: 'Knäböj',
    plankLabel: 'Underarmsplanka (sek)',
    modeTitle: '15-minuters dagligt protokoll',
    modeSub: '90 s uppvärmning → 12 m huvudblock → 90 s nedvarvning.',
    circleTitle: 'Cirkel 40/20',
    circleDesc: '40 s arbete / 20 s vila × 3 varv — jämn puls & teknik.',
    emomTitle: 'EMOM 60 s',
    emomDesc: 'Varje minut — rapp rytm & densitet.',
    readyTitle: 'Beräknar beredskapstelemetri…',
    readySub: 'Väver samman ålder, hävstång, nuläge och skadebyten.',
    readyChecks: [
      'Åldersanpassad återhämtningskurva',
      'Ledskonsamma byten aktiverade',
      '15-min EMOM- & 40/20-mål kalibrerade',
      '4-veckors milstolpar beräknade',
    ],
    planTitle: 'Ditt personliga 15-min calathltx.com-schema',
    planSub: 'Redo att köras. Eventuella skadebyten är aktiva.',
    readinessScore: 'Beredskapspoäng',
    bmiShort: 'BMI',
    autoSwapTag: 'Utbytt',
    milestonesTitle: '4-veckors milstolpar',
    milestones: [
      'V1: Tempokontroll (3 s excentrisk)',
      'V2: +15 % rena repetitioner',
      'V3: Kortare vila (45/15) / EMOM-skärpa',
      'V4: Nästa progressionsnivå',
    ],
    restartFunnel: 'Börja om onboarding',
  },
};
