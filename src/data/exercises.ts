import { ExerciseMeta } from '../types/calcomp';
import heroCalcompMorning from '../assets/images/hero_calcomp_morning_1798368513063.jpg';

import pushQ0 from '../assets/images/exercises/push_q0.jpg';
import pushQ1 from '../assets/images/exercises/push_q1.jpg';
import pushQ2 from '../assets/images/exercises/push_q2.jpg';
import pushQ3 from '../assets/images/exercises/push_q3.jpg';

import pullQ0 from '../assets/images/exercises/pull_q0.jpg';
import pullQ1 from '../assets/images/exercises/pull_q1.jpg';
import pullQ2 from '../assets/images/exercises/pull_q2.jpg';
import pullQ3 from '../assets/images/exercises/pull_q3.jpg';

import legsQ0 from '../assets/images/exercises/legs_q0.jpg';
import legsQ1 from '../assets/images/exercises/legs_q1.jpg';
import legsQ2 from '../assets/images/exercises/legs_q2.jpg';
import legsQ3 from '../assets/images/exercises/legs_q3.jpg';

import coreQ0 from '../assets/images/exercises/core_q0.jpg';
import coreQ1 from '../assets/images/exercises/core_q1.jpg';
import coreQ2 from '../assets/images/exercises/core_q2.jpg';
import coreQ3 from '../assets/images/exercises/core_q3.jpg';

import cardioQ0 from '../assets/images/exercises/cardio_q0.jpg';
import cardioQ1 from '../assets/images/exercises/cardio_q1.jpg';
import cardioQ2 from '../assets/images/exercises/cardio_q2.jpg';
import cardioQ3 from '../assets/images/exercises/cardio_q3.jpg';

import mobilityQ0 from '../assets/images/exercises/mobility_q0.jpg';
import mobilityQ1 from '../assets/images/exercises/mobility_q1.jpg';
import mobilityQ2 from '../assets/images/exercises/mobility_q2.jpg';
import mobilityQ3 from '../assets/images/exercises/mobility_q3.jpg';

import advancedQ0 from '../assets/images/exercises/advanced_q0.jpg';
import advancedQ1 from '../assets/images/exercises/advanced_q1.jpg';
import advancedQ2 from '../assets/images/exercises/advanced_q2.jpg';
import advancedQ3 from '../assets/images/exercises/advanced_q3.jpg';

export const HERO_IMAGE_URL: string = heroCalcompMorning;

export const EXERCISE_IMAGES = {
  pushQ0,
  pushQ1,
  pushQ2,
  pushQ3,
  pullQ0,
  pullQ1,
  pullQ2,
  pullQ3,
  legsQ0,
  legsQ1,
  legsQ2,
  legsQ3,
  coreQ0,
  coreQ1,
  coreQ2,
  coreQ3,
  cardioQ0,
  cardioQ1,
  cardioQ2,
  cardioQ3,
  mobilityQ0,
  mobilityQ1,
  mobilityQ2,
  mobilityQ3,
  advancedQ0,
  advancedQ1,
  advancedQ2,
  advancedQ3,
} as const;

export interface ExerciseVisualSpec {
  imageUrl: string;
  tempoLabel: string;
  cadenceSec: [number, number, number]; // [lower/in, hold, drive/return]
}

export const PUBLIC_PREVIEW_EXERCISE_IDS = [
  'pushup_incline',
  'squat_bodyweight',
  'hollow_body_hold',
  'step_jacks',
];

const VISUAL_MAP: Record<string, ExerciseVisualSpec> = {
  // PUSH
  pushup_standard: { imageUrl: pushQ0, tempoLabel: '3-1-1', cadenceSec: [3, 1, 1] },
  pushup_incline: { imageUrl: pushQ1, tempoLabel: '3-1-1', cadenceSec: [3, 1, 1] },
  pushup_pike: { imageUrl: pushQ2, tempoLabel: '3-1-1', cadenceSec: [3, 1, 1] },
  chair_dips: { imageUrl: pushQ3, tempoLabel: '3-0-1', cadenceSec: [3, 1, 1] },
  diamond_pushup: { imageUrl: pushQ0, tempoLabel: '3-1-2', cadenceSec: [3, 1, 2] },
  archer_pushup: { imageUrl: advancedQ0, tempoLabel: '3-1-2', cadenceSec: [3, 1, 2] },

  // LEGS
  squat_bodyweight: { imageUrl: legsQ0, tempoLabel: '3-1-1', cadenceSec: [3, 1, 1] },
  glute_bridge: { imageUrl: legsQ2, tempoLabel: '2-2-1', cadenceSec: [2, 2, 1] },
  reverse_lunge: { imageUrl: legsQ1, tempoLabel: '2-1-1', cadenceSec: [2, 1, 1] },
  single_leg_glute_bridge: { imageUrl: legsQ2, tempoLabel: '2-2-1', cadenceSec: [2, 2, 1] },
  bulgarian_split_squat: { imageUrl: legsQ1, tempoLabel: '3-1-1', cadenceSec: [3, 1, 1] },
  wall_sit: { imageUrl: legsQ3, tempoLabel: 'ISO', cadenceSec: [1, 4, 1] },
  pistol_squat: { imageUrl: advancedQ1, tempoLabel: '3-1-2', cadenceSec: [3, 1, 2] },

  // PULL
  inverted_row: { imageUrl: pullQ3, tempoLabel: '2-1-2', cadenceSec: [2, 1, 2] },
  prone_ytw: { imageUrl: pullQ2, tempoLabel: '2-2-2', cadenceSec: [2, 2, 2] },
  superman_hold: { imageUrl: pullQ0, tempoLabel: 'ISO', cadenceSec: [1, 3, 1] },

  // CORE
  hollow_body_hold: { imageUrl: coreQ0, tempoLabel: 'ISO', cadenceSec: [1, 4, 1] },
  side_plank: { imageUrl: coreQ3, tempoLabel: 'ISO', cadenceSec: [1, 4, 1] },
  bird_dog: { imageUrl: coreQ1, tempoLabel: '2-2-2', cadenceSec: [2, 2, 2] },
  tuck_l_sit: { imageUrl: advancedQ3, tempoLabel: 'ISO', cadenceSec: [1, 4, 1] },
  dead_bug: { imageUrl: coreQ2, tempoLabel: '2-1-2', cadenceSec: [2, 1, 2] },

  // CARDIO
  burpees_controlled: { imageUrl: cardioQ2, tempoLabel: '1-1-1', cadenceSec: [2, 1, 1] },
  mountain_climbers: { imageUrl: cardioQ3, tempoLabel: 'FLOW', cadenceSec: [1, 1, 1] },
  bear_crawl: { imageUrl: cardioQ3, tempoLabel: '2-0-2', cadenceSec: [2, 1, 2] },
  jumping_jacks: { imageUrl: cardioQ0, tempoLabel: 'FLOW', cadenceSec: [1, 1, 1] },
  step_jacks: { imageUrl: cardioQ1, tempoLabel: 'FLOW', cadenceSec: [1, 1, 1] },

  // MOBILITY & ADVANCED
  cossack_squat: { imageUrl: mobilityQ3, tempoLabel: '2-2-2', cadenceSec: [2, 2, 2] },
  wall_handstand: { imageUrl: advancedQ2, tempoLabel: 'ISO', cadenceSec: [1, 4, 1] },
  cat_cow: { imageUrl: mobilityQ0, tempoLabel: '3-1-3', cadenceSec: [3, 1, 3] },
  thoracic_rotation: { imageUrl: mobilityQ1, tempoLabel: '2-2-2', cadenceSec: [2, 2, 2] },
};

export function getExerciseVisual(id: string): ExerciseVisualSpec {
  return (
    VISUAL_MAP[id] ?? {
      imageUrl: pushQ0,
      tempoLabel: '3-1-1',
      cadenceSec: [3, 1, 1],
    }
  );
}

export const EXERCISES: ExerciseMeta[] = [
  // PUSH (6)
  {
    id: 'pushup_standard',
    category: 'push',
    level: 'intermediate',
    isPro: false,
    defaultRepsOrSecKey: 'reps',
    defaultRepsValue: '10–14 reps',
    targetSeconds: 40,
    contraindications: ['injury_wrist', 'injury_shoulder'],
    safeAlternativeId: 'pushup_incline',
  },
  {
    id: 'pushup_incline',
    category: 'push',
    level: 'beginner',
    isPro: false,
    defaultRepsOrSecKey: 'reps',
    defaultRepsValue: '10–15 reps',
    targetSeconds: 40,
    contraindications: [],
  },
  {
    id: 'pushup_pike',
    category: 'push',
    level: 'intermediate',
    isPro: false,
    defaultRepsOrSecKey: 'reps',
    defaultRepsValue: '6–10 reps',
    targetSeconds: 40,
    contraindications: ['injury_shoulder', 'injury_wrist', 'injury_neck'],
    safeAlternativeId: 'pushup_incline',
  },
  {
    id: 'chair_dips',
    category: 'push',
    level: 'beginner',
    isPro: false,
    defaultRepsOrSecKey: 'reps',
    defaultRepsValue: '8–12 reps',
    targetSeconds: 40,
    contraindications: ['injury_shoulder', 'injury_wrist'],
    safeAlternativeId: 'pushup_incline',
  },
  {
    id: 'diamond_pushup',
    category: 'push',
    level: 'advanced',
    isPro: true,
    defaultRepsOrSecKey: 'reps',
    defaultRepsValue: '6–12 reps',
    targetSeconds: 40,
    contraindications: ['injury_wrist', 'injury_shoulder'],
    safeAlternativeId: 'pushup_incline',
  },
  {
    id: 'archer_pushup',
    category: 'advanced',
    level: 'advanced',
    isPro: true,
    defaultRepsOrSecKey: 'reps',
    defaultRepsValue: '4–6 / side',
    targetSeconds: 40,
    contraindications: ['injury_wrist', 'injury_shoulder'],
    safeAlternativeId: 'pushup_incline',
  },

  // LEGS (7)
  {
    id: 'squat_bodyweight',
    category: 'legs',
    level: 'beginner',
    isPro: false,
    defaultRepsOrSecKey: 'reps',
    defaultRepsValue: '12–16 reps',
    targetSeconds: 40,
    contraindications: ['injury_knee'],
    safeAlternativeId: 'glute_bridge',
  },
  {
    id: 'glute_bridge',
    category: 'legs',
    level: 'beginner',
    isPro: false,
    defaultRepsOrSecKey: 'reps',
    defaultRepsValue: '12–15 reps',
    targetSeconds: 40,
    contraindications: [],
  },
  {
    id: 'reverse_lunge',
    category: 'legs',
    level: 'intermediate',
    isPro: false,
    defaultRepsOrSecKey: 'reps',
    defaultRepsValue: '8–10 / leg',
    targetSeconds: 40,
    contraindications: ['injury_knee'],
    safeAlternativeId: 'glute_bridge',
  },
  {
    id: 'single_leg_glute_bridge',
    category: 'legs',
    level: 'intermediate',
    isPro: false,
    defaultRepsOrSecKey: 'reps',
    defaultRepsValue: '8–10 / leg',
    targetSeconds: 40,
    contraindications: [],
  },
  {
    id: 'bulgarian_split_squat',
    category: 'legs',
    level: 'advanced',
    isPro: true,
    defaultRepsOrSecKey: 'reps',
    defaultRepsValue: '8 / leg',
    targetSeconds: 40,
    contraindications: ['injury_knee'],
    safeAlternativeId: 'single_leg_glute_bridge',
  },
  {
    id: 'wall_sit',
    category: 'legs',
    level: 'beginner',
    isPro: false,
    defaultRepsOrSecKey: 'sec',
    defaultRepsValue: '40 sec',
    targetSeconds: 40,
    contraindications: ['injury_knee'],
    safeAlternativeId: 'glute_bridge',
  },
  {
    id: 'pistol_squat',
    category: 'advanced',
    level: 'advanced',
    isPro: true,
    defaultRepsOrSecKey: 'reps',
    defaultRepsValue: '3–5 / leg',
    targetSeconds: 40,
    contraindications: ['injury_knee', 'injury_lower_back'],
    safeAlternativeId: 'single_leg_glute_bridge',
  },

  // PULL / BACK (3)
  {
    id: 'inverted_row',
    category: 'pull',
    level: 'intermediate',
    isPro: false,
    defaultRepsOrSecKey: 'reps',
    defaultRepsValue: '8–12 reps',
    targetSeconds: 40,
    contraindications: ['injury_lower_back'],
    safeAlternativeId: 'prone_ytw',
  },
  {
    id: 'prone_ytw',
    category: 'pull',
    level: 'beginner',
    isPro: false,
    defaultRepsOrSecKey: 'sec',
    defaultRepsValue: '40 sec',
    targetSeconds: 40,
    contraindications: [],
  },
  {
    id: 'superman_hold',
    category: 'pull',
    level: 'intermediate',
    isPro: true,
    defaultRepsOrSecKey: 'sec',
    defaultRepsValue: '35–40 sec',
    targetSeconds: 40,
    contraindications: ['injury_lower_back', 'injury_neck'],
    safeAlternativeId: 'prone_ytw',
  },

  // CORE & STABILITY (5)
  {
    id: 'hollow_body_hold',
    category: 'core',
    level: 'intermediate',
    isPro: false,
    defaultRepsOrSecKey: 'sec',
    defaultRepsValue: '30–40 sec',
    targetSeconds: 40,
    contraindications: ['injury_lower_back', 'injury_neck'],
    safeAlternativeId: 'dead_bug',
  },
  {
    id: 'side_plank',
    category: 'core',
    level: 'intermediate',
    isPro: true,
    defaultRepsOrSecKey: 'sec',
    defaultRepsValue: '20 sec / side',
    targetSeconds: 40,
    contraindications: ['injury_shoulder'],
    safeAlternativeId: 'dead_bug',
  },
  {
    id: 'bird_dog',
    category: 'core',
    level: 'beginner',
    isPro: false,
    defaultRepsOrSecKey: 'sec',
    defaultRepsValue: '40 sec',
    targetSeconds: 40,
    contraindications: ['injury_wrist'],
    safeAlternativeId: 'dead_bug',
  },
  {
    id: 'tuck_l_sit',
    category: 'advanced',
    level: 'advanced',
    isPro: true,
    defaultRepsOrSecKey: 'sec',
    defaultRepsValue: '15–25 sec',
    targetSeconds: 40,
    contraindications: ['injury_wrist', 'injury_shoulder', 'injury_lower_back'],
    safeAlternativeId: 'dead_bug',
  },
  {
    id: 'dead_bug',
    category: 'core',
    level: 'beginner',
    isPro: false,
    defaultRepsOrSecKey: 'sec',
    defaultRepsValue: '40 sec',
    targetSeconds: 40,
    contraindications: [],
  },

  // CARDIO (5)
  {
    id: 'burpees_controlled',
    category: 'cardio',
    level: 'intermediate',
    isPro: true,
    defaultRepsOrSecKey: 'reps',
    defaultRepsValue: '6–10 reps',
    targetSeconds: 40,
    contraindications: ['injury_knee', 'injury_wrist', 'injury_lower_back'],
    safeAlternativeId: 'step_jacks',
  },
  {
    id: 'mountain_climbers',
    category: 'cardio',
    level: 'intermediate',
    isPro: false,
    defaultRepsOrSecKey: 'sec',
    defaultRepsValue: '40 sec',
    targetSeconds: 40,
    contraindications: ['injury_wrist', 'injury_shoulder', 'injury_lower_back'],
    safeAlternativeId: 'step_jacks',
  },
  {
    id: 'bear_crawl',
    category: 'cardio',
    level: 'intermediate',
    isPro: true,
    defaultRepsOrSecKey: 'sec',
    defaultRepsValue: '40 sec',
    targetSeconds: 40,
    contraindications: ['injury_wrist', 'injury_knee', 'injury_shoulder'],
    safeAlternativeId: 'dead_bug',
  },
  {
    id: 'jumping_jacks',
    category: 'cardio',
    level: 'beginner',
    isPro: true,
    defaultRepsOrSecKey: 'sec',
    defaultRepsValue: '40 sec',
    targetSeconds: 40,
    contraindications: ['injury_knee', 'injury_shoulder'],
    safeAlternativeId: 'step_jacks',
  },
  {
    id: 'step_jacks',
    category: 'cardio',
    level: 'beginner',
    isPro: false,
    defaultRepsOrSecKey: 'sec',
    defaultRepsValue: '40 sec',
    targetSeconds: 40,
    contraindications: [],
  },

  // MOBILITY & ADVANCED (4)
  {
    id: 'cossack_squat',
    category: 'mobility',
    level: 'advanced',
    isPro: true,
    defaultRepsOrSecKey: 'reps',
    defaultRepsValue: '6 / side',
    targetSeconds: 40,
    contraindications: ['injury_knee'],
    safeAlternativeId: 'thoracic_rotation',
  },
  {
    id: 'wall_handstand',
    category: 'advanced',
    level: 'advanced',
    isPro: true,
    defaultRepsOrSecKey: 'sec',
    defaultRepsValue: '20–30 sec',
    targetSeconds: 40,
    contraindications: ['injury_wrist', 'injury_shoulder', 'injury_neck'],
    safeAlternativeId: 'pushup_incline',
  },
  {
    id: 'cat_cow',
    category: 'mobility',
    level: 'beginner',
    isPro: true,
    defaultRepsOrSecKey: 'sec',
    defaultRepsValue: '45 sec',
    targetSeconds: 45,
    contraindications: ['injury_wrist', 'injury_neck'],
    safeAlternativeId: 'thoracic_rotation',
  },
  {
    id: 'thoracic_rotation',
    category: 'mobility',
    level: 'beginner',
    isPro: false,
    defaultRepsOrSecKey: 'sec',
    defaultRepsValue: '45 sec',
    targetSeconds: 45,
    contraindications: [],
  },
];

export function getExerciseMetaById(id: string): ExerciseMeta | undefined {
  return EXERCISES.find((ex) => ex.id === id);
}
