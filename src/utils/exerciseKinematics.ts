import type { Pt } from '../components/anatomyRenderer';
import type { Pose } from '../data/exerciseMotion';

/** Two-link inverse kinematics: no changing upper/lower arm lengths during a rep. */
export function hinge(
  root: Pt,
  end: Pt,
  upper: number,
  lower: number,
  bend: 1 | -1
): Pt {
  const dx = end[0] - root[0],
    dy = end[1] - root[1];
  const d = Math.hypot(dx, dy);
  if (
    d < 0.001 ||
    d > upper + lower + 0.001 ||
    d < Math.abs(upper - lower) - 0.001
  )
    throw new Error('Unreachable joint target');
  const along = (upper * upper - lower * lower + d * d) / (2 * d);
  const height = Math.sqrt(Math.max(0, upper * upper - along * along));
  return [
    root[0] + (dx / d) * along - (dy / d) * height * bend,
    root[1] + (dy / d) * along + (dx / d) * height * bend,
  ];
}
export function pikePose(blend: number): Pose {
  const b = Math.max(0, Math.min(1, blend));
  // Fixed feet and hands; hip and ribcage travel together instead of stretching the trunk.
  const hip: Pt = [145 + 15 * b, 68 + 20 * b];
  const angle = 0.9 - 0.12 * b;
  const shoulder: Pt = [
    hip[0] + 68 * Math.cos(angle),
    hip[1] + 68 * Math.sin(angle),
  ];
  const neck: Pt = [
    shoulder[0] + 10 * Math.cos(angle),
    shoulder[1] + 10 * Math.sin(angle),
  ];
  const head: Pt = [
    neck[0] + 15 * Math.cos(angle),
    neck[1] + 15 * Math.sin(angle),
  ];
  const wristF: Pt = [208, 196],
    wristB: Pt = [214, 196];
  const ankleF: Pt = [78, 194],
    ankleB: Pt = [84, 194];
  return {
    hip,
    shoulder,
    neck,
    head,
    wristF,
    wristB,
    ankleF,
    ankleB,
    elbowF: hinge(shoulder, wristF, 42, 42, 1),
    elbowB: hinge(shoulder, wristB, 42, 42, 1),
    kneeF: hinge(hip, ankleF, 74, 72, -1),
    kneeB: hinge(hip, ankleB, 74, 72, -1),
  };
}
export function thoracicProjection(
  x: number,
  y: number,
  z: number,
  yaw: number,
  view: 'front' | 'oblique'
): Pt {
  const r = yaw + (view === 'oblique' ? 0.45 : 0);
  const rx = x * Math.cos(r) + z * Math.sin(r);
  const rz = -x * Math.sin(r) + z * Math.cos(r);
  return [160 + rx, y - rz * 0.18];
}
