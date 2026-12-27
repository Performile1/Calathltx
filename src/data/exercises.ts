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

export { PUBLIC_PREVIEW_EXERCISE_IDS } from './exerciseCatalog';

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


export { EXERCISES, getExerciseMetaById } from './exerciseCatalog';
