import { EXERCISES } from '../data/exerciseCatalog';
import {
  ExerciseMeta,
  InjuryArea,
  ProgressionPhase,
  ScheduledDay,
  ScheduledExercise,
  TrainingLevel,
  UserProfile,
} from '../types/calcomp';

interface DayBlueprint {
  dayKey: ScheduledDay['dayKey'];
  isRestDay?: boolean;
  forceMode?: 'emom';
  warmupIds: string[];
  mainIds: string[];
  cooldownIds: string[];
}

const WEEK_BLUEPRINT: DayBlueprint[] = [
  {
    // Monday – Push & Core
    dayKey: 'mon',
    warmupIds: ['thoracic_rotation', 'cat_cow'],
    mainIds: [
      'pushup_standard',
      'pushup_pike',
      'chair_dips',
      'hollow_body_hold',
    ],
    cooldownIds: ['thoracic_rotation', 'prone_ytw'],
  },
  {
    // Tuesday – Legs & Conditioning
    dayKey: 'tue',
    warmupIds: ['step_jacks', 'glute_bridge'],
    mainIds: [
      'squat_bodyweight',
      'reverse_lunge',
      'single_leg_glute_bridge',
      'burpees_controlled',
    ],
    cooldownIds: ['thoracic_rotation', 'cat_cow'],
  },
  {
    // Wednesday – Pull, Back & Stability
    dayKey: 'wed',
    warmupIds: ['thoracic_rotation', 'prone_ytw'],
    mainIds: ['inverted_row', 'prone_ytw', 'bird_dog', 'wall_sit'],
    cooldownIds: ['cat_cow', 'thoracic_rotation'],
  },
  {
    // Thursday – Full Body EMOM
    dayKey: 'thu',
    forceMode: 'emom',
    warmupIds: ['step_jacks', 'thoracic_rotation'],
    mainIds: ['pushup_standard', 'squat_bodyweight', 'mountain_climbers'],
    cooldownIds: ['cat_cow', 'thoracic_rotation'],
  },
  {
    // Friday – Power, Strength & Mobility
    dayKey: 'fri',
    warmupIds: ['step_jacks', 'cossack_squat'],
    mainIds: [
      'diamond_pushup',
      'bulgarian_split_squat',
      'bear_crawl',
      'jumping_jacks',
    ],
    cooldownIds: ['cossack_squat', 'thoracic_rotation'],
  },
  {
    // Saturday – Active recovery
    dayKey: 'sat',
    isRestDay: true,
    warmupIds: ['thoracic_rotation'],
    mainIds: ['cossack_squat', 'glute_bridge'],
    cooldownIds: ['thoracic_rotation'],
  },
  {
    // Sunday – Rest / Light mobility
    dayKey: 'sun',
    isRestDay: true,
    warmupIds: ['thoracic_rotation'],
    mainIds: ['cat_cow', 'prone_ytw'],
    cooldownIds: ['thoracic_rotation'],
  },
];

// Week 5+ upgrades selected main slots to advanced calisthenics variants
const WEEK_5_UPGRADES: Record<string, string> = {
  pushup_standard: 'archer_pushup',
  squat_bodyweight: 'pistol_squat',
  pushup_pike: 'wall_handstand',
  hollow_body_hold: 'tuck_l_sit',
};

function findSafeAlternative(
  exercise: ExerciseMeta,
  injuries: InjuryArea[],
  depth = 0,
  catalog: ExerciseMeta[] = EXERCISES
): ExerciseMeta | undefined {
  if (depth > 4) {
    return (
      catalog.find(
        (ex) => !ex.contraindications.some((c) => injuries.includes(c))
      ) ?? undefined
    );
  }
  if (exercise.safeAlternativeId) {
    const preferred = catalog.find((e) => e.id === exercise.safeAlternativeId);
    if (
      preferred &&
      !preferred.contraindications.some((c) => injuries.includes(c))
    ) {
      return preferred;
    }
    if (preferred) {
      return findSafeAlternative(preferred, injuries, depth + 1, catalog);
    }
  }
  const sameCategorySafe = catalog.find(
    (ex) =>
      ex.category === exercise.category &&
      !ex.contraindications.some((c) => injuries.includes(c))
  );
  if (sameCategorySafe) return sameCategorySafe;
  return (
    catalog.find(
      (ex) => !ex.contraindications.some((c) => injuries.includes(c))
    ) ?? undefined
  );
}

function adaptRepsForPhase(baseValue: string, phase: ProgressionPhase): string {
  if (phase === 'week_1_2') return `${baseValue} (3s tempo)`;
  if (phase === 'week_3_4') {
    if (baseValue.includes('reps')) return `${baseValue} (+1–2)`;
    return baseValue;
  }
  return baseValue;
}

function adaptExercise(
  rawId: string,
  phase: 'warmup' | 'main' | 'cooldown',
  injuries: InjuryArea[],
  level: TrainingLevel,
  progressionPhase: ProgressionPhase,
  catalog: ExerciseMeta[]
): ScheduledExercise | null {
  let effectiveId = rawId;
  if (
    phase === 'main' &&
    progressionPhase === 'week_5_plus' &&
    WEEK_5_UPGRADES[rawId]
  ) {
    effectiveId = WEEK_5_UPGRADES[rawId];
  }

  const original =
    catalog.find((e) => e.id === effectiveId) ??
    catalog.find((e) => !e.contraindications.some((c) => injuries.includes(c)));
  if (!original) return null;
  let candidate = original;
  let beginnerReplacement: ScheduledExercise['replacedFrom'];

  if (
    level === 'beginner' &&
    phase === 'main' &&
    original.level === 'advanced' &&
    original.safeAlternativeId
  ) {
    const easier = catalog.find((e) => e.id === original.safeAlternativeId);
    if (easier) {
      candidate = easier;
      beginnerReplacement = {
        id: original.id,
        injuryKeys: [],
        reasonType: 'beginner',
      };
    }
  }

  const matchingInjuries = candidate.contraindications.filter((area) =>
    injuries.includes(area)
  );

  if (matchingInjuries.length === 0) {
    return {
      exerciseId: candidate.id,
      category: candidate.category,
      repsOrSec: adaptRepsForPhase(
        candidate.defaultRepsValue,
        progressionPhase
      ),
      phase,
      replacedFrom: beginnerReplacement,
    };
  }

  const safe = findSafeAlternative(candidate, injuries, 0, catalog);
  if (!safe) return null;
  return {
    exerciseId: safe.id,
    category: safe.category,
    repsOrSec: adaptRepsForPhase(safe.defaultRepsValue, progressionPhase),
    phase,
    replacedFrom: {
      id: original.id,
      injuryKeys: matchingInjuries,
      reasonType: 'injury',
    },
  };
}

export function generateWeeklySchedule(
  profile: UserProfile,
  catalog: ExerciseMeta[] = EXERCISES
): ScheduledDay[] {
  return WEEK_BLUEPRINT.map((day, idx) => {
    const warmup = day.warmupIds
      .map((id) =>
        adaptExercise(
          id,
          'warmup',
          profile.injuries,
          profile.level,
          profile.progressionPhase,
          catalog
        )
      )
      .filter((e): e is ScheduledExercise => e !== null);
    const main = day.mainIds
      .map((id) =>
        adaptExercise(
          id,
          'main',
          profile.injuries,
          profile.level,
          profile.progressionPhase,
          catalog
        )
      )
      .filter((e): e is ScheduledExercise => e !== null);
    const cooldown = day.cooldownIds
      .map((id) =>
        adaptExercise(
          id,
          'cooldown',
          profile.injuries,
          profile.level,
          profile.progressionPhase,
          catalog
        )
      )
      .filter((e): e is ScheduledExercise => e !== null);

    const adaptationsCount = [...warmup, ...main, ...cooldown].filter((ex) =>
      Boolean(ex.replacedFrom)
    ).length;

    return {
      dayIndex: idx,
      dayKey: day.dayKey,
      mode: day.forceMode ?? profile.preferredMode,
      durationMin: 15,
      isRestDay: Boolean(day.isRestDay) || main.length === 0,
      warmup,
      main,
      cooldown,
      adaptationsCount,
    };
  });
}

export function countScheduleAdaptations(schedule: ScheduledDay[]): number {
  return schedule.reduce((sum, day) => sum + day.adaptationsCount, 0);
}

export function computeBmiValue(weightKg: number, heightCm: number): number {
  if (weightKg <= 0 || heightCm <= 0) return 0;
  const h = Math.max(120, heightCm) / 100;
  return Math.round((weightKg / (h * h)) * 10) / 10;
}

export function computeReadinessScore(profile: UserProfile): number {
  const bmi = computeBmiValue(profile.weightKg, profile.heightCm);
  const bmiPenalty = bmi < 18.5 || bmi > 30 ? 8 : bmi > 26 ? 4 : 0;
  const injPenalty = profile.injuries.length * 5;
  const repBonus = Math.min(
    18,
    Math.round(
      (profile.baseline.pushups / 30 +
        profile.baseline.squats / 50 +
        profile.baseline.plankSec / 90) *
        6
    )
  );
  const ageFactor = profile.age > 55 ? -4 : profile.age < 22 ? 2 : 0;
  return Math.max(
    52,
    Math.min(98, 78 + repBonus + ageFactor - bmiPenalty - injPenalty)
  );
}
