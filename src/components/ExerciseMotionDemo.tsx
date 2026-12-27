import { MOTION_CONFIGS, Pose } from '../data/exerciseMotion';
import { pikePose } from '../utils/exerciseKinematics';
import { ThoracicMotion } from './ThoracicMotion';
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

type TorsoMode = 'upright' | 'prone' | 'supine';
type GuideJoint = 'hip' | 'shoulder' | 'wristF' | 'ankleF' | 'none';

interface AnatomyMeta {
  facing: 1 | -1;
  torsoMode: TorsoMode;
  plantedHands: boolean;
  guideJoint: GuideJoint;
  trailOffset?: number;
}

const ANATOMY_META: Record<string, AnatomyMeta> = {
  pushup_standard: {
    facing: 1,
    torsoMode: 'prone',
    plantedHands: true,
    guideJoint: 'shoulder',
    trailOffset: -10,
  },
  pushup_incline: {
    facing: -1,
    torsoMode: 'prone',
    plantedHands: true,
    guideJoint: 'shoulder',
    trailOffset: 10,
  },
  pushup_pike: {
    facing: 1,
    torsoMode: 'prone',
    plantedHands: true,
    guideJoint: 'shoulder',
    trailOffset: -12,
  },
  chair_dips: {
    facing: 1,
    torsoMode: 'upright',
    plantedHands: true,
    guideJoint: 'hip',
    trailOffset: 10,
  },
  diamond_pushup: {
    facing: 1,
    torsoMode: 'prone',
    plantedHands: true,
    guideJoint: 'shoulder',
    trailOffset: -10,
  },
  archer_pushup: {
    facing: 1,
    torsoMode: 'prone',
    plantedHands: true,
    guideJoint: 'shoulder',
    trailOffset: -10,
  },
  squat_bodyweight: {
    facing: 1,
    torsoMode: 'upright',
    plantedHands: false,
    guideJoint: 'hip',
    trailOffset: -12,
  },
  reverse_lunge: {
    facing: 1,
    torsoMode: 'upright',
    plantedHands: false,
    guideJoint: 'hip',
    trailOffset: 10,
  },
  bulgarian_split_squat: {
    facing: 1,
    torsoMode: 'upright',
    plantedHands: false,
    guideJoint: 'hip',
    trailOffset: 8,
  },
  glute_bridge: {
    facing: 1,
    torsoMode: 'supine',
    plantedHands: true,
    guideJoint: 'hip',
    trailOffset: -12,
  },
  single_leg_glute_bridge: {
    facing: 1,
    torsoMode: 'supine',
    plantedHands: true,
    guideJoint: 'hip',
    trailOffset: -12,
  },
  wall_sit: {
    facing: 1,
    torsoMode: 'upright',
    plantedHands: false,
    guideJoint: 'none',
  },
  pistol_squat: {
    facing: 1,
    torsoMode: 'upright',
    plantedHands: false,
    guideJoint: 'hip',
    trailOffset: -12,
  },
  inverted_row: {
    facing: 1,
    torsoMode: 'supine',
    plantedHands: true,
    guideJoint: 'shoulder',
    trailOffset: 10,
  },
  prone_ytw: {
    facing: 1,
    torsoMode: 'prone',
    plantedHands: false,
    guideJoint: 'wristF',
    trailOffset: -14,
  },
  superman_hold: {
    facing: 1,
    torsoMode: 'prone',
    plantedHands: false,
    guideJoint: 'none',
  },
  hollow_body_hold: {
    facing: 1,
    torsoMode: 'supine',
    plantedHands: false,
    guideJoint: 'none',
  },
  side_plank: {
    facing: 1,
    torsoMode: 'upright',
    plantedHands: true,
    guideJoint: 'none',
  },
  bird_dog: {
    facing: 1,
    torsoMode: 'prone',
    plantedHands: true,
    guideJoint: 'wristF',
    trailOffset: -12,
  },
  dead_bug: {
    facing: 1,
    torsoMode: 'supine',
    plantedHands: false,
    guideJoint: 'wristF',
    trailOffset: -14,
  },
  tuck_l_sit: {
    facing: 1,
    torsoMode: 'upright',
    plantedHands: true,
    guideJoint: 'none',
  },
  jumping_jacks: {
    facing: 1,
    torsoMode: 'upright',
    plantedHands: false,
    guideJoint: 'wristF',
    trailOffset: -14,
  },
  step_jacks: {
    facing: 1,
    torsoMode: 'upright',
    plantedHands: false,
    guideJoint: 'wristF',
    trailOffset: -14,
  },
  mountain_climbers: {
    facing: 1,
    torsoMode: 'prone',
    plantedHands: true,
    guideJoint: 'none',
  },
  burpees_controlled: {
    facing: 1,
    torsoMode: 'prone',
    plantedHands: true,
    guideJoint: 'hip',
    trailOffset: -16,
  },
  bear_crawl: {
    facing: 1,
    torsoMode: 'prone',
    plantedHands: true,
    guideJoint: 'none',
  },
  cossack_squat: {
    facing: 1,
    torsoMode: 'upright',
    plantedHands: false,
    guideJoint: 'hip',
    trailOffset: 10,
  },
  wall_handstand: {
    facing: 1,
    torsoMode: 'prone',
    plantedHands: true,
    guideJoint: 'none',
  },
  cat_cow: {
    facing: 1,
    torsoMode: 'prone',
    plantedHands: true,
    guideJoint: 'none',
  },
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

interface ExerciseMotionDemoProps {
  exerciseId: string;
  playing: boolean;
  slowMo?: boolean;
  /** Render a fixed endpoint without animation controls or cycle indicators. */
  staticPose?: 0 | 1;
  onPhaseChange?: (phaseIdx: 0 | 1 | 2) => void;
  onTogglePlay?: () => void;
}

export function ExerciseMotionDemo({
  exerciseId,
  playing,
  slowMo = false,
  staticPose,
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
    if (!playing || staticPose !== undefined) {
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
  }, [playing, slowMo, config.cycleSec, onPhaseChange, staticPose]);

  // Convert cycle progress into pose blend factor 0 -> 1 -> 0
  let blend = 0;
  if (progress < 0.42) {
    blend = easeInOutSine(progress / 0.42);
  } else if (progress < 0.58) {
    blend = 1;
  } else {
    blend = 1 - easeInOutSine((progress - 0.58) / 0.42);
  }

  if (staticPose !== undefined) blend = config.isometric ? 1 : staticPose;

  const pose =
    exerciseId === 'pushup_pike'
      ? pikePose(blend)
      : lerpPose(config.poses[0], config.poses[1], blend);
  if (exerciseId === 'thoracic_rotation')
    return (
      <ThoracicMotion
        blend={blend}
        staticView={staticPose !== undefined}
        playing={playing}
        onTogglePlay={onTogglePlay}
      />
    );

  // Subtle rounded spine control point for cat-cow
  const spineCtrl: Pt =
    exerciseId === 'cat_cow'
      ? [(pose.shoulder[0] + pose.hip[0]) / 2, lerp(94, 156, blend)]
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
  const maxY = Math.max(
    pose.ankleF[1],
    pose.ankleB[1],
    pose.wristF[1],
    pose.hip[1]
  );
  const heightOffFloor = Math.max(0, 194 - maxY);
  const shadowOpacity = Math.max(0.08, 0.2 - heightOffFloor * 0.002);

  // Static technique plates follow the supplied poster: ink, skin and teal on paper.
  // Keep the animated player’s existing studio palette unchanged.
  const poster = staticPose !== undefined;
  const posterTop = ['squat_bodyweight', 'jumping_jacks'].includes(exerciseId);
  const skinFront = '#D09068';
  const skinBack = poster ? '#B88F76' : '#AE724E';
  const topFront = poster ? '#CF7958' : '#D96B43';
  const topShade = poster ? '#B6664B' : '#BE5530';
  const inkLine = poster ? '#4A514D' : 'rgba(72, 42, 26, 0.34)';
  const slateFront = poster ? '#527F82' : '#223044';
  const slateBack = poster ? '#3E666B' : '#16202F';
  const soleFront = '#EFEAE0';
  const soleBack = '#CFC7B8';

  // Build sculpted anatomical Bezier paths
  const torso = buildTorsoPaths(pose.shoulder, pose.hip, spineCtrl, {
    frontView: isFront,
    facing: meta.facing,
    torsoMode: meta.torsoMode,
  });

  const neckPath = buildTaperedLimb(
    pose.shoulder,
    pose.neck,
    6.2,
    5.0,
    0.5,
    0.5,
    0.45
  );
  const headGeo = buildHeadAndHair(pose.head, pose.neck, meta.facing, isFront);

  // Legs (back & front) with compression shorts upper-thigh overlay + muscular calf
  const thighB = buildTaperedLimb(
    pose.hip,
    pose.kneeB,
    9.8,
    7.0,
    2.4,
    1.6,
    0.42
  );
  const shortsB = buildShortsLegPath(pose.hip, pose.kneeB, 0.56, 10.6, 8.2);
  const calfB = buildTaperedLimb(
    pose.kneeB,
    pose.ankleB,
    6.6,
    4.2,
    1.1,
    2.4,
    0.36
  );
  const shoeB = buildSneakerPaths(
    pose.ankleB,
    pose.kneeB,
    meta.facing,
    isFront,
    pose.ankleB[1] >= 184
  );

  const thighF = buildTaperedLimb(
    pose.hip,
    pose.kneeF,
    10.6,
    7.4,
    2.8,
    1.8,
    0.42
  );
  const shortsF = buildShortsLegPath(pose.hip, pose.kneeF, 0.56, 11.4, 8.8);
  const calfF = buildTaperedLimb(
    pose.kneeF,
    pose.ankleF,
    7.0,
    4.4,
    1.3,
    2.7,
    0.36
  );
  const shoeF = buildSneakerPaths(
    pose.ankleF,
    pose.kneeF,
    meta.facing,
    isFront,
    pose.ankleF[1] >= 184
  );

  // Arms (back & front) with sculpted deltoid/bicep/forearm tapers
  const upperArmB = buildTaperedLimb(
    pose.shoulder,
    pose.elbowB,
    6.6,
    4.8,
    1.5,
    1.0,
    0.42
  );
  const forearmB = buildTaperedLimb(
    pose.elbowB,
    pose.wristB,
    4.9,
    3.3,
    1.2,
    0.6,
    0.34
  );
  const handB = buildHandPath(
    pose.wristB,
    pose.elbowB,
    meta.facing,
    meta.plantedHands
  );

  const upperArmF = buildTaperedLimb(
    pose.shoulder,
    pose.elbowF,
    7.1,
    5.2,
    1.8,
    1.1,
    0.42
  );
  const forearmF = buildTaperedLimb(
    pose.elbowF,
    pose.wristF,
    5.3,
    3.6,
    1.4,
    0.7,
    0.34
  );
  const handF = buildHandPath(
    pose.wristF,
    pose.elbowF,
    meta.facing,
    meta.plantedHands
  );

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

  const Frame = staticPose === undefined ? 'button' : 'div';

  return (
    <Frame
      type={staticPose === undefined ? 'button' : undefined}
      onClick={staticPose === undefined ? onTogglePlay : undefined}
      aria-label={
        staticPose === undefined
          ? playing
            ? 'Pause exercise animation'
            : 'Play exercise animation'
          : undefined
      }
      className="block h-full w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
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
            <stop offset="0%" stopColor={poster ? '#DDB99D' : '#DB9B73'} />
            <stop offset="100%" stopColor={poster ? '#CEA386' : '#C4825A'} />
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

        {poster ? (
          <rect width="320" height="220" fill="#F7F8F4" />
        ) : (
          <>
            {/* Warm editorial studio backdrop */}
            <rect
              x="0"
              y="0"
              width="320"
              height="220"
              fill={`url(#studioBg-${uid})`}
            />

            {/* Subtle architectural wall corner lines */}
            <rect
              x="0"
              y="190"
              width="320"
              height="30"
              fill={`url(#floorGrad-${uid})`}
            />
            <line
              x1="0"
              y1="190"
              x2="320"
              y2="190"
              stroke="#D5CCB9"
              strokeWidth="1"
            />
          </>
        )}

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
            <rect
              x="34"
              y="193"
              width="252"
              height="5"
              rx="2.5"
              fill="#9A8F7D"
              opacity="0.4"
            />
            <rect x="36" y="190" width="248" height="6" rx="3" fill="#B8ACA0" />
            <rect
              x="38"
              y="190"
              width="244"
              height="2"
              rx="1"
              fill="#D5CCC2"
              opacity="0.7"
            />
          </g>
        )}
        {config.prop === 'bench' && (
          <g>
            <rect
              x="64"
              y="143"
              width="60"
              height="10"
              rx="4"
              fill={`url(#woodGrad-${uid})`}
            />
            <rect
              x="66"
              y="143"
              width="56"
              height="2.2"
              rx="1"
              fill="#94A3B8"
              opacity="0.45"
            />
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
            <line
              x1="88"
              y1="150"
              x2="82"
              y2="195"
              stroke="#263345"
              strokeWidth="6.5"
              strokeLinecap="round"
            />
            <line
              x1="122"
              y1="150"
              x2="126"
              y2="195"
              stroke="#263345"
              strokeWidth="6.5"
              strokeLinecap="round"
            />
            <rect
              x="86"
              y="143"
              width="44"
              height="4"
              rx="2"
              fill="#64748B"
              opacity="0.55"
            />
          </g>
        )}
        {config.prop === 'table' && (
          <g>
            <rect
              x="80"
              y="81"
              width="144"
              height="9"
              rx="3.5"
              fill={`url(#woodGrad-${uid})`}
            />
            <rect
              x="82"
              y="81"
              width="140"
              height="2.2"
              rx="1"
              fill="#94A3B8"
              opacity="0.45"
            />
            <rect
              x="91"
              y="90"
              width="7"
              height="105"
              rx="2.5"
              fill="#263345"
            />
            <rect
              x="204"
              y="90"
              width="7"
              height="105"
              rx="2.5"
              fill="#263345"
            />
          </g>
        )}
        {config.prop === 'wall' && (
          <g>
            <rect x="76" y="12" width="20" height="184" rx="2" fill="#D5CCB9" />
            <rect x="93" y="12" width="3" height="184" fill="#BFB4A0" />
          </g>
        )}

        {/* Subtle directional motion guide curve behind athlete */}
        {staticPose === undefined && trail?.d && (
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

        <g
          stroke={poster ? '#4A514D' : undefined}
          strokeWidth={poster ? 0.9 : undefined}
          strokeLinejoin={poster ? 'round' : undefined}
        >
          {/* --- LAYER 1: BACK LEG (deeper atmospheric shading) --- */}
          <g>
            <path d={thighB} fill={skinBack} />
            <path d={shortsB.path} fill={slateBack} />
            <path d={calfB} fill={skinBack} />
            <path d={shoeB.upper} fill={slateBack} />
            <path
              d={shoeB.sole}
              stroke={soleBack}
              strokeWidth="2.2"
              strokeLinecap="round"
              fill="none"
            />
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
            <path d={headGeo.hairPath} fill={poster ? '#655646' : slateFront} />
          </g>

          {/* --- LAYER 4: SCULPTED TORSO, ATHLETIC TOP & SHORTS --- */}
          <g>
            <path
              d={torso.skinPath}
              fill={`url(#skinGradF-${uid})`}
              stroke={inkLine}
              strokeWidth="0.85"
            />
            {(!poster || posterTop) && (
              <>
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
              </>
            )}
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
            <path
              d={shoeF.sole}
              stroke={soleFront}
              strokeWidth="2.4"
              strokeLinecap="round"
              fill="none"
            />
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
            {!isFront && (!poster || posterTop) && (
              <circle
                cx={pose.shoulder[0]}
                cy={pose.shoulder[1]}
                r="2.4"
                fill={topFront}
                opacity="0.35"
              />
            )}
          </g>
        </g>

        {/* Live movement path tracking point */}
        {staticPose === undefined && liveGuidePt && (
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

        {/* Cycle indicators belong only to the animated view. */}
        {staticPose === undefined && (
          <g>
            <rect
              x="44"
              y="207.5"
              width="232"
              height="3.5"
              rx="1.75"
              fill="#D8D0C1"
            />
            <rect
              x="44"
              y="207.5"
              width={Math.max(5, Math.round(232 * progress))}
              height="3.5"
              rx="1.75"
              fill={topFront}
            />
            <line
              x1="141"
              y1="206.5"
              x2="141"
              y2="212"
              stroke="#F9F6F0"
              strokeWidth="1.2"
            />
            <line
              x1="179"
              y1="206.5"
              x2="179"
              y2="212"
              stroke="#F9F6F0"
              strokeWidth="1.2"
            />
          </g>
        )}
      </svg>
    </Frame>
  );
}
