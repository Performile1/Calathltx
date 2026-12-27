import { MOTION_CONFIGS } from '../data/exerciseMotion';
import type { Pose } from '../data/exerciseMotion';

// Track a working joint, not a planted support joint. Angles use SVG coordinates.
const GUIDE_JOINTS: Record<string, keyof Pose> = {
  pushup_standard: 'shoulder',
  pushup_incline: 'shoulder',
  pushup_pike: 'shoulder',
  chair_dips: 'hip',
  diamond_pushup: 'shoulder',
  archer_pushup: 'shoulder',
  squat_bodyweight: 'hip',
  reverse_lunge: 'hip',
  bulgarian_split_squat: 'hip',
  glute_bridge: 'hip',
  single_leg_glute_bridge: 'hip',
  pistol_squat: 'hip',
  inverted_row: 'shoulder',
  prone_ytw: 'wristF',
  bird_dog: 'wristF',
  dead_bug: 'wristF',
  jumping_jacks: 'wristF',
  step_jacks: 'wristF',
  mountain_climbers: 'kneeF',
  burpees_controlled: 'hip',
  bear_crawl: 'kneeF',
  cossack_squat: 'hip',
  cat_cow: 'hip',
};

export function getIllustrationGuide(exerciseId: string) {
  const config = MOTION_CONFIGS[exerciseId] ?? MOTION_CONFIGS.squat_bodyweight;
  if (config.isometric) return { kind: 'hold' as const, angle: 0 };
  if (exerciseId === 'thoracic_rotation')
    return { kind: 'rotate' as const, angle: 0 };
  // Cat-cow is spinal flexion/extension, not hip translation.
  if (exerciseId === 'cat_cow') return { kind: 'spine' as const, angle: 90 };
  const joint = GUIDE_JOINTS[exerciseId] ?? 'hip';
  const [a, b] = config.poses.map((pose) => pose[joint]);
  return {
    kind: 'move' as const,
    angle: (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI,
  };
}

// Only reuse a crop when both the exercise and its endpoint match the supplied
// poster. Never relabel a squat as a lunge or use a dynamic pose for a hold.
const REFERENCE_ENDPOINTS: Record<string, 0 | 1 | 'hold'> = {
  pushup_standard: 0,
  squat_bodyweight: 1,
  reverse_lunge: 1,
  glute_bridge: 1,
  hollow_body_hold: 'hold',
  bird_dog: 1,
  jumping_jacks: 1,
};

export function getReferencePoseImage(exerciseId: string, endpoint: 0 | 1) {
  const reference = REFERENCE_ENDPOINTS[exerciseId];
  return reference === 'hold' || reference === endpoint
    ? `/exercise-reference/${exerciseId}.png`
    : undefined;
}
