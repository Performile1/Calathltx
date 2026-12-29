import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Window } from 'happy-dom';
import {
  openPrivateSession,
  closePrivateSession,
  privateValues,
  privateSessionUid,
} from '../src/services/privateSession';
import {
  loadProfile,
  loadWorkouts,
  loadMeasurements,
  loadPhotos,
  saveProfile,
  saveWorkouts,
  loadUser,
} from '../src/services/localStore';
import { loadFriends, loadRewards } from '../src/services/socialRewardsStore';
import { PRIVATE_DEFAULT } from '../functions/memberData.js';
import { stateValues } from '../src/services/memberPrivate';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { AuthModal } from '../src/components/AuthModal';
import { PrivacyPage } from '../src/components/PrivacyPage';
test('two real member sessions never reuse shared device history, health data, sample friends or rewards', async () => {
  const window = new Window({ url: 'https://example.invalid' });
  Object.defineProperty(globalThis, 'window', {
    value: window,
    configurable: true,
  });
  window.localStorage.setItem(
    'calcomp_workouts_v2',
    JSON.stringify([{ id: 'legacy-secret' }])
  );
  window.localStorage.setItem(
    'calcomp_profile_v2',
    JSON.stringify({ weightKg: 199 })
  );
  const initial = () => ({
    ...stateValues(structuredClone(PRIVATE_DEFAULT) as any),
    calcomp_user_v2: {
      uid: 'alice',
      email: 'alice@example.invalid',
      authSource: 'firebase',
    },
  });
  let changes = 0;
  try {
    openPrivateSession('alice', initial(), () => changes++);
    assert.equal(loadProfile().weightKg, 76);
    assert.deepEqual(loadWorkouts(), []);
    assert.deepEqual(loadFriends(), []);
    assert.equal(loadRewards().paidMonths, 0);
    assert.deepEqual(loadPhotos(), []);
    assert.deepEqual(loadMeasurements(), []);
    assert.equal(loadUser()?.authSource, 'firebase');
    saveProfile({ ...loadProfile(), weightKg: 94 });
    saveWorkouts([{ id: 'alice-private' }] as any);
    assert.equal(changes, 2);
    assert.equal(
      window.localStorage.getItem('calcomp_profile_v2'),
      JSON.stringify({ weightKg: 199 })
    );
    assert.match(
      window.localStorage.getItem('calcomp_workouts_v2')!,
      /legacy-secret/
    );
    closePrivateSession();
    assert.equal(privateSessionUid(), null);
    assert.deepEqual(privateValues(), {});
    const bob = initial();
    bob.calcomp_user_v2 = {
      uid: 'bob',
      email: 'bob@example.invalid',
      authSource: 'firebase',
    };
    openPrivateSession('bob', bob, () => {});
    assert.equal(loadProfile().weightKg, 76);
    assert.deepEqual(loadWorkouts(), []);
    assert.equal(loadUser()?.uid, 'bob');
    assert.doesNotMatch(JSON.stringify(privateValues()), /alice-private/);
  } finally {
    closePrivateSession();
    await window.happyDOM.close();
  }
});
test('login presents real member registration/reset without a local login claim, and privacy explains admin/system access', () => {
  const props = {
    open: true,
    user: null,
    plan: 'basic' as const,
    members: [],
    onClose: () => {},
    onLoginMember: () => {
      throw new Error('No local callback');
    },
    onRegisterMember: () => {
      throw new Error('No local registration');
    },
    onGoogleSignIn: async () => {},
    onSignOut: () => {},
    onSwitchPlan: () => {},
    onOpenAdmin: () => {},
    onSimulateRestorePayment: () => {},
  };
  const html = renderToStaticMarkup(createElement(AuthModal, props));
  assert.match(html, /Forgot password/);
  assert.match(html, /Continue with Google/);
  assert.match(html, /email and password/);
  assert.doesNotMatch(
    html,
    /local account|hashed in your browser|owner preview/
  );
  const privacy = renderToStaticMarkup(createElement(PrivacyPage));
  assert.match(privacy, /UID/);
  assert.match(privacy, /administra|Admin/);
  assert.match(privacy, /XP/);
  assert.match(privacy, /serverlogg/);
});

test('real-member audit and member caches never write names or health data to shared legacy localStorage', async () => {
  const window = new Window({ url: 'https://example.invalid' });
  Object.defineProperty(globalThis, 'window', {
    value: window,
    configurable: true,
  });
  const { saveAuditLog, saveMembers } =
    await import('../src/services/cmsStore');
  try {
    openPrivateSession(
      'alice',
      { ...stateValues(structuredClone(PRIVATE_DEFAULT) as any) },
      () => {}
    );
    saveAuditLog([
      {
        id: 'event',
        actor: 'alice@example.invalid',
        timestamp: '2026-12-29',
        type: 'auth',
        message: 'Private login',
      },
    ]);
    saveMembers([
      { email: 'alice@example.invalid', injuries: ['injury_neck'] },
    ] as any);
    assert.doesNotMatch(
      JSON.stringify(window.localStorage),
      /alice@example|injury_neck|Private login/
    );
    assert.match(JSON.stringify(privateValues()), /alice@example/);
  } finally {
    closePrivateSession();
    await window.happyDOM.close();
  }
});
