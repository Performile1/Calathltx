import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ProgressShowcase } from '../src/components/ProgressShowcase.tsx';
import { DemoProgress } from '../src/components/DemoProgress.tsx';
import {
  sampleWorkouts,
  sampleMeasurements,
  sampleFriends,
  sampleMember,
} from '../src/utils/demoProgress.ts';

test('public progress showcase uses labelled fixed illustrations without live forms, reminders or member data', () => {
  const html = renderToStaticMarkup(createElement(ProgressShowcase));
  for (const text of [
    'SAMPLE DATA',
    'Workout calendar',
    'Streaks, XP',
    'Optional daily reminders',
    'Progression log',
    'Progress photos',
    'Friends &amp; weekly competition',
    '/?demo=basic&amp;tab=progress',
    '/?demo=pro&amp;tab=progress',
  ])
    assert.ok(html.includes(text), text);
  assert.doesNotMatch(
    html,
    /<input|<form|type="file"|Site Owner|Mark workout completed|Send test alert/
  );
  assert.match(html, /not your results/);
});
test('demo sample records are independent objects, not persisted member data', () => {
  const first = sampleWorkouts('2026-12-27'),
    second = sampleWorkouts('2026-12-27');
  first[0].title = 'Changed';
  first[0].exercises[0].name = 'Changed';
  assert.notEqual(second[0].title, 'Changed');
  assert.notEqual(second[0].exercises[0].name, 'Changed');
  assert.equal(second.length, 4);
  assert.ok(second.every((w) => w.date < '2026-12-27'));
  assert.equal(sampleMeasurements('2026-12-27').length, 5);
  assert.ok(sampleFriends().every((f) => f.email.endsWith('@example.invalid')));
  assert.equal(sampleMember('pro', 'sv').role, 'member');
  assert.equal(sampleMember('basic', 'en').plan, 'basic');
});
test('Basic and Pro demos include real dashboard components while retaining their feature gates', () => {
  const props = {
    workouts: sampleWorkouts(),
    onLogWorkout: () => {},
    onDeleteWorkout: () => {},
  };
  const basic = renderToStaticMarkup(
    createElement(DemoProgress, { ...props, plan: 'basic' })
  );
  const pro = renderToStaticMarkup(
    createElement(DemoProgress, { ...props, plan: 'pro' })
  );
  for (const html of [basic, pro]) {
    for (const text of [
      'Workout calendar',
      'Streaks, XP',
      'Daily workout reminders',
      'Progression log',
      'Friends &amp; weekly competition',
    ])
      assert.ok(html.includes(text), text);
    assert.match(html, /sample data/);
    assert.match(html, /Reminder controls never schedule/);
    assert.match(html, /Sample Alex/);
    assert.doesNotMatch(html, /Site Owner/);
  }
  assert.match(pro, /Export CSV/);
  assert.match(pro, /Export JSON/);
  assert.match(pro, /Personal records/);
  assert.match(pro, /type="file"/);
  assert.match(pro, /held in memory only/);
  assert.match(basic, /accept=".csv,text\/csv"/);
  assert.doesNotMatch(basic, /accept="image\//);
  assert.doesNotMatch(basic, />Export CSV</);
});
