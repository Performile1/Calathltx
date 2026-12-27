import {
  ExerciseCategory,
  InjuryArea,
  PhotoCategory,
  ProgressionPhase,
  TrainingLevel,
} from '../types/calcomp';

export interface ExerciseCopy {
  name: string;
  targetMuscles: string;
  cue: string;
  steps: string[];
  easier: string;
  harder: string;
}

export interface StoryCopy {
  id: string;
  name: string;
  age: number;
  role: string;
  goal: string;
  timeframe: string;
  result: string;
  metricLabel: string;
  quote: string;
  injuriesAdapted: string;
  imageUrl?: string;
  imageAlt?: string;
}

export interface DayCopy {
  dayName: string;
  title: string;
  focus: string;
}

export interface TranslationDictionary {
  meta: {
    title: string;
    description: string;
  };
  nav: {
    structure: string;
    schedule: string;
    timer: string;
    exercises: string;
    membership: string;
    startBtn: string;
    dayMode: string;
    nightMode: string;
    openMenu: string;
    closeMenu: string;
    mainNavLabel: string;
    mobileNavLabel: string;
    languageLabel: string;
  };
  banner: {
    successTitle: string;
    successBody: string;
    cancelTitle: string;
    cancelBody: string;
    webhookGuide: string;
    dismiss: string;
  };
  hero: {
    stripTime: string;
    stripNoEquip: string;
    stripAdapted: string;
    loggedWorkouts: string;
    accountLabel: string;
    proMode: string;
    basicMode: string;
    headline: string;
    subtitle: string;
    ctaPrimary: string;
    ctaSecondary: string;
    localNotice: string;
    heroImgAlt: string;
    structureHeading: string;
    structureSub: string;
    phases: {
      step: string;
      timeRange: string;
      title: string;
      desc: string;
    }[];
  };
  stories: {
    heading: string;
    subheading: string;
    meta: string;
    resultLabel: string;
    goalLabel: string;
    items: StoryCopy[];
  };
  roadmap: {
    heading: string;
    subheading: string;
    meta: string;
    items: {
      id: string;
      area: string;
      timeframe: string;
      title: string;
      summary: string;
      deliverables: string[];
    }[];
  };
  builder: {
    heading: string;
    subheading: string;
    savedLocally: string;
    disclaimerTitle: string;
    disclaimerBody: string;
    profileTitle: string;
    weightLabel: string;
    heightLabel: string;
    ageLabel: string;
    bmiLabel: string;
    bmiUnder: string;
    bmiNormal: string;
    bmiOver: string;
    bmiHigh: string;
    levelLabel: string;
    modeLabel: string;
    circleLabel: string;
    circleShort: string;
    emomLabel: string;
    progressionLabel: string;
    progressionItems: Record<ProgressionPhase, { label: string; desc: string }>;
    injuriesLabel: string;
    notesLabel: string;
    notesPlaceholder: string;
    swapsCount: string;
    clearInjuries: string;
    scheduleTitle: string;
    adaptedFor: string;
    noLimitations: string;
    startDay: string;
    daysTabLabel: string;
    restLabel: string;
    swapsShort: string;
    warmupBlock: string;
    mainBlock: string;
    cooldownBlock: string;
    replacedByInjury: string;
    replacedByBeginner: string;
    levels: Record<TrainingLevel, string>;
    injuries: Record<InjuryArea, string>;
    days: Record<'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun', DayCopy>;
    progressionNoteLabel: string;
  };
  timer: {
    heading: string;
    activeSession: string;
    swapsActive: string;
    soundOn: string;
    soundOff: string;
    completedTag: string;
    remainingTotal: string;
    doneTitle: string;
    doneHeading: string;
    doneCue: string;
    guidelineLabel: string;
    pause: string;
    runAgain: string;
    resume: string;
    start: string;
    next: string;
    reset: string;
    progressLabel: string;
    queueHeading: string;
    queueMeta: string;
    queueDone: string;
    markCompleteHeading: string;
    markCompleteDesc: string;
    rpeLabel: string;
    notePlaceholder: string;
    markCompleteBtn: string;
    savedMsg: string;
    phaseWarmup: string;
    phaseWork: string;
    phaseRest: string;
    phaseCooldown: string;
    phaseWorkEmom: string;
    nextPrefix: string;
    restCue: string;
    roundLabel: string;
    minuteLabel: string;
    partLabel: string;
    circleFormatLabel: string;
    emomCuePrefix: string;
    emomCueSuffix: string;
  };
  library: {
    heading: string;
    proSummary: string;
    basicSummary: string;
    unlockAll: string;
    allCategory: string;
    searchPlaceholder: string;
    emptyTitle: string;
    showAll: string;
    upgradeBtn: string;
    techniqueBtn: string;
    hideBtn: string;
    proTag: string;
    cautionPrefix: string;
    saferAltPrefix: string;
    stepsHeading: string;
    easierHeading: string;
    harderHeading: string;
    proOnlyVariant: string;
    categories: Record<ExerciseCategory, string>;
    exercises: Record<string, ExerciseCopy>;
  };
  progression: {
    heading: string;
    proSummary: string;
    basicSummary: string;
    exportCsv: string;
    exportJson: string;
    exportLocked: string;
    kpiWorkouts: string;
    kpiMinutes: string;
    kpiWeight: string;
    kpiDelta: string;
    logTitleBasic: string;
    logTitlePro: string;
    weightLabel: string;
    waistLabel: string;
    chestLabel: string;
    saveBtn: string;
    savedMsg: string;
    invalidWeight: string;
    recentHeading: string;
    emptyWorkouts: string;
    deleteWorkoutAria: string;
    chartsHeading: string;
    unlockPro: string;
    weightChartTitle: string;
    workoutsChartTitle: string;
    prHeading: string;
    prEmpty: string;
    prColExercise: string;
    prColBest: string;
    prColDate: string;
    lockedChartsTitle: string;
    lockedChartsBody: string;
    upgradeToPro: string;
    photosHeading: string;
    photosSub: string;
    allPhotos: string;
    lockedPhotosTitle: string;
    lockedPhotosBody: string;
    enableProPhotos: string;
    photoCaptionPlaceholder: string;
    uploadBtn: string;
    uploadingBtn: string;
    photoEmpty: string;
    photoStorageFull: string;
    photoInvalidType: string;
    photoReadError: string;
    deletePhotoAria: string;
    photoCategories: Record<PhotoCategory, string>;
    tooltipWeight: string;
    tooltipWorkouts: string;
  };
  membership: {
    heading: string;
    subheading: string;
    monthly: string;
    yearly: string;
    basicTitle: string;
    proTitle: string;
    activeTag: string;
    recommendedTag: string;
    freePrice: string;
    perYear: string;
    perMonth: string;
    yearlyEquiv: string;
    basicTagline: string;
    proTagline: string;
    currentBasic: string;
    createLocalBasic: string;
    switchToBasic: string;
    goToCheckout: string;
    testBasic: string;
    testPro: string;
    placeholderNotice: string;
    tableFeature: string;
    tableBasic: string;
    tablePro: string;
    rows: {
      label: string;
      basic: string;
      pro: string;
      basicIncluded: boolean;
    }[];
    webhookTitle: string;
    webhookBody: string;
    viewRulesBtn: string;
  };
  auth: {
    titleSignedIn: string;
    titleSignedOut: string;
    subtitle: string;
    activePlanLabel: string;
    proPreview: string;
    basicName: string;
    basicModeBtn: string;
    proModeBtn: string;
    signOutBtn: string;
    nameLabel: string;
    namePlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    invalidEmail: string;
    submitBtn: string;
    firebaseReadyNote: string;
    closeAria: string;
  };
  docs: {
    title: string;
    subtitle: string;
    copy: string;
    copied: string;
    closeAria: string;
    tabs: {
      schema: { label: string; desc: string };
      firestore: { label: string; desc: string };
      storage: { label: string; desc: string };
      webhook: { label: string; desc: string };
    };
  };
  footer: {
    tagline: string;
    docsBtn: string;
  };
}
