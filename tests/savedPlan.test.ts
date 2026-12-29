import { test } from 'node:test';
import assert from 'node:assert/strict';
import { act, createElement, useState } from 'react';
import { Window } from 'happy-dom';
import { OnboardingBuilder } from '../src/components/OnboardingBuilder';
import { DEFAULT_PROFILE } from '../src/services/localStore';
import { generateWeeklySchedule } from '../src/utils/scheduleGenerator';
import type { UserProfile } from '../src/types/calcomp';
import {
  PRIVATE_DEFAULT,
  validateMemberData,
} from '../functions/memberData.js';
async function harness(initial: UserProfile) {
  const window = new Window({ url: 'https://example.invalid/?page=dashboard' });
  for (const key of [
    'window',
    'document',
    'navigator',
    'HTMLElement',
    'HTMLInputElement',
    'Event',
    'MouseEvent',
  ])
    Object.defineProperty(globalThis, key, {
      configurable: true,
      value: key === 'window' ? window : (window as any)[key],
    });
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  const { createRoot } = await import('react-dom/client');
  const host = window.document.createElement('div');
  window.document.body.append(host);
  const root = createRoot(host as unknown as Element);
  let current = structuredClone(initial),
    writes: UserProfile[] = [];
  function Harness() {
    const [profile, setProfile] = useState(initial);
    current = profile;
    return createElement(OnboardingBuilder, {
      profile,
      schedule: generateWeeklySchedule(profile),
      onSaveProfile: (p) => {
        writes.push(p);
        setProfile(p);
      },
      onStartDay: () => {},
    });
  }
  await act(async () => root.render(createElement(Harness)));
  return {
    window,
    host,
    root,
    get profile() {
      return current;
    },
    writes,
    button: (text: string) =>
      [...host.querySelectorAll('button')].find((b) =>
        b.textContent?.includes(text)
      )!,
    async input(label: string, value: string) {
      await act(async () => {
        const field = [...host.querySelectorAll('label')]
          .find((l) => l.textContent?.includes(label))!
          .querySelector('input')!;
        Object.getOwnPropertyDescriptor(
          window.HTMLInputElement.prototype,
          'value'
        )!.set!.call(field, value);
        field.dispatchEvent(new window.Event('input', { bubbles: true }));
      });
    },
    async close() {
      await act(async () => root.unmount());
      await window.happyDOM.close();
    },
  };
}
test('completed saved plan opens schedule after remount and edits weight/age/injuries with apply/cancel, without replacing completion metadata', async () => {
  const original = {
    ...structuredClone(DEFAULT_PROFILE),
    age: 46,
    weightKg: 94,
    onboardingCompletedAt: '2026-12-29T12:00:00Z',
  };
  const h = await harness(original);
  try {
    assert.match(h.host.textContent!, /My saved workout plan/);
    assert.doesNotMatch(h.host.textContent!, /Step 1 of 8/);
    assert.match(h.host.textContent!, /46 years · 94 kg/);
    assert.equal(h.writes.length, 0);
    await act(async () => h.button('Edit profile & plan').click());
    await h.input('Weight', '90');
    await h.input('Age', '47');
    assert.equal(h.profile.weightKg, 94);
    assert.equal(h.writes.length, 0);
    await act(async () => h.button('Cancel').click());
    assert.equal(h.profile.age, 46);
    assert.match(h.host.textContent!, /94 kg/);
    await act(async () => h.button('Edit profile & plan').click());
    await h.input('Weight', '91,5');
    await h.input('Age', '48');
    const beforeInjuries = [...h.profile.injuries];
    await act(async () => h.button('Knee').click());
    assert.deepEqual(h.profile.injuries, beforeInjuries);
    await act(async () => h.button('Save profile & update plan').click());
    assert.equal(h.profile.weightKg, 91.5);
    assert.equal(h.profile.age, 48);
    assert.ok(h.profile.injuries.includes('injury_knee'));
    assert.equal(
      h.profile.onboardingCompletedAt,
      original.onboardingCompletedAt
    );
    assert.equal(h.writes.length, 1);
    assert.match(h.host.textContent!, /48 years · 91.5 kg/);
    assert.doesNotMatch(h.host.textContent!, /Step 1 of 8/);
    const memberState: import('../src/services/memberPrivate').MemberState =
      structuredClone(PRIVATE_DEFAULT) as any;
    memberState.profile = h.profile;
    const log = {
      id: 'history',
      date: '2026-12-28',
      title: 'Earlier workout',
      mode: 'circle' as const,
      durationMin: 15,
      completed: true,
      bodyWeightKg: 94,
      exercises: [],
    };
    memberState.workouts = [log];
    const saved = validateMemberData(memberState, 'alice', '2026-12-29');
    assert.equal(saved.profile.weightKg, 91.5);
    assert.equal(saved.workouts[0].bodyWeightKg, 94);
    assert.equal(
      saved.profile.onboardingCompletedAt,
      original.onboardingCompletedAt
    );
    const remount = await harness(saved.profile as UserProfile);
    try {
      assert.match(remount.host.textContent!, /My saved workout plan/);
      assert.doesNotMatch(remount.host.textContent!, /Step 1 of 8/);
    } finally {
      await remount.close();
    }
  } finally {
    await h.close();
  }
});
test('first setup completion is explicit; numeric steps do not overwrite previous edits; final save persists completion and opens schedule', async () => {
  const h = await harness({
    ...structuredClone(DEFAULT_PROFILE),
    age: 46,
    weightKg: 94,
  });
  try {
    assert.match(h.host.textContent!, /Step 1 of 8/);
    assert.equal(h.profile.onboardingCompletedAt, undefined);
    // First step age input has no surrounding label; use numeric field.
    await act(async () => {
      const field =
        h.host.querySelector('input[type=number]') ||
        h.host.querySelector('input[type=text]');
      assert.ok(field);
      Object.getOwnPropertyDescriptor(
        h.window.HTMLInputElement.prototype,
        'value'
      )!.set!.call(field, '50');
      field.dispatchEvent(new h.window.Event('input', { bubbles: true }));
    });
    await act(async () => h.button('Continue').click());
    assert.equal(h.profile.age, 50);
    // Move through remaining ordinary steps; generated-summary step must not itself imply a save.
    for (let i = 0; i < 4; i++)
      await act(async () => h.button('Continue').click());
    await act(async () => h.button('Calculate').click());
    await act(async () => {
      await new Promise((r) => setTimeout(r, 1600));
    });
    assert.equal(h.profile.age, 50);
    assert.equal(h.profile.weightKg, 94);
    assert.equal(h.profile.onboardingCompletedAt, undefined);
    await act(async () => h.button('Save plan & view weekly schedule').click());
    assert.ok(h.profile.onboardingCompletedAt);
    assert.match(h.host.textContent!, /My saved workout plan/);
    assert.doesNotMatch(h.host.textContent!, /Step 1 of 8/);
  } finally {
    await h.close();
  }
});
