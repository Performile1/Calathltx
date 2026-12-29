import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  invitationAction,
  invitationTemplate,
  invitationEmail,
  DEFAULT_INVITATION_TEMPLATE,
} from './friendInvitations.js';
const fail = (m) => {
  throw Error(m);
};
function harness() {
  const store = new Map();
  const ref = (path) => ({
    path,
    id: path.split('/').at(-1),
    get: async () => ({ exists: store.has(path), data: () => store.get(path) }),
    set: async (data) => store.set(path, data),
  });
  const db = {
    doc: ref,
    collection(path) {
      return {
        doc() {
          return ref(`${path}/generated`);
        },
        where(field, op, value) {
          const page = {
            async get() {
              const docs = [...store]
                .filter(
                  ([p, d]) => p.startsWith(path + '/') && d[field] === value
                )
                .map(([p, d]) => ({ id: p.split('/').at(-1), data: () => d }));
              return { docs };
            },
          };
          return {
            limit() {
              return page;
            },
          };
        },
      };
    },
    runTransaction: async (fn) => {
      const writes = [];
      const result = await fn({
        get: (r) => r.get(),
        create: (r, data) => {
          if (store.has(r.path)) throw Error('exists');
          writes.push(() => store.set(r.path, data));
        },
        set: (r, data) => writes.push(() => store.set(r.path, data)),
        update: (r, data) =>
          writes.push(() =>
            store.set(r.path, { ...store.get(r.path), ...data })
          ),
      });
      writes.forEach((write) => write());
      return result;
    },
  };
  const now = 1800000000000;
  const run = (
    uid,
    action,
    payload = {},
    email = `${uid}@example.invalid`,
    later = now
  ) =>
    invitationAction({
      uid,
      action,
      payload,
      identity: { email, displayName: uid },
      admin: uid === 'owner',
      db,
      now: later,
      fail,
    });
  return { run, store, now };
}
test('invitation templates validate bounds and email escapes user text, links and markup', () => {
  const template = invitationTemplate(DEFAULT_INVITATION_TEMPLATE);
  assert.equal(template.emailEnabled, false);
  for (const patch of [
    { accent: 'red' },
    { imageUrl: 'javascript:alert(1)' },
    { imageUrl: 'https://user:pass@example.invalid/a.png' },
    { title: '' },
    { body: 'x'.repeat(2001) },
  ])
    assert.throws(() => invitationTemplate({ ...template, ...patch }));
  const email = invitationEmail(
    template,
    '<img onerror=bad>',
    '<script>bad</script>',
    'https://calathltx.vercel.app/?friendInvite=test'
  );
  assert.doesNotMatch(email.html, /<script>|<img onerror/);
  assert.match(email.html, /&lt;script&gt;/);
  assert.match(email.text, /<script>/);
});
test('invite creation defaults to share link not email, snapshots personal message/template, requires intended verified email for acceptance', async () => {
  const { run, store } = harness();
  const created = await run('alice', 'createFriendInvitation', {
    email: 'bob@example.invalid',
    greeting: 'Train together',
  });
  assert.equal(created.mailQueued, false);
  assert.equal(
    [...store.keys()].filter((k) => k.startsWith('mail/')).length,
    0
  );
  assert.match(created.url, /page=dashboard&friendInvite=/);
  const view = await run('bob', 'inspectFriendInvitation', { id: created.id });
  assert.equal(view.greeting, 'Train together');
  assert.equal(view.inviterName, 'alice');
  await assert.rejects(
    () => run('eve', 'acceptFriendInvitation', { id: created.id }),
    /unavailable/
  );
  await run('bob', 'acceptFriendInvitation', { id: created.id });
  const relation = [...store.entries()].find(([p]) =>
    p.startsWith('friendships/')
  )[1];
  assert.equal(relation.status, 'accepted');
  assert.deepEqual(relation.members, ['alice', 'bob']);
  assert.equal(relation.weeklyWorkouts, undefined);
  await assert.rejects(
    () => run('bob', 'acceptFriendInvitation', { id: created.id }),
    /unavailable/
  );
});
test('owner only can enable email queue; queueing is not delivery and only known provider success maps to status', async () => {
  const { run, store } = harness();
  await assert.rejects(
    () => run('alice', 'saveInvitationTemplate', DEFAULT_INVITATION_TEMPLATE),
    /Administrator/
  );
  await run('owner', 'saveInvitationTemplate', {
    ...DEFAULT_INVITATION_TEMPLATE,
    emailEnabled: true,
  });
  const created = await run('alice', 'createFriendInvitation', {
    email: 'bob@example.invalid',
    greeting: 'Hi',
  });
  assert.equal(created.mailQueued, true);
  assert.equal(created.delivery, 'unconfirmed');
  assert.equal(store.get(`mail/${created.id}`).to[0], 'bob@example.invalid');
  assert.equal(
    (await run('alice', 'listFriendInvitations')).invites[0].mailState,
    'PENDING'
  );
  store.get(`mail/${created.id}`).delivery = { state: 'SUCCESS' };
  assert.equal(
    (await run('alice', 'listFriendInvitations')).invites[0].mailState,
    'SUCCESS'
  );
  assert.equal((await run('eve', 'listFriendInvitations')).invites.length, 0);
});
test('cancelled, expired and blocked invitations cannot restore friendship; quota rejects excess sends', async () => {
  const { run, store, now } = harness();
  let created = await run('alice', 'createFriendInvitation', {
    email: 'bob@example.invalid',
  });
  await assert.rejects(
    () => run('eve', 'cancelFriendInvitation', { id: created.id }),
    /unavailable/
  );
  await run('alice', 'cancelFriendInvitation', { id: created.id });
  await assert.rejects(
    () => run('bob', 'acceptFriendInvitation', { id: created.id }),
    /unavailable/
  );
  created = await run('alice', 'createFriendInvitation', {
    email: 'bob@example.invalid',
  });
  await assert.rejects(
    () =>
      run(
        'bob',
        'acceptFriendInvitation',
        { id: created.id },
        'bob@example.invalid',
        now + 8 * 86400000
      ),
    /unavailable/
  );
  const { friendshipId } = await import('./friendMessages.js');
  store.set(`friendships/${friendshipId('alice', 'bob')}`, {
    blockedBy: ['bob'],
  });
  await assert.rejects(
    () => run('bob', 'acceptFriendInvitation', { id: created.id }),
    /blocked/
  );
  const day = new Date(now).toISOString().slice(0, 10);
  store.set(`friendInviteLimits/alice_${day}`, { count: 10 });
  await assert.rejects(
    () =>
      run('alice', 'createFriendInvitation', { email: 'new@example.invalid' }),
    /limit/
  );
});

test('repeating a client invitation ID does not duplicate mail or increment quota, and another inviter cannot reuse it', async () => {
  const { run, store } = harness();
  const { randomUUID } = await import('node:crypto');
  const id = `${randomUUID()}-${randomUUID()}`;
  await run('owner', 'saveInvitationTemplate', {
    ...DEFAULT_INVITATION_TEMPLATE,
    emailEnabled: true,
  });
  await run('alice', 'createFriendInvitation', {
    id,
    email: 'bob@example.invalid',
    greeting: 'Hi',
  });
  const retry = await run('alice', 'createFriendInvitation', {
    id,
    email: 'bob@example.invalid',
    greeting: 'Hi',
  });
  assert.equal(retry.alreadyCreated, true);
  assert.equal(
    [...store.keys()].filter((k) => k.startsWith('mail/')).length,
    1
  );
  assert.equal(
    [...store.entries()].find(([p]) => p.startsWith('friendInviteLimits/'))[1]
      .count,
    1
  );
  await assert.rejects(
    () =>
      run('eve', 'createFriendInvitation', {
        id,
        email: 'bob@example.invalid',
        greeting: 'Hi',
      }),
    /unavailable/
  );
});
