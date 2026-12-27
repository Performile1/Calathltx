import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Pt,
  buildHandPath,
  buildHeadAndHair,
  buildMotionTrail,
  buildShortsLegPath,
  buildSneakerPaths,
  buildTaperedLimb,
  buildTorsoPaths,
  lerp,
  lerpPt,
} from './anatomyRenderer';

interface Pose {
  head: Pt;
  neck: Pt;
  shoulder: Pt;
  hip: Pt;
  elbowF: Pt;
  wristF: Pt;
  elbowB: Pt;
  wristB: Pt;
  kneeF: Pt;
  ankleF: Pt;
  kneeB: Pt;
  ankleB: Pt;
}

type PropType = 'floor' | 'bench' | 'chair' | 'table' | 'wall' | 'mat' | 'none';
type TorsoMode = 'upright' | 'prone' | 'supine';
type GuideJoint = 'hip' | 'shoulder' | 'wristF' | 'ankleF' | 'none';

interface AnatomyMeta {
  facing: 1 | -1;
  torsoMode: TorsoMode;
  plantedHands: boolean;
  guideJoint: GuideJoint;
  trailOffset?: number;
}

interface MotionConfig {
  prop: PropType;
  poses: [Pose, Pose]; // [start/top, bottom/peak]
  frontView?: boolean;
  /** Default full cycle duration in seconds */
  cycleSec: number;
  /** Extra slight sway/breathing for isometric holds */
  isometric?: boolean;
}

const ANATOMY_META: Record<string, AnatomyMeta> = {
  pushup_standard: { facing: 1, torsoMode: 'prone', plantedHands: true, guideJoint: 'shoulder', trailOffset: -10 },
  pushup_incline: { facing: -1, torsoMode: 'prone', plantedHands: true, guideJoint: 'shoulder', trailOffset: 10 },
  pushup_pike: { facing: 1, torsoMode: 'prone', plantedHands: true, guideJoint: 'shoulder', trailOffset: -12 },
  chair_dips: { facing: 1, torsoMode: 'upright', plantedHands: true, guideJoint: 'hip', trailOffset: 10 },
  diamond_pushup: { facing: 1, torsoMode: 'prone', plantedHands: true, guideJoint: 'shoulder', trailOffset: -10 },
  archer_pushup: { facing: 1, torsoMode: 'prone', plantedHands: true, guideJoint: 'shoulder', trailOffset: -10 },
  squat_bodyweight: { facing: 1, torsoMode: 'upright', plantedHands: false, guideJoint: 'hip', trailOffset: -12 },
  reverse_lunge: { facing: 1, torsoMode: 'upright', plantedHands: false, guideJoint: 'hip', trailOffset: 10 },
  bulgarian_split_squat: { facing: 1, torsoMode: 'upright', plantedHands: false, guideJoint: 'hip', trailOffset: 8 },
  glute_bridge: { facing: 1, torsoMode: 'supine', plantedHands: true, guideJoint: 'hip', trailOffset: -12 },
  single_leg_glute_bridge: { facing: 1, torsoMode: 'supine', plantedHands: true, guideJoint: 'hip', trailOffset: -12 },
  wall_sit: { facing: 1, torsoMode: 'upright', plantedHands: false, guideJoint: 'none' },
  pistol_squat: { facing: 1, torsoMode: 'upright', plantedHands: false, guideJoint: 'hip', trailOffset: -12 },
  inverted_row: { facing: 1, torsoMode: 'supine', plantedHands: true, guideJoint: 'shoulder', trailOffset: 10 },
  prone_ytw: { facing: 1, torsoMode: 'prone', plantedHands: false, guideJoint: 'wristF', trailOffset: -14 },
  superman_hold: { facing: 1, torsoMode: 'prone', plantedHands: false, guideJoint: 'none' },
  hollow_body_hold: { facing: 1, torsoMode: 'supine', plantedHands: false, guideJoint: 'none' },
  side_plank: { facing: 1, torsoMode: 'upright', plantedHands: true, guideJoint: 'none' },
  bird_dog: { facing: 1, torsoMode: 'prone', plantedHands: true, guideJoint: 'wristF', trailOffset: -12 },
  dead_bug: { facing: 1, torsoMode: 'supine', plantedHands: false, guideJoint: 'wristF', trailOffset: -14 },
  tuck_l_sit: { facing: 1, torsoMode: 'upright', plantedHands: true, guideJoint: 'none' },
  jumping_jacks: { facing: 1, torsoMode: 'upright', plantedHands: false, guideJoint: 'wristF', trailOffset: -14 },
  step_jacks: { facing: 1, torsoMode: 'upright', plantedHands: false, guideJoint: 'wristF', trailOffset: -14 },
  mountain_climbers: { facing: 1, torsoMode: 'prone', plantedHands: true, guideJoint: 'none' },
  burpees_controlled: { facing: 1, torsoMode: 'prone', plantedHands: true, guideJoint: 'hip', trailOffset: -16 },
  bear_crawl: { facing: 1, torsoMode: 'prone', plantedHands: true, guideJoint: 'none' },
  cossack_squat: { facing: 1, torsoMode: 'upright', plantedHands: false, guideJoint: 'hip', trailOffset: 10 },
  wall_handstand: { facing: 1, torsoMode: 'prone', plantedHands: true, guideJoint: 'none' },
  cat_cow: { facing: 1, torsoMode: 'prone', plantedHands: true, guideJoint: 'none' },
  thoracic_rotation: { facing: 1, torsoMode: 'upright', plantedHands: true, guideJoint: 'wristF', trailOffset: -10 },
};

const DEFAULT_META: AnatomyMeta = {
  facing: 1,
  torsoMode: 'upright',
  plantedHands: false,
  guideJoint: 'hip',
};

function lerpPose(a: Pose, b: Pose, t: number): Pose {
  return {
    head: lerpPt(a.head, b.head, t),
    neck: lerpPt(a.neck, b.neck, t),
    shoulder: lerpPt(a.shoulder, b.shoulder, t),
    hip: lerpPt(a.hip, b.hip, t),
    elbowF: lerpPt(a.elbowF, b.elbowF, t),
    wristF: lerpPt(a.wristF, b.wristF, t),
    elbowB: lerpPt(a.elbowB, b.elbowB, t),
    wristB: lerpPt(a.wristB, b.wristB, t),
    kneeF: lerpPt(a.kneeF, b.kneeF, t),
    ankleF: lerpPt(a.ankleF, b.ankleF, t),
    kneeB: lerpPt(a.kneeB, b.kneeB, t),
    ankleB: lerpPt(a.ankleB, b.ankleB, t),
  };
}

function easeInOutSine(x: number): number {
  return -(Math.cos(Math.PI * x) - 1) / 2;
}

// ViewBox is 320 x 240; ground line is at y = 198
const MOTION_CONFIGS: Record<string, MotionConfig> = {
  // ---- PUSH ----
  pushup_standard: {
    prop: 'floor',
    cycleSec: 2.8,
    poses: [
      {
        head: [232, 128],
        neck: [218, 134],
        shoulder: [210, 140],
        hip: [132, 160],
        elbowF: [210, 169],
        wristF: [210, 196],
        elbowB: [216, 168],
        wristB: [216, 196],
        kneeF: [92, 174],
        ankleF: [56, 188],
        kneeB: [96, 176],
        ankleB: [60, 190],
      },
      {
        head: [234, 158],
        neck: [220, 163],
        shoulder: [210, 169],
        hip: [132, 178],
        elbowF: [192, 164],
        wristF: [210, 196],
        elbowB: [198, 162],
        wristB: [216, 196],
        kneeF: [92, 184],
        ankleF: [56, 190],
        kneeB: [96, 185],
        ankleB: [60, 191],
      },
    ],
  },
  pushup_incline: {
    prop: 'bench',
    cycleSec: 2.8,
    poses: [
      {
        head: [104, 82],
        neck: [116, 92],
        shoulder: [122, 100],
        hip: [186, 144],
        elbowF: [106, 122],
        wristF: [96, 146],
        elbowB: [112, 120],
        wristB: [102, 146],
        kneeF: [220, 168],
        ankleF: [252, 192],
        kneeB: [226, 168],
        ankleB: [258, 192],
      },
      {
        head: [88, 112],
        neck: [102, 120],
        shoulder: [108, 127],
        hip: [182, 156],
        elbowF: [124, 122],
        wristF: [96, 146],
        elbowB: [130, 120],
        wristB: [102, 146],
        kneeF: [218, 174],
        ankleF: [252, 192],
        kneeB: [224, 174],
        ankleB: [258, 192],
      },
    ],
  },
  pushup_pike: {
    prop: 'floor',
    cycleSec: 3.0,
    poses: [
      {
        head: [204, 134],
        neck: [194, 124],
        shoulder: [184, 118],
        hip: [142, 68],
        elbowF: [198, 156],
        wristF: [204, 196],
        elbowB: [204, 154],
        wristB: [210, 196],
        kneeF: [106, 130],
        ankleF: [76, 194],
        kneeB: [110, 132],
        ankleB: [82, 194],
      },
      {
        head: [220, 178],
        neck: [206, 160],
        shoulder: [192, 152],
        hip: [144, 76],
        elbowF: [180, 170],
        wristF: [204, 196],
        elbowB: [186, 168],
        wristB: [210, 196],
        kneeF: [106, 134],
        ankleF: [76, 194],
        kneeB: [110, 136],
        ankleB: [82, 194],
      },
    ],
  },
  chair_dips: {
    prop: 'chair',
    cycleSec: 2.8,
    poses: [
      {
        head: [144, 78],
        neck: [142, 92],
        shoulder: [138, 102],
        hip: [144, 150],
        elbowF: [120, 124],
        wristF: [110, 146],
        elbowB: [124, 122],
        wristB: [114, 146],
        kneeF: [192, 152],
        ankleF: [238, 192],
        kneeB: [198, 154],
        ankleB: [244, 192],
      },
      {
        head: [146, 104],
        neck: [144, 118],
        shoulder: [140, 128],
        hip: [148, 178],
        elbowF: [104, 134],
        wristF: [110, 146],
        elbowB: [108, 132],
        wristB: [114, 146],
        kneeF: [194, 166],
        ankleF: [238, 192],
        kneeB: [200, 168],
        ankleB: [244, 192],
      },
    ],
  },
  diamond_pushup: {
    prop: 'floor',
    cycleSec: 3.0,
    poses: [
      {
        head: [232, 128],
        neck: [218, 134],
        shoulder: [210, 140],
        hip: [132, 160],
        elbowF: [210, 169],
        wristF: [210, 196],
        elbowB: [212, 169],
        wristB: [212, 196],
        kneeF: [92, 174],
        ankleF: [56, 188],
        kneeB: [96, 176],
        ankleB: [60, 190],
      },
      {
        head: [234, 162],
        neck: [220, 166],
        shoulder: [210, 172],
        hip: [132, 180],
        elbowF: [194, 160],
        wristF: [210, 196],
        elbowB: [198, 158],
        wristB: [212, 196],
        kneeF: [92, 185],
        ankleF: [56, 190],
        kneeB: [96, 186],
        ankleB: [60, 191],
      },
    ],
  },
  archer_pushup: {
    prop: 'floor',
    cycleSec: 3.2,
    poses: [
      {
        head: [232, 128],
        neck: [218, 134],
        shoulder: [210, 140],
        hip: [132, 160],
        elbowF: [210, 169],
        wristF: [210, 196],
        elbowB: [224, 174],
        wristB: [238, 196],
        kneeF: [92, 174],
        ankleF: [56, 188],
        kneeB: [96, 176],
        ankleB: [60, 190],
      },
      {
        head: [228, 162],
        neck: [214, 167],
        shoulder: [204, 172],
        hip: [132, 180],
        elbowF: [188, 158],
        wristF: [204, 196],
        elbowB: [234, 184],
        wristB: [264, 196],
        kneeF: [92, 185],
        ankleF: [56, 190],
        kneeB: [96, 186],
        ankleB: [60, 191],
      },
    ],
  },

  // ---- LEGS ----
  squat_bodyweight: {
    prop: 'floor',
    cycleSec: 2.8,
    poses: [
      {
        head: [160, 48],
        neck: [158, 62],
        shoulder: [156, 74],
        hip: [154, 118],
        elbowF: [170, 96],
        wristF: [182, 114],
        elbowB: [150, 96],
        wristB: [156, 114],
        kneeF: [162, 156],
        ankleF: [158, 194],
        kneeB: [152, 156],
        ankleB: [148, 194],
      },
      {
        head: [170, 82],
        neck: [164, 96],
        shoulder: [158, 108],
        hip: [122, 148],
        elbowF: [192, 108],
        wristF: [226, 108],
        elbowB: [188, 106],
        wristB: [222, 106],
        kneeF: [176, 148],
        ankleF: [160, 194],
        kneeB: [166, 148],
        ankleB: [150, 194],
      },
    ],
  },
  reverse_lunge: {
    prop: 'floor',
    cycleSec: 2.8,
    poses: [
      {
        head: [162, 48],
        neck: [160, 62],
        shoulder: [158, 74],
        hip: [156, 118],
        elbowF: [164, 96],
        wristF: [168, 116],
        elbowB: [152, 96],
        wristB: [148, 116],
        kneeF: [162, 156],
        ankleF: [160, 194],
        kneeB: [152, 156],
        ankleB: [150, 194],
      },
      {
        head: [168, 76],
        neck: [166, 90],
        shoulder: [164, 102],
        hip: [160, 144],
        elbowF: [172, 124],
        wristF: [182, 134],
        elbowB: [156, 124],
        wristB: [148, 134],
        kneeF: [204, 148],
        ankleF: [204, 194],
        kneeB: [126, 186],
        ankleB: [90, 190],
      },
    ],
  },
  bulgarian_split_squat: {
    prop: 'bench',
    cycleSec: 3.0,
    poses: [
      {
        head: [190, 56],
        neck: [188, 70],
        shoulder: [186, 82],
        hip: [182, 124],
        elbowF: [194, 106],
        wristF: [200, 124],
        elbowB: [180, 106],
        wristB: [176, 124],
        kneeF: [210, 156],
        ankleF: [214, 194],
        kneeB: [150, 158],
        ankleB: [108, 146],
      },
      {
        head: [194, 82],
        neck: [192, 96],
        shoulder: [190, 108],
        hip: [184, 148],
        elbowF: [200, 128],
        wristF: [208, 142],
        elbowB: [182, 128],
        wristB: [178, 142],
        kneeF: [224, 152],
        ankleF: [216, 194],
        kneeB: [150, 184],
        ankleB: [108, 146],
      },
    ],
  },
  glute_bridge: {
    prop: 'mat',
    cycleSec: 2.8,
    poses: [
      {
        head: [78, 184],
        neck: [96, 188],
        shoulder: [108, 190],
        hip: [172, 192],
        elbowF: [132, 192],
        wristF: [164, 194],
        elbowB: [136, 190],
        wristB: [168, 194],
        kneeF: [204, 146],
        ankleF: [232, 192],
        kneeB: [210, 148],
        ankleB: [238, 192],
      },
      {
        head: [78, 184],
        neck: [96, 184],
        shoulder: [108, 186],
        hip: [164, 144],
        elbowF: [134, 192],
        wristF: [168, 194],
        elbowB: [138, 190],
        wristB: [172, 194],
        kneeF: [208, 134],
        ankleF: [232, 192],
        kneeB: [214, 136],
        ankleB: [238, 192],
      },
    ],
  },
  single_leg_glute_bridge: {
    prop: 'mat',
    cycleSec: 2.8,
    poses: [
      {
        head: [78, 184],
        neck: [96, 188],
        shoulder: [108, 190],
        hip: [172, 192],
        elbowF: [132, 192],
        wristF: [164, 194],
        elbowB: [136, 190],
        wristB: [168, 194],
        kneeF: [204, 146],
        ankleF: [232, 192],
        kneeB: [198, 152],
        ankleB: [222, 118],
      },
      {
        head: [78, 184],
        neck: [96, 184],
        shoulder: [108, 186],
        hip: [164, 144],
        elbowF: [134, 192],
        wristF: [168, 194],
        elbowB: [138, 190],
        wristB: [172, 194],
        kneeF: [208, 134],
        ankleF: [232, 192],
        kneeB: [196, 108],
        ankleB: [222, 72],
      },
    ],
  },
  wall_sit: {
    prop: 'wall',
    cycleSec: 3.4,
    isometric: true,
    poses: [
      {
        head: [118, 86],
        neck: [114, 100],
        shoulder: [112, 112],
        hip: [112, 154],
        elbowF: [112, 134],
        wristF: [112, 154],
        elbowB: [116, 134],
        wristB: [120, 152],
        kneeF: [160, 154],
        ankleF: [162, 194],
        kneeB: [166, 156],
        ankleB: [168, 194],
      },
      {
        head: [118, 88],
        neck: [114, 102],
        shoulder: [112, 114],
        hip: [112, 156],
        elbowF: [114, 134],
        wristF: [116, 154],
        elbowB: [118, 134],
        wristB: [122, 152],
        kneeF: [160, 154],
        ankleF: [162, 194],
        kneeB: [166, 156],
        ankleB: [168, 194],
      },
    ],
  },
  pistol_squat: {
    prop: 'floor',
    cycleSec: 3.4,
    poses: [
      {
        head: [152, 48],
        neck: [150, 62],
        shoulder: [148, 74],
        hip: [146, 118],
        elbowF: [176, 86],
        wristF: [204, 88],
        elbowB: [172, 84],
        wristB: [200, 86],
        kneeF: [154, 156],
        ankleF: [152, 194],
        kneeB: [182, 130],
        ankleB: [216, 138],
      },
      {
        head: [144, 84],
        neck: [138, 98],
        shoulder: [134, 110],
        hip: [126, 156],
        elbowF: [174, 110],
        wristF: [212, 108],
        elbowB: [170, 108],
        wristB: [208, 106],
        kneeF: [170, 152],
        ankleF: [152, 194],
        kneeB: [178, 148],
        ankleB: [226, 140],
      },
    ],
  },

  // ---- PULL ----
  inverted_row: {
    prop: 'table',
    cycleSec: 2.8,
    poses: [
      {
        head: [110, 144],
        neck: [122, 148],
        shoulder: [132, 152],
        hip: [188, 170],
        elbowF: [132, 118],
        wristF: [132, 88],
        elbowB: [136, 120],
        wristB: [136, 88],
        kneeF: [226, 182],
        ankleF: [262, 194],
        kneeB: [230, 183],
        ankleB: [266, 194],
      },
      {
        head: [108, 102],
        neck: [120, 108],
        shoulder: [132, 112],
        hip: [188, 148],
        elbowF: [118, 124],
        wristF: [132, 88],
        elbowB: [124, 122],
        wristB: [136, 88],
        kneeF: [226, 170],
        ankleF: [262, 194],
        kneeB: [230, 172],
        ankleB: [266, 194],
      },
    ],
  },
  prone_ytw: {
    prop: 'mat',
    cycleSec: 3.0,
    poses: [
      {
        head: [218, 180],
        neck: [204, 186],
        shoulder: [192, 188],
        hip: [130, 190],
        elbowF: [220, 188],
        wristF: [248, 190],
        elbowB: [224, 186],
        wristB: [252, 188],
        kneeF: [92, 192],
        ankleF: [56, 192],
        kneeB: [96, 193],
        ankleB: [60, 193],
      },
      {
        head: [218, 162],
        neck: [204, 172],
        shoulder: [192, 176],
        hip: [130, 190],
        elbowF: [176, 152],
        wristF: [162, 134],
        elbowB: [182, 150],
        wristB: [170, 132],
        kneeF: [92, 192],
        ankleF: [56, 192],
        kneeB: [96, 193],
        ankleB: [60, 193],
      },
    ],
  },
  superman_hold: {
    prop: 'mat',
    cycleSec: 3.0,
    isometric: true,
    poses: [
      {
        head: [212, 176],
        neck: [198, 182],
        shoulder: [188, 186],
        hip: [132, 190],
        elbowF: [216, 182],
        wristF: [248, 182],
        elbowB: [220, 180],
        wristB: [252, 180],
        kneeF: [94, 188],
        ankleF: [60, 186],
        kneeB: [98, 189],
        ankleB: [64, 187],
      },
      {
        head: [214, 156],
        neck: [200, 166],
        shoulder: [188, 172],
        hip: [134, 190],
        elbowF: [216, 158],
        wristF: [248, 146],
        elbowB: [220, 156],
        wristB: [252, 144],
        kneeF: [94, 174],
        ankleF: [60, 158],
        kneeB: [98, 176],
        ankleB: [64, 160],
      },
    ],
  },

  // ---- CORE ----
  hollow_body_hold: {
    prop: 'mat',
    cycleSec: 3.2,
    isometric: true,
    poses: [
      {
        head: [98, 160],
        neck: [110, 172],
        shoulder: [122, 180],
        hip: [164, 190],
        elbowF: [92, 160],
        wristF: [64, 144],
        elbowB: [96, 158],
        wristB: [68, 142],
        kneeF: [206, 174],
        ankleF: [248, 152],
        kneeB: [210, 176],
        ankleB: [252, 154],
      },
      {
        head: [104, 150],
        neck: [114, 164],
        shoulder: [124, 174],
        hip: [164, 188],
        elbowF: [96, 150],
        wristF: [70, 132],
        elbowB: [100, 148],
        wristB: [74, 130],
        kneeF: [206, 166],
        ankleF: [246, 140],
        kneeB: [210, 168],
        ankleB: [250, 142],
      },
    ],
  },
  side_plank: {
    prop: 'mat',
    cycleSec: 3.2,
    isometric: true,
    poses: [
      {
        head: [102, 114],
        neck: [116, 122],
        shoulder: [124, 130],
        hip: [180, 156],
        elbowF: [120, 164],
        wristF: [120, 190],
        elbowB: [148, 134],
        wristB: [176, 148],
        kneeF: [218, 172],
        ankleF: [252, 190],
        kneeB: [222, 176],
        ankleB: [256, 192],
      },
      {
        head: [102, 108],
        neck: [116, 116],
        shoulder: [124, 124],
        hip: [180, 146],
        elbowF: [120, 160],
        wristF: [120, 190],
        elbowB: [148, 126],
        wristB: [176, 138],
        kneeF: [218, 166],
        ankleF: [252, 190],
        kneeB: [222, 170],
        ankleB: [256, 192],
      },
    ],
  },
  bird_dog: {
    prop: 'mat',
    cycleSec: 3.0,
    poses: [
      {
        head: [216, 118],
        neck: [204, 126],
        shoulder: [194, 134],
        hip: [130, 136],
        elbowF: [194, 164],
        wristF: [194, 194],
        elbowB: [188, 164],
        wristB: [188, 194],
        kneeF: [130, 192],
        ankleF: [98, 192],
        kneeB: [122, 192],
        ankleB: [90, 192],
      },
      {
        head: [218, 116],
        neck: [204, 124],
        shoulder: [194, 132],
        hip: [130, 134],
        elbowF: [228, 128],
        wristF: [262, 126],
        elbowB: [190, 164],
        wristB: [190, 194],
        kneeF: [92, 134],
        ankleF: [56, 132],
        kneeB: [126, 192],
        ankleB: [94, 192],
      },
    ],
  },
  dead_bug: {
    prop: 'mat',
    cycleSec: 3.0,
    poses: [
      {
        head: [86, 178],
        neck: [102, 184],
        shoulder: [112, 188],
        hip: [168, 190],
        elbowF: [114, 154],
        wristF: [114, 120],
        elbowB: [120, 154],
        wristB: [120, 120],
        kneeF: [168, 146],
        ankleF: [208, 146],
        kneeB: [176, 146],
        ankleB: [216, 146],
      },
      {
        head: [86, 178],
        neck: [102, 184],
        shoulder: [112, 188],
        hip: [168, 190],
        elbowF: [80, 178],
        wristF: [48, 174],
        elbowB: [120, 154],
        wristB: [120, 120],
        kneeF: [208, 176],
        ankleF: [248, 174],
        kneeB: [176, 146],
        ankleB: [216, 146],
      },
    ],
  },
  tuck_l_sit: {
    prop: 'floor',
    cycleSec: 3.2,
    isometric: true,
    poses: [
      {
        head: [158, 86],
        neck: [156, 100],
        shoulder: [154, 112],
        hip: [150, 156],
        elbowF: [154, 154],
        wristF: [154, 194],
        elbowB: [148, 154],
        wristB: [148, 194],
        kneeF: [194, 128],
        ankleF: [212, 160],
        kneeB: [198, 132],
        ankleB: [216, 162],
      },
      {
        head: [158, 82],
        neck: [156, 96],
        shoulder: [154, 108],
        hip: [150, 150],
        elbowF: [154, 150],
        wristF: [154, 194],
        elbowB: [148, 150],
        wristB: [148, 194],
        kneeF: [196, 118],
        ankleF: [214, 152],
        kneeB: [200, 122],
        ankleB: [218, 154],
      },
    ],
  },

  // ---- CARDIO ----
  jumping_jacks: {
    prop: 'floor',
    frontView: true,
    cycleSec: 1.4,
    poses: [
      {
        head: [160, 52],
        neck: [160, 66],
        shoulder: [160, 78],
        hip: [160, 124],
        elbowF: [142, 104],
        wristF: [138, 128],
        elbowB: [178, 104],
        wristB: [182, 128],
        kneeF: [152, 158],
        ankleF: [152, 194],
        kneeB: [168, 158],
        ankleB: [168, 194],
      },
      {
        head: [160, 44],
        neck: [160, 58],
        shoulder: [160, 70],
        hip: [160, 116],
        elbowF: [128, 56],
        wristF: [142, 26],
        elbowB: [192, 56],
        wristB: [178, 26],
        kneeF: [138, 154],
        ankleF: [124, 190],
        kneeB: [182, 154],
        ankleB: [196, 190],
      },
    ],
  },
  step_jacks: {
    prop: 'floor',
    frontView: true,
    cycleSec: 2.0,
    poses: [
      {
        head: [160, 52],
        neck: [160, 66],
        shoulder: [160, 78],
        hip: [160, 124],
        elbowF: [142, 104],
        wristF: [138, 128],
        elbowB: [178, 104],
        wristB: [182, 128],
        kneeF: [152, 158],
        ankleF: [152, 194],
        kneeB: [168, 158],
        ankleB: [168, 194],
      },
      {
        head: [166, 52],
        neck: [166, 66],
        shoulder: [166, 78],
        hip: [166, 124],
        elbowF: [132, 60],
        wristF: [146, 30],
        elbowB: [200, 60],
        wristB: [186, 30],
        kneeF: [152, 158],
        ankleF: [152, 194],
        kneeB: [192, 158],
        ankleB: [208, 194],
      },
    ],
  },
  mountain_climbers: {
    prop: 'floor',
    cycleSec: 1.5,
    poses: [
      {
        head: [228, 126],
        neck: [216, 134],
        shoulder: [208, 140],
        hip: [132, 156],
        elbowF: [208, 168],
        wristF: [208, 196],
        elbowB: [214, 168],
        wristB: [214, 196],
        kneeF: [170, 168],
        ankleF: [148, 186],
        kneeB: [92, 174],
        ankleB: [56, 192],
      },
      {
        head: [228, 126],
        neck: [216, 134],
        shoulder: [208, 140],
        hip: [132, 156],
        elbowF: [208, 168],
        wristF: [208, 196],
        elbowB: [214, 168],
        wristB: [214, 196],
        kneeF: [92, 174],
        ankleF: [56, 192],
        kneeB: [170, 168],
        ankleB: [148, 186],
      },
    ],
  },
  burpees_controlled: {
    prop: 'floor',
    cycleSec: 3.0,
    poses: [
      {
        head: [158, 48],
        neck: [158, 62],
        shoulder: [158, 74],
        hip: [158, 120],
        elbowF: [158, 48],
        wristF: [158, 22],
        elbowB: [164, 48],
        wristB: [164, 22],
        kneeF: [160, 156],
        ankleF: [158, 194],
        kneeB: [154, 156],
        ankleB: [152, 194],
      },
      {
        head: [228, 128],
        neck: [216, 134],
        shoulder: [208, 140],
        hip: [132, 160],
        elbowF: [208, 168],
        wristF: [208, 196],
        elbowB: [214, 168],
        wristB: [214, 196],
        kneeF: [92, 174],
        ankleF: [56, 190],
        kneeB: [96, 176],
        ankleB: [60, 192],
      },
    ],
  },
  bear_crawl: {
    prop: 'floor',
    cycleSec: 2.0,
    poses: [
      {
        head: [214, 126],
        neck: [200, 132],
        shoulder: [190, 138],
        hip: [126, 142],
        elbowF: [202, 168],
        wristF: [212, 196],
        elbowB: [186, 168],
        wristB: [182, 196],
        kneeF: [148, 176],
        ankleF: [120, 194],
        kneeB: [112, 176],
        ankleB: [82, 194],
      },
      {
        head: [218, 126],
        neck: [204, 132],
        shoulder: [194, 138],
        hip: [130, 142],
        elbowF: [186, 168],
        wristF: [182, 196],
        elbowB: [206, 168],
        wristB: [216, 196],
        kneeF: [114, 176],
        ankleF: [84, 194],
        kneeB: [152, 176],
        ankleB: [124, 194],
      },
    ],
  },

  // ---- MOBILITY & ADVANCED ----
  cossack_squat: {
    prop: 'floor',
    frontView: true,
    cycleSec: 3.2,
    poses: [
      {
        head: [128, 86],
        neck: [128, 100],
        shoulder: [128, 112],
        hip: [126, 152],
        elbowF: [116, 132],
        wristF: [124, 146],
        elbowB: [142, 132],
        wristB: [134, 146],
        kneeF: [106, 156],
        ankleF: [112, 194],
        kneeB: [176, 174],
        ankleB: [224, 192],
      },
      {
        head: [192, 86],
        neck: [192, 100],
        shoulder: [192, 112],
        hip: [194, 152],
        elbowF: [180, 132],
        wristF: [188, 146],
        elbowB: [206, 132],
        wristB: [198, 146],
        kneeF: [144, 174],
        ankleF: [96, 192],
        kneeB: [214, 156],
        ankleB: [208, 194],
      },
    ],
  },
  wall_handstand: {
    prop: 'wall',
    cycleSec: 3.4,
    isometric: true,
    poses: [
      {
        head: [122, 162],
        neck: [118, 154],
        shoulder: [116, 148],
        hip: [112, 100],
        elbowF: [116, 172],
        wristF: [116, 196],
        elbowB: [120, 172],
        wristB: [120, 196],
        kneeF: [104, 62],
        ankleF: [100, 28],
        kneeB: [108, 62],
        ankleB: [104, 28],
      },
      {
        head: [124, 160],
        neck: [120, 152],
        shoulder: [116, 146],
        hip: [112, 98],
        elbowF: [116, 170],
        wristF: [116, 196],
        elbowB: [120, 170],
        wristB: [120, 196],
        kneeF: [104, 60],
        ankleF: [98, 26],
        kneeB: [108, 60],
        ankleB: [102, 26],
      },
    ],
  },
  cat_cow: {
    prop: 'mat',
    cycleSec: 3.4,
    poses: [
      // Cat (rounded spine)
      {
        head: [212, 140],
        neck: [200, 126],
        shoulder: [192, 118],
        hip: [126, 120],
        elbowF: [194, 158],
        wristF: [194, 194],
        elbowB: [188, 158],
        wristB: [188, 194],
        kneeF: [124, 192],
        ankleF: [90, 192],
        kneeB: [118, 192],
        ankleB: [84, 192],
      },
      // Cow (arched spine, lifted head)
      {
        head: [218, 108],
        neck: [204, 124],
        shoulder: [192, 138],
        hip: [126, 132],
        elbowF: [194, 166],
        wristF: [194, 194],
        elbowB: [188, 166],
        wristB: [188, 194],
        kneeF: [124, 192],
        ankleF: [90, 192],
        kneeB: [118, 192],
        ankleB: [84, 192],
      },
    ],
  },
  thoracic_rotation: {
    prop: 'mat',
    cycleSec: 3.4,
    poses: [
      {
        head: [196, 98],
        neck: [186, 108],
        shoulder: [176, 118],
        hip: [144, 138],
        elbowF: [176, 156],
        wristF: [176, 194],
        elbowB: [186, 150],
        wristB: [192, 184],
        kneeF: [192, 152],
        ankleF: [198, 194],
        kneeB: [106, 186],
        ankleB: [74, 190],
      },
      {
        head: [196, 96],
        neck: [186, 106],
        shoulder: [176, 116],
        hip: [144, 138],
        elbowF: [176, 154],
        wristF: [176, 194],
        elbowB: [178, 82],
        wristB: [180, 44],
        kneeF: [192, 152],
        ankleF: [198, 194],
        kneeB: [106, 186],
        ankleB: [74, 190],
      },
    ],
  },
};

interface ExerciseMotionDemoProps {
  exerciseId: string;
  playing: boolean;
  slowMo?: boolean;
  onPhaseChange?: (phaseIdx: 0 | 1 | 2) => void;
  onTogglePlay?: () => void;
}

export function ExerciseMotionDemo({
  exerciseId,
  playing,
  slowMo = false,
  onPhaseChange,
  onTogglePlay,
}: ExerciseMotionDemoProps) {
  const config = useMemo(
    () => MOTION_CONFIGS[exerciseId] ?? MOTION_CONFIGS.squat_bodyweight,
    [exerciseId]
  );
  const uid = useId().replace(/:/g, '');

  const [progress, setProgress] = useState(0); // 0..1 continuous cycle
  const progressRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number | null>(null);
  const lastPhaseRef = useRef<0 | 1 | 2>(0);

  useEffect(() => {
    progressRef.current = 0;
    lastPhaseRef.current = 0;
    lastTsRef.current = null;
    setProgress(0);
  }, [exerciseId]);

  useEffect(() => {
    if (!playing) {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      lastTsRef.current = null;
      return;
    }

    const speed = slowMo ? 0.5 : 1;
    const durationMs = (config.cycleSec * 1000) / speed;

    const tick = (ts: number) => {
      if (lastTsRef.current === null) {
        lastTsRef.current = ts;
      }
      const dt = ts - lastTsRef.current;
      lastTsRef.current = ts;

      const next = (progressRef.current + dt / durationMs) % 1;
      progressRef.current = next;
      setProgress(next);

      // 0..0.42 = Lower/Peak-in (0), 0.42..0.58 = Hold (1), 0.58..1 = Drive/Return (2)
      const phase: 0 | 1 | 2 = next < 0.42 ? 0 : next < 0.58 ? 1 : 2;
      if (phase !== lastPhaseRef.current) {
        lastPhaseRef.current = phase;
        onPhaseChange?.(phase);
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [playing, slowMo, config.cycleSec, onPhaseChange]);

  // Convert cycle progress into pose blend factor 0 -> 1 -> 0
  let blend = 0;
  if (progress < 0.42) {
    blend = easeInOutSine(progress / 0.42);
  } else if (progress < 0.58) {
    blend = 1;
  } else {
    blend = 1 - easeInOutSine((progress - 0.58) / 0.42);
  }

  const pose = lerpPose(config.poses[0], config.poses[1], blend);

  // Subtle rounded spine control point for cat-cow
  const spineCtrl: Pt =
    exerciseId === 'cat_cow'
      ? [
          (pose.shoulder[0] + pose.hip[0]) / 2,
          lerp(94, 156, blend),
        ]
      : [
          (pose.shoulder[0] + pose.hip[0]) / 2,
          (pose.shoulder[1] + pose.hip[1]) / 2,
        ];

  const meta = ANATOMY_META[exerciseId] ?? DEFAULT_META;
  const isFront = Boolean(config.frontView);

  // Subtle dynamic shadow anchored to the athlete's horizontal footprint
  const xs = [
    pose.head[0],
    pose.hip[0],
    pose.ankleF[0],
    pose.ankleB[0],
    pose.wristF[0],
    pose.wristB[0],
  ];
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const shadowCx = (minX + maxX) / 2;
  const shadowRx = Math.max(26, (maxX - minX) * 0.56);
  const maxY = Math.max(pose.ankleF[1], pose.ankleB[1], pose.wristF[1], pose.hip[1]);
  const heightOffFloor = Math.max(0, 194 - maxY);
  const shadowOpacity = Math.max(0.08, 0.2 - heightOffFloor * 0.002);

  // Colors harmonized with our generated editorial athletic illustrations
  const skinFront = '#D09068';
  const skinBack = '#AE724E';
  const topFront = '#D96B43';
  const topShade = '#BE5530';
  const inkLine = 'rgba(72, 42, 26, 0.34)';
  const slateFront = '#223044';
  const slateBack = '#16202F';
  const soleFront = '#EFEAE0';
  const soleBack = '#CFC7B8';

  // Build sculpted anatomical Bezier paths
  const torso = buildTorsoPaths(pose.shoulder, pose.hip, spineCtrl, {
    frontView: isFront,
    facing: meta.facing,
    torsoMode: meta.torsoMode,
  });

  const neckPath = buildTaperedLimb(pose.shoulder, pose.neck, 6.2, 5.0, 0.5, 0.5, 0.45);
  const headGeo = buildHeadAndHair(pose.head, pose.neck, meta.facing, isFront);

  // Legs (back & front) with compression shorts upper-thigh overlay + muscular calf
  const thighB = buildTaperedLimb(pose.hip, pose.kneeB, 9.8, 7.0, 2.4, 1.6, 0.42);
  const shortsB = buildShortsLegPath(pose.hip, pose.kneeB, 0.56, 10.6, 8.2);
  const calfB = buildTaperedLimb(pose.kneeB, pose.ankleB, 6.6, 4.2, 1.1, 2.4, 0.36);
  const shoeB = buildSneakerPaths(pose.ankleB, pose.kneeB, meta.facing, isFront, pose.ankleB[1] >= 184);

  const thighF = buildTaperedLimb(pose.hip, pose.kneeF, 10.6, 7.4, 2.8, 1.8, 0.42);
  const shortsF = buildShortsLegPath(pose.hip, pose.kneeF, 0.56, 11.4, 8.8);
  const calfF = buildTaperedLimb(pose.kneeF, pose.ankleF, 7.0, 4.4, 1.3, 2.7, 0.36);
  const shoeF = buildSneakerPaths(pose.ankleF, pose.kneeF, meta.facing, isFront, pose.ankleF[1] >= 184);

  // Arms (back & front) with sculpted deltoid/bicep/forearm tapers
  const upperArmB = buildTaperedLimb(pose.shoulder, pose.elbowB, 6.6, 4.8, 1.5, 1.0, 0.42);
  const forearmB = buildTaperedLimb(pose.elbowB, pose.wristB, 4.9, 3.3, 1.2, 0.6, 0.34);
  const handB = buildHandPath(pose.wristB, pose.elbowB, meta.facing, meta.plantedHands);

  const upperArmF = buildTaperedLimb(pose.shoulder, pose.elbowF, 7.1, 5.2, 1.8, 1.1, 0.42);
  const forearmF = buildTaperedLimb(pose.elbowF, pose.wristF, 5.3, 3.6, 1.4, 0.7, 0.34);
  const handF = buildHandPath(pose.wristF, pose.elbowF, meta.facing, meta.plantedHands);

  // Tasteful directional motion arc tracking the active focal joint
  const guideJoint = meta.guideJoint;
  const trail =
    guideJoint !== 'none' && !config.isometric
      ? buildMotionTrail(
          config.poses[0][guideJoint],
          config.poses[1][guideJoint],
          meta.trailOffset ?? 10
        )
      : null;

  const liveGuidePt: Pt | null =
    guideJoint !== 'none' && !config.isometric ? pose[guideJoint] : null;

  return (
    <button
      type="button"
      onClick={onTogglePlay}
      aria-label={playing ? 'Pause exercise animation' : 'Play exercise animation'}
      className="block h-full w-full cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
    >
      <svg
        viewBox="0 0 320 220"
        className="h-full w-full select-none"
        role="img"
        aria-label={exerciseId}
      >
        <defs>
          <linearGradient id={`studioBg-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F9F6F0" />
            <stop offset="76%" stopColor="#F1ECE1" />
            <stop offset="100%" stopColor="#E6DFD1" />
          </linearGradient>
          <linearGradient id={`floorGrad-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E7E0D2" />
            <stop offset="100%" stopColor="#DDD5C5" />
          </linearGradient>
          <linearGradient id={`topGrad-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#E27A52" />
            <stop offset="100%" stopColor={topShade} />
          </linearGradient>
          <linearGradient id={`skinGradF-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#DB9B73" />
            <stop offset="100%" stopColor="#C4825A" />
          </linearGradient>
          <linearGradient id={`woodGrad-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5C6B7C" />
            <stop offset="100%" stopColor="#2E3B4E" />
          </linearGradient>
          <radialGradient id={`shadowGrad-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#1E293B" stopOpacity={shadowOpacity} />
            <stop offset="100%" stopColor="#1E293B" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Warm editorial studio backdrop */}
        <rect x="0" y="0" width="320" height="220" fill={`url(#studioBg-${uid})`} />

        {/* Subtle architectural wall corner lines */}
        <rect x="0" y="190" width="320" height="30" fill={`url(#floorGrad-${uid})`} />
        <line x1="0" y1="190" x2="320" y2="190" stroke="#D5CCB9" strokeWidth="1" />

        {/* Dynamic soft ground contact shadow */}
        <ellipse
          cx={shadowCx}
          cy="197.5"
          rx={shadowRx}
          ry="5.8"
          fill={`url(#shadowGrad-${uid})`}
        />

        {/* Refined studio exercise props */}
        {config.prop === 'mat' && (
          <g>
            <rect x="34" y="193" width="252" height="5" rx="2.5" fill="#9A8F7D" opacity="0.4" />
            <rect x="36" y="190" width="248" height="6" rx="3" fill="#B8ACA0" />
            <rect x="38" y="190" width="244" height="2" rx="1" fill="#D5CCC2" opacity="0.7" />
          </g>
        )}
        {config.prop === 'bench' && (
          <g>
            <rect x="64" y="143" width="60" height="10" rx="4" fill={`url(#woodGrad-${uid})`} />
            <rect x="66" y="143" width="56" height="2.2" rx="1" fill="#94A3B8" opacity="0.45" />
            <rect x="88" y="152" width="12" height="43" rx="3" fill="#2A3647" />
            <rect x="68" y="190" width="52" height="7" rx="3" fill="#1E293B" />
          </g>
        )}
        {config.prop === 'chair' && (
          <g>
            <path
              d="M 76 84 Q 77 82 80 82 L 88 144 L 128 144 Q 132 144 132 148 L 130 151 L 84 151 Z"
              fill="#334155"
            />
            <line x1="88" y1="150" x2="82" y2="195" stroke="#263345" strokeWidth="6.5" strokeLinecap="round" />
            <line x1="122" y1="150" x2="126" y2="195" stroke="#263345" strokeWidth="6.5" strokeLinecap="round" />
            <rect x="86" y="143" width="44" height="4" rx="2" fill="#64748B" opacity="0.55" />
          </g>
        )}
        {config.prop === 'table' && (
          <g>
            <rect x="80" y="81" width="144" height="9" rx="3.5" fill={`url(#woodGrad-${uid})`} />
            <rect x="82" y="81" width="140" height="2.2" rx="1" fill="#94A3B8" opacity="0.45" />
            <rect x="91" y="90" width="7" height="105" rx="2.5" fill="#263345" />
            <rect x="204" y="90" width="7" height="105" rx="2.5" fill="#263345" />
          </g>
        )}
        {config.prop === 'wall' && (
          <g>
            <rect x="76" y="12" width="20" height="184" rx="2" fill="#D5CCB9" />
            <rect x="93" y="12" width="3" height="184" fill="#BFB4A0" />
          </g>
        )}

        {/* Subtle directional motion guide curve behind athlete */}
        {trail?.d && (
          <path
            d={trail.d}
            fill="none"
            stroke="#D96B43"
            strokeOpacity="0.34"
            strokeWidth="1.6"
            strokeDasharray="3.5 3.5"
            strokeLinecap="round"
          />
        )}

        {/* --- LAYER 1: BACK LEG (deeper atmospheric shading) --- */}
        <g>
          <path d={thighB} fill={skinBack} />
          <path d={shortsB.path} fill={slateBack} />
          <path d={calfB} fill={skinBack} />
          <path d={shoeB.upper} fill={slateBack} />
          <path d={shoeB.sole} stroke={soleBack} strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </g>

        {/* --- LAYER 2: BACK ARM --- */}
        <g>
          <path d={upperArmB} fill={skinBack} />
          <path d={forearmB} fill={skinBack} />
          <path d={handB} fill={skinBack} />
        </g>

        {/* --- LAYER 3: NECK & SCULPTED HEAD --- */}
        <g>
          <path d={neckPath} fill={`url(#skinGradF-${uid})`} />
          <path
            d={headGeo.headPath}
            fill={`url(#skinGradF-${uid})`}
            stroke={inkLine}
            strokeWidth="0.9"
          />
          {headGeo.ear && (
            <ellipse
              cx={headGeo.ear.cx}
              cy={headGeo.ear.cy}
              rx="2.3"
              ry="3.1"
              fill={skinBack}
              opacity="0.7"
            />
          )}
          <path d={headGeo.hairPath} fill={slateFront} />
        </g>

        {/* --- LAYER 4: SCULPTED TORSO, ATHLETIC TOP & SHORTS --- */}
        <g>
          <path
            d={torso.skinPath}
            fill={`url(#skinGradF-${uid})`}
            stroke={inkLine}
            strokeWidth="0.85"
          />
          <path
            d={torso.topPath}
            fill={`url(#topGrad-${uid})`}
            stroke="#A84928"
            strokeOpacity="0.45"
            strokeWidth="0.75"
          />
          <path
            d={torso.chestHighlight}
            fill="none"
            stroke="#F7B394"
            strokeOpacity="0.38"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path d={torso.shortsPath} fill={slateFront} />
        </g>

        {/* --- LAYER 5: FRONT LEG (quad, fitted compression shorts, calf, sneaker) --- */}
        <g>
          <path
            d={thighF}
            fill={`url(#skinGradF-${uid})`}
            stroke={inkLine}
            strokeWidth="0.85"
          />
          <path d={shortsF.path} fill={slateFront} />
          <line
            x1={shortsF.hemStart[0]}
            y1={shortsF.hemStart[1]}
            x2={shortsF.hemEnd[0]}
            y2={shortsF.hemEnd[1]}
            stroke="#475569"
            strokeOpacity="0.45"
            strokeWidth="1.2"
          />
          <path
            d={calfF}
            fill={`url(#skinGradF-${uid})`}
            stroke={inkLine}
            strokeWidth="0.85"
          />
          <path d={shoeF.upper} fill={slateFront} />
          <path d={shoeF.sole} stroke={soleFront} strokeWidth="2.4" strokeLinecap="round" fill="none" />
        </g>

        {/* --- LAYER 6: FRONT ARM (deltoid, tapered bicep, forearm, contoured hand) --- */}
        <g>
          <path
            d={upperArmF}
            fill={`url(#skinGradF-${uid})`}
            stroke={inkLine}
            strokeWidth="0.85"
          />
          <path
            d={forearmF}
            fill={`url(#skinGradF-${uid})`}
            stroke={inkLine}
            strokeWidth="0.85"
          />
          <path
            d={handF}
            fill={`url(#skinGradF-${uid})`}
            stroke={inkLine}
            strokeWidth="0.7"
          />
          {/* Subtle shoulder seam accent on top */}
          {!isFront && (
            <circle
              cx={pose.shoulder[0]}
              cy={pose.shoulder[1]}
              r="2.4"
              fill={topFront}
              opacity="0.35"
            />
          )}
        </g>

        {/* Live movement path tracking point */}
        {liveGuidePt && (
          <g>
            <circle
              cx={liveGuidePt[0]}
              cy={liveGuidePt[1]}
              r="5.5"
              fill="#D96B43"
              fillOpacity="0.2"
            />
            <circle
              cx={liveGuidePt[0]}
              cy={liveGuidePt[1]}
              r="2.6"
              fill="#D96B43"
              stroke="#FFFFFF"
              strokeWidth="1"
            />
          </g>
        )}

        {/* Sleek cycle progress bar with phase notches */}
        <rect x="44" y="207.5" width="232" height="3.5" rx="1.75" fill="#D8D0C1" />
        <rect
          x="44"
          y="207.5"
          width={Math.max(5, Math.round(232 * progress))}
          height="3.5"
          rx="1.75"
          fill={topFront}
        />
        <line x1="141" y1="206.5" x2="141" y2="212" stroke="#F9F6F0" strokeWidth="1.2" />
        <line x1="179" y1="206.5" x2="179" y2="212" stroke="#F9F6F0" strokeWidth="1.2" />
      </svg>
    </button>
  );
}
