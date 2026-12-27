import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MOTION_CONFIGS } from '../src/data/exerciseMotion.ts';
import { getIllustrationGuide } from '../src/utils/exerciseIllustration.ts';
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
      (html.match(/viewBox="0 0 320 220"/g) ?? []).length,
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
