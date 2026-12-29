import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PRIVATE_DEFAULT,
  validateMemberData,
  memberGamification,
  eligibleMemberNotices,
} from './memberData.js';
import { memberAction } from './memberActions.js';
import { cmsAuditEvent } from './cmsAudit.js';
const state = () => structuredClone(PRIVATE_DEFAULT);
const workout = (id, date) => ({
  id,
  date,
  title: 'Training',
  mode: 'circle',
  durationMin: 15,
  completed: true,
  exercises: [],
});
const fail = (message) => {
  throw new Error(message);
};
const context = () => ({
  uid: 'alice',
  admin: false,
  now: Date.parse('2026-12-29T12:00:00Z'),
  fail,
  payload: {},
});
test('private schema bounds health/logs and photo paths, strips invented XP/plan and URLs', () => {
  const s = state();
  s.workouts = [workout('w1', '2026-12-28')];
  s.photos = [
    {
      id: 'p1',
      date: '2026-12-28',
      storagePath: 'private-progress/alice/photo.jpg',
      downloadUrl: 'https://public.invalid/token',
      caption: '',
      category: 'front',
      weightKg: 76,
    },
  ];
  const saved = validateMemberData(
    { ...s, totalXp: 999999, plan: 'pro' },
    'alice',
    '2026-12-29'
  );
  assert.equal(saved.totalXp, undefined);
  assert.equal(saved.plan, undefined);
  assert.equal(saved.photos[0].downloadUrl, '');
  for (const mutate of [
    (s) => {
      s.profile.weightKg = NaN;
    },
    (s) => {
      s.workouts[0].date = '2030-01-01';
    },
    (s) => {
      s.workouts.push(s.workouts[0]);
    },
    (s) => {
      s.photos[0].storagePath = 'private-progress/bob/photo.jpg';
    },
    (s) => {
      s.profile.injuries = ['invalid'];
    },
    (s) => {
      s.photos[0].storagePath = 'https://example.invalid/photo.jpg';
    },
  ]) {
    const bad = structuredClone(s);
    mutate(bad);
    assert.throws(() => validateMemberData(bad, 'alice', '2026-12-29'));
  }
});
test('server XP/streak/notifications use saved logs without minting financial rewards', () => {
  const s = state();
  s.workouts = Array.from({ length: 5 }, (_, i) =>
    workout(`w${i}`, `2026-12-${25 + i}`)
  );
  const stats = memberGamification(s, '2026-12-29');
  assert.equal(stats.currentStreak, 5);
  assert.deepEqual(stats.milestones, [3, 5]);
  assert.equal(stats.rewardPoints, 0);
  assert.equal(stats.totalXp, 590);
  const base = {
    enabled: true,
    startsAt: '2026-12-01',
    endsAt: '2027-01-01',
    audienceUid: 'all',
    inactiveDays: 3,
  };
  const notices = [
    { ...base, trigger: 'no-workout' },
    { ...base, trigger: 'inactive' },
    { ...base, trigger: 'milestone' },
    { ...base, trigger: 'announcement', audienceUid: 'bob' },
    {
      ...base,
      trigger: 'partner-gift',
      audienceUid: 'alice',
      terms: 'Real fulfillment',
    },
  ];
  assert.deepEqual(
    eligibleMemberNotices(
      notices,
      'alice',
      s,
      [],
      '2026-12-29',
      Date.now()
    ).map((n) => n.trigger),
    ['milestone', 'partner-gift']
  );
  assert.deepEqual(
    eligibleMemberNotices(
      notices,
      'alice',
      state(),
      [],
      '2026-12-29',
      Date.now()
    ).map((n) => n.trigger),
    ['no-workout', 'partner-gift']
  );
});
test('all member endpoints reject cross-account access or owner-only operations before touching data', async () => {
  for (const action of [
    'readMemberData',
    'saveMemberData',
    'memberInbox',
    'listRealMembers',
    'createRealMember',
    'setRealMember',
    'listMemberAudit',
    'recordMemberAdminAction',
  ])
    await assert.rejects(() =>
      memberAction({
        ...context(),
        action,
        payload: { uid: 'bob' },
        db: {},
        userAuth: {},
      })
    );
  await assert.rejects(
    () =>
      memberAction({
        ...context(),
        action: 'createRealMember',
        admin: true,
        payload: {
          email: 'new@example.invalid',
          displayName: 'New',
          password: 'not-a-real-password',
        },
        db: { doc: () => ({}) },
        userAuth: {},
      }),
    /own passwords/
  );
});
test('private writes are revision-checked and derive stats server-side; owner updates are atomic with audit', async () => {
  let stored = null,
    writes = [],
    audits = [];
  const ref = { get: async () => ({ data: () => stored }) };
  const db = {
    doc: (path) => {
      assert.equal(path, 'memberPrivate/alice');
      return ref;
    },
    collection: (name) => ({ doc: () => ({ path: name }) }),
    runTransaction: async (fn) =>
      fn({
        get: ref.get,
        set: (r, value) => writes.push(value),
        create: (r, value) => audits.push(value),
      }),
  };
  const payload = { revision: 0, state: state() };
  const result = await memberAction({
    ...context(),
    db,
    action: 'saveMemberData',
    payload,
  });
  assert.equal(result.revision, 1);
  assert.equal(writes[0].ownerId, 'alice');
  assert.equal(writes[0].gamification.totalXp, 0);
  assert.equal(audits.length, 0);
  stored = writes[0];
  await assert.rejects(
    () => memberAction({ ...context(), db, action: 'saveMemberData', payload }),
    /another device/
  );
  assert.equal(writes.length, 1);
  await memberAction({
    ...context(),
    db,
    admin: true,
    action: 'saveMemberData',
    payload: { ...payload, revision: 1 },
  });
  assert.equal(audits[0].action, 'private-data-updated');
});
test('owner listing uses real Auth data, and create never supplies a password, role, verified state or paid plan', async () => {
  let createInput,
    audits = [];
  const db = {
    doc: () => ({}),
    collection: () => ({
      add: async (value) => {
        audits.push(value);
        return { update: async (v) => audits.push(v) };
      },
    }),
  };
  const auth = {
    getUserByEmail: async () => {
      const e = new Error();
      e.code = 'auth/user-not-found';
      throw e;
    },
    createUser: async (input) => {
      createInput = input;
      return { uid: 'new-member' };
    },
  };
  const result = await memberAction({
    ...context(),
    db,
    userAuth: auth,
    admin: true,
    action: 'createRealMember',
    payload: {
      email: 'new@example.invalid',
      displayName: 'New',
      plan: 'pro',
      emailVerified: true,
    },
  });
  assert.equal(result.uid, 'new-member');
  assert.deepEqual(createInput, {
    email: 'new@example.invalid',
    displayName: 'New',
    emailVerified: false,
  });
  assert.equal(audits[0].action, 'member-create-requested');
  assert.equal(audits[1].action, 'member-created');
});
test('CMS audit ignores itself and private state contents, keeps authenticated actor and event identity', () => {
  assert.equal(
    cmsAuditEvent({ params: { collectionId: 'memberAudit' } }),
    null
  );
  const event = {
    id: 'event1',
    time: '2026-12-29T12:00:00Z',
    authId: 'owner',
    authType: 'service_account',
    params: { collectionId: 'shopProducts', documentId: 'shirt' },
    data: {
      before: { exists: false },
      after: { exists: true, data: () => ({ secret: 'Never log contents' }) },
    },
  };
  const log = cmsAuditEvent(event);
  assert.equal(log.actor, 'owner');
  assert.equal(log.action, 'cms-created');
  assert.equal(log.target, 'shopProducts/shirt');
  assert.doesNotMatch(JSON.stringify(log), /secret/);
});

test('member inbox uses only authenticated target queries and saved activity, never browser-reported workouts', async () => {
  const queried = [];
  const base = {
    enabled: true,
    startsAt: '2026-12-01',
    endsAt: '2027-01-31',
    audienceUid: 'all',
    title: 'Welcome',
    body: 'Training reminder',
    trigger: 'no-workout',
  };
  const db = {
    doc: (path) => {
      assert.equal(path, 'memberPrivate/alice');
      return { get: async () => ({ data: () => ({ state: state() }) }) };
    },
    collection: (name) => ({
      where(field, op, value) {
        queried.push([name, field, op, value]);
        return {
          limit() {
            return {
              get: async () => ({
                docs:
                  name === 'challenges'
                    ? []
                    : value === 'all'
                      ? [{ id: 'welcome', data: () => base }]
                      : [],
              }),
            };
          },
        };
      },
    }),
  };
  const result = await memberAction({
    ...context(),
    db,
    action: 'memberInbox',
    payload: { workouts: [workout('fake', '2026-12-29')] },
  });
  assert.equal(result.items[0].id, 'welcome');
  assert.equal(result.source, 'server-saved-activity');
  assert.deepEqual(queried, [
    ['notificationCampaigns', 'audienceUid', '==', 'all'],
    ['notificationCampaigns', 'audienceUid', '==', 'alice'],
    ['challenges', 'members', 'array-contains', 'alice'],
  ]);
});

test('saved setup completion round-trips, old profiles remain incomplete and invalid marker is rejected', () => {
  const s = state();
  assert.equal(
    validateMemberData(s, 'alice', '2026-12-29').profile.onboardingCompletedAt,
    undefined
  );
  s.profile.onboardingCompletedAt = '2026-12-29T12:00:00Z';
  assert.equal(
    validateMemberData(s, 'alice', '2026-12-29').profile.onboardingCompletedAt,
    s.profile.onboardingCompletedAt
  );
  s.profile.onboardingCompletedAt = 'not-a-date';
  assert.throws(
    () => validateMemberData(s, 'alice', '2026-12-29'),
    /onboarding/
  );
});

test('callable null optional notes no longer reject a workout and associated weight snapshot', () => {
  const data = state();
  data.profile.weightKg = 92;
  data.profile.injuryNotes = null;
  data.profile.updatedAt = null;
  data.workouts = [
    {
      ...workout('with-empty-note', '2026-12-29'),
      notes: null,
      bodyWeightKg: 92,
    },
  ];
  data.photos = [
    {
      id: 'private-photo',
      date: '2026-12-29',
      storagePath: 'private-progress/alice/photo.jpg',
      downloadUrl: '',
      caption: null,
      category: 'front',
      weightKg: 92,
    },
  ];
  const saved = validateMemberData(data, 'alice', '2026-12-29');
  assert.equal(saved.profile.weightKg, 92);
  assert.equal(saved.workouts[0].bodyWeightKg, 92);
  assert.equal(saved.workouts[0].id, 'with-empty-note');
  assert.equal(saved.workouts[0].notes, '');
  assert.equal(saved.profile.injuryNotes, '');
  assert.equal(saved.profile.updatedAt, '');
  assert.equal(saved.photos[0].caption, '');
  for (const bad of [123, {}, [], true, 'a'.repeat(1001)])
    assert.throws(
      () =>
        validateMemberData(
          { ...data, workouts: [{ ...data.workouts[0], notes: bad }] },
          'alice',
          '2026-12-29'
        ),
      /optional member text/
    );
});

test('null-note member save succeeds atomically and does not drop the workout or change its weight', async () => {
  const data = state();
  data.profile.weightKg = 92;
  data.workouts = [
    { ...workout('new-log', '2026-12-29'), notes: null, bodyWeightKg: 92 },
  ];
  let persisted;
  const ref = { get: async () => ({ data: () => undefined }) };
  const db = {
    doc: () => ref,
    runTransaction: async (fn) =>
      fn({
        get: (r) => r.get(),
        set: (r, d) => {
          persisted = d;
        },
      }),
  };
  const result = await memberAction({
    ...context(),
    action: 'saveMemberData',
    payload: { state: data, revision: 0 },
    db,
  });
  assert.equal(result.ok, true);
  assert.equal(result.revision, 1);
  assert.equal(persisted.state.workouts.length, 1);
  assert.equal(persisted.state.profile.weightKg, 92);
  assert.equal(persisted.state.workouts[0].notes, '');
});

test('optional numeric fields transmitted as null are absent, while required weight remains mandatory', () => {
  const data = state();
  data.workouts = [
    { ...workout('calendar', '2026-12-29'), bodyWeightKg: null },
  ];
  data.measurements = [
    {
      id: 'measurement',
      date: '2026-12-29',
      weightKg: 92,
      waistCm: null,
      chestCm: null,
      armCm: null,
    },
  ];
  const saved = validateMemberData(data, 'alice', '2026-12-29');
  assert.equal(saved.workouts[0].bodyWeightKg, undefined);
  assert.deepEqual(saved.measurements[0], {
    id: 'measurement',
    date: '2026-12-29',
    weightKg: 92,
  });
  data.measurements[0].weightKg = null;
  assert.throws(
    () => validateMemberData(data, 'alice', '2026-12-29'),
    /member number/
  );
});
