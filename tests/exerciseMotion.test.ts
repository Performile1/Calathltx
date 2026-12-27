import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MOTION_CONFIGS } from '../src/data/exerciseMotion.ts';
import {
  pikePose,
  thoracicProjection,
} from '../src/utils/exerciseKinematics.ts';

test('all 30 exercise definitions have finite, in-frame coordinates and valid cycle timing', () => {
  assert.equal(Object.keys(MOTION_CONFIGS).length, 30);
  for (const [id, config] of Object.entries(MOTION_CONFIGS)) {
    assert.ok(config.cycleSec > 0, id);
    for (const pose of config.poses)
      for (const [joint, [x, y]] of Object.entries(pose)) {
        assert.ok(Number.isFinite(x) && Number.isFinite(y), `${id}.${joint}`);
        assert.ok(
          x >= 0 && x <= 320 && y >= 0 && y <= 220,
          `${id}.${joint}: ${x}, ${y}`
        );
      }
  }
});
test('pike support points stay fixed and torso/limbs do not stretch throughout a rep', () => {
  const distance = (a: number[], b: number[]) =>
    Math.hypot(a[0] - b[0], a[1] - b[1]);
  for (let i = 0; i <= 100; i++) {
    const p = pikePose(i / 100);
    assert.deepEqual(p.wristF, [208, 196]);
    assert.deepEqual(p.ankleF, [78, 194]);
    for (const [a, b, length] of [
      ['hip', 'shoulder', 68],
      ['shoulder', 'elbowF', 42],
      ['elbowF', 'wristF', 42],
      ['hip', 'kneeF', 74],
      ['kneeF', 'ankleF', 72],
    ] as const) {
      assert.ok(
        Math.abs(distance(p[a], p[b]) - length) < 0.001,
        `${a}-${b} at ${i}`
      );
    }
    assert.ok(p.head[1] < 184, 'head remains above floor');
  }
  const start = pikePose(0),
    end = pikePose(1);
  assert.ok(
    end.head[0] > end.wristF[0],
    'head travels slightly ahead of hands'
  );
  assert.ok(
    end.hip[1] > start.hip[1] && end.shoulder[1] > start.shoulder[1],
    'hips and ribcage move together'
  );
});
test('thoracic projection rotates the trunk and crossed arms, not just a raised hand', () => {
  for (const view of ['front', 'oblique'] as const) {
    const pelvis = thoracicProjection(0, 145, 0, -0.55, view);
    assert.deepEqual(pelvis, thoracicProjection(0, 145, 0, 0.55, view));
    assert.notDeepEqual(
      thoracicProjection(27, 83, 0, -0.55, view),
      thoracicProjection(27, 83, 0, 0.55, view)
    );
    assert.notDeepEqual(
      thoracicProjection(18, 94, 13, -0.55, view),
      thoracicProjection(18, 94, 13, 0.55, view)
    );
  }
});
