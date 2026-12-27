import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MOTION_CONFIGS } from '../src/data/exerciseMotion.ts';
import {
  getIllustrationGuide,
  getReferencePoseImage,
} from '../src/utils/exerciseIllustration.ts';
import { ExerciseIllustration } from '../src/components/ExerciseIllustration.tsx';
import { ExerciseMotionDemo } from '../src/components/ExerciseMotionDemo.tsx';

const poseMarkup = (exerciseId: string, staticPose: 0 | 1) =>
  renderToStaticMarkup(
    createElement(ExerciseMotionDemo, {
      exerciseId,
      playing: false,
      staticPose,
    })
  );

test('every exercise renders two labeled static endpoints without player controls', () => {
  for (const exerciseId of Object.keys(MOTION_CONFIGS)) {
    const html = renderToStaticMarkup(
      createElement(ExerciseIllustration, {
        exerciseId,
        alt: exerciseId,
        locale: 'sv',
      })
    );
    assert.equal(
      (html.match(/viewBox="0 0 320 220"|<img /g) ?? []).length,
      2,
      exerciseId
    );
    assert.match(html, /Startposition/);
    assert.match(html, /Slutposition/);
    assert.doesNotMatch(
      html,
      /<button|<animate|Pause exercise|Play exercise|y="207.5"|NaN|undefined/
    );
    assert.ok(Number.isFinite(getIllustrationGuide(exerciseId).angle));
  }
});

test('moving exercises show different endpoints; holds keep the active position unchanged', () => {
  for (const [id, config] of Object.entries(MOTION_CONFIGS)) {
    const start = poseMarkup(id, 0),
      end = poseMarkup(id, 1);
    if (config.isometric) {
      assert.equal(start, end, id);
      assert.equal(getIllustrationGuide(id).kind, 'hold');
    } else assert.notEqual(start, end, id);
  }
});

test('direction arrows follow working joints, with special rotation and spine guides', () => {
  assert.equal(getIllustrationGuide('pushup_standard').angle, 90);
  assert.ok(getIllustrationGuide('glute_bridge').angle < 0);
  assert.equal(getIllustrationGuide('inverted_row').angle, -90);
  assert.equal(getIllustrationGuide('thoracic_rotation').kind, 'rotate');
  assert.equal(getIllustrationGuide('cat_cow').kind, 'spine');
});

test('labels and safety notes are localized in all supported languages', () => {
  for (const [locale, start, end] of [
    ['sv', 'Startposition', 'Slutposition'],
    ['en', 'Start position', 'End position'],
    ['fr', 'Position de départ', 'Position finale'],
    ['de', 'Startposition', 'Endposition'],
  ] as const) {
    const html = renderToStaticMarkup(
      createElement(ExerciseIllustration, {
        exerciseId: 'squat_bodyweight',
        alt: 'Squat',
        locale,
      })
    );
    assert.ok(html.includes(start) && html.includes(end), locale);
    assert.match(html, /<figcaption/);
    assert.match(html, /rotate\(316\.847/); // return arrow is opposite the downward start arrow
  }
});

test('poster crops exist, have matching endpoints and preserve static holds', () => {
  let referencePanels = 0;
  for (const id of Object.keys(MOTION_CONFIGS)) {
    for (const endpoint of [0, 1] as const) {
      const src = getReferencePoseImage(id, endpoint);
      if (!src) continue;
      referencePanels++;
      const file = new URL(`../public${src}`, import.meta.url);
      assert.ok(existsSync(file), src);
      const png = readFileSync(file);
      assert.equal(png.readUInt32BE(16), 640);
      assert.equal(png.readUInt32BE(20), 440);
    }
  }
  assert.equal(referencePanels, 8);
  assert.equal(getReferencePoseImage('squat_bodyweight', 0), undefined);
  assert.ok(getReferencePoseImage('squat_bodyweight', 1));
  assert.equal(getReferencePoseImage('pushup_standard', 1), undefined);
  assert.equal(
    getReferencePoseImage('hollow_body_hold', 0),
    getReferencePoseImage('hollow_body_hold', 1)
  );
  assert.equal(getReferencePoseImage('single_leg_glute_bridge', 1), undefined);
  assert.equal(getReferencePoseImage('unknown', 0), undefined);
});

test('new poses use teal clothing, ink contours and a plain paper backdrop', () => {
  const html = poseMarkup('pushup_incline', 0);
  assert.match(html, /#527F82/);
  assert.match(html, /#4A514D/);
  assert.match(html, /#F7F8F4/);
  assert.doesNotMatch(html, /d="[^"]+" fill="url\(#topGrad/);
  const animated = renderToStaticMarkup(
    createElement(ExerciseMotionDemo, {
      exerciseId: 'pushup_incline',
      playing: false,
    })
  );
  assert.match(
    poseMarkup('squat_bodyweight', 0),
    /d="[^"]+" fill="url\(#topGrad/
  );
  assert.match(animated, /#BE5530/);
  assert.doesNotMatch(animated, /#527F82/);
});
