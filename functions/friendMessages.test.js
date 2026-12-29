import { test } from 'node:test';
import assert from 'node:assert/strict';
import { friendAction, friendshipId, canMessage } from './friendMessages.js';
const fail = (m) => {
  throw new Error(m);
};
function harness() {
  const store = new Map();
  const ref = (path) => ({
    path,
    id: path.split('/').at(-1),
    get: async () => snap(path),
    collection: (name) => query(`${path}/${name}`),
    set: async (d) => store.set(path, d),
  });
  const snap = (path) => ({
    exists: store.has(path),
    id: path.split('/').at(-1),
    data: () => store.get(path),
  });
  function query(path) {
    let where = null,
      sort = [],
      cursor = null,
      count = 999;
    return {
      where(f, o, v) {
        where = [f, o, v];
        return this;
      },
      orderBy(f, d) {
        sort.push([f, d]);
        return this;
      },
      startAfter(t, id) {
        cursor = { t, id };
        return this;
      },
      limit(n) {
        count = n;
        return this;
      },
      doc: (id) => ref(`${path}/${id || 'auto'}`),
      add: async (d) => {
        store.set(`${path}/audit-${store.size}`, d);
      },
      get: async () => ({
        docs: [...store]
          .filter(
            ([p, d]) =>
              p.startsWith(path + '/') &&
              p.split('/').length === path.split('/').length + 1 &&
              (!where || d[where[0]]?.includes(where[2]))
          )
          .map(([p]) => snap(p))
          .sort(
            (a, b) =>
              b.data().createdAt - a.data().createdAt ||
              b.id.localeCompare(a.id)
          )
          .filter(
            (d) =>
              !cursor ||
              d.data().createdAt < cursor.t ||
              (d.data().createdAt === cursor.t && d.id < cursor.id)
          )
          .slice(0, count),
      }),
    };
  }
  const db = {
    doc: ref,
    collection: query,
    runTransaction: async (fn) => {
      const writes = [];
      const result = await fn({
        get: (r) => r.get(),
        set: (r, d) => writes.push(() => store.set(r.path, d)),
        create: (r, d) => {
          if (store.has(r.path)) throw Error('exists');
          writes.push(() => store.set(r.path, d));
        },
        update: (r, d) =>
          writes.push(() => store.set(r.path, { ...store.get(r.path), ...d })),
      });
      writes.forEach((w) => w());
      return result;
    },
  };
  const userAuth = {
    getUser: async (uid) => {
      if (!['alice', 'bob', 'eve', 'owner'].includes(uid))
        throw Error('No user');
      return { displayName: uid, emailVerified: true, disabled: false };
    },
  };
  const run = (uid, action, payload = {}, now = 1800000000000) =>
    friendAction({
      uid,
      action,
      payload,
      now,
      admin: uid === 'owner',
      db,
      userAuth,
      fail,
    });
  return { store, run };
}
test('friend IDs canonicalize pair without delimiter collisions and no pending/blocked relationship can send', () => {
  assert.equal(friendshipId('alice', 'bob'), friendshipId('bob', 'alice'));
  assert.notEqual(friendshipId('a_b', 'c'), friendshipId('a', 'b_c'));
  assert.equal(
    canMessage(
      { members: ['alice', 'bob'], status: 'pending', blockedBy: [] },
      'alice'
    ),
    false
  );
  assert.equal(
    canMessage(
      { members: ['alice', 'bob'], status: 'accepted', blockedBy: ['bob'] },
      'alice'
    ),
    false
  );
  assert.equal(
    canMessage(
      { members: ['alice', 'bob'], status: 'accepted', blockedBy: [] },
      'eve'
    ),
    false
  );
});
test('mutual acceptance, idempotent sends, server sender identity, rate limits and block/unblock are enforced', async () => {
  const { run, store } = harness();
  await run('alice', 'requestFriend', { friendUid: 'bob' });
  await assert.rejects(
    () => run('alice', 'respondFriend', { friendUid: 'bob', accept: true }),
    /recipient/
  );
  await assert.rejects(
    () =>
      run('alice', 'sendFriendMessage', {
        friendUid: 'bob',
        messageId: 'message-1',
        body: 'Hi',
      }),
    /accepted/
  );
  await run('bob', 'respondFriend', { friendUid: 'alice', accept: true });
  await run('alice', 'sendFriendMessage', {
    friendUid: 'bob',
    messageId: 'message-1',
    body: 'Hi',
    sender: 'eve',
  });
  const duplicate = await run('alice', 'sendFriendMessage', {
    friendUid: 'bob',
    messageId: 'message-1',
    body: 'Changed text',
  });
  assert.equal(duplicate.alreadySent, true);
  await assert.rejects(
    () =>
      run('alice', 'sendFriendMessage', {
        friendUid: 'bob',
        messageId: 'message-2',
        body: 'Fast',
      }),
    /moment/
  );
  const read = await run('bob', 'readFriendMessages', { friendUid: 'alice' });
  assert.deepEqual(
    read.messages.map((m) => [m.sender, m.body]),
    [['alice', 'Hi']]
  );
  await run('bob', 'blockFriend', { friendUid: 'alice', blocked: true });
  await assert.rejects(
    () =>
      run(
        'alice',
        'sendFriendMessage',
        { friendUid: 'bob', messageId: 'message-3', body: 'No' },
        1800000005000
      ),
    /accepted/
  );
  await assert.rejects(
    () => run('alice', 'requestFriend', { friendUid: 'bob' }),
    /cannot be sent/
  );
  await run('alice', 'blockFriend', { friendUid: 'bob', blocked: false });
  assert.deepEqual(
    store.get(`friendships/${friendshipId('alice', 'bob')}`).blockedBy,
    ['bob']
  );
  assert.equal(
    (await run('bob', 'readFriendMessages', { friendUid: 'alice' })).messages
      .length,
    1
  );
});
test('ordinary users cannot inspect or send as another member; owner reads are audited, never send impersonation', async () => {
  const { run, store } = harness();
  await run('alice', 'requestFriend', { friendUid: 'bob' });
  await run('bob', 'respondFriend', { friendUid: 'alice', accept: true });
  await assert.rejects(
    () =>
      run('eve', 'readFriendMessages', {
        memberUid: 'alice',
        friendUid: 'bob',
      }),
    /another member/
  );
  await assert.rejects(
    () =>
      run('owner', 'sendFriendMessage', {
        memberUid: 'alice',
        friendUid: 'bob',
        messageId: 'message-1',
        body: 'fake',
      }),
    /another member/
  );
  await run('owner', 'readFriendMessages', {
    memberUid: 'alice',
    friendUid: 'bob',
  });
  assert.ok(
    [...store.values()].some(
      (d) =>
        d.action === 'friend-owner-read:readFriendMessages' &&
        d.target === 'alice'
    )
  );
  assert.equal((await run('eve', 'friendOverview')).friends.length, 0);
});
test('history pages beyond 50 and reports share only selected message with owner', async () => {
  const { run, store } = harness();
  await run('alice', 'requestFriend', { friendUid: 'bob' });
  await run('bob', 'respondFriend', { friendUid: 'alice', accept: true });
  const id = friendshipId('alice', 'bob');
  for (let i = 0; i < 55; i++)
    store.set(
      `friendships/${id}/messages/message-${String(i).padStart(3, '0')}`,
      { sender: 'alice', body: `Text ${i}`, createdAt: 1800000000000 + i }
    );
  const first = await run('bob', 'readFriendMessages', { friendUid: 'alice' });
  assert.equal(first.messages.length, 50);
  const second = await run('bob', 'readFriendMessages', {
    friendUid: 'alice',
    cursor: first.nextCursor,
  });
  assert.equal(second.messages.length, 5);
  assert.equal(
    new Set([...first.messages, ...second.messages].map((m) => m.id)).size,
    55
  );
  await run('bob', 'reportFriendMessage', {
    friendUid: 'alice',
    messageId: 'message-001',
    reason: 'Unwanted',
  });
  assert.equal(
    [...store].filter(([p]) => p.startsWith('friendMessageReports/')).length,
    1
  );
  await assert.rejects(
    () =>
      run('eve', 'reportFriendMessage', {
        friendUid: 'alice',
        messageId: 'message-001',
        reason: 'spy',
      }),
    /unavailable/
  );
});
test('daily request/message quotas and body bounds refuse writes', async () => {
  const { run, store } = harness();
  const day = new Date(1800000000000).toISOString().slice(0, 10);
  store.set(`friendRequestLimits/alice_${day}`, { count: 20 });
  await assert.rejects(
    () => run('alice', 'requestFriend', { friendUid: 'bob' }),
    /limit/
  );
  store.delete(`friendRequestLimits/alice_${day}`);
  await run('alice', 'requestFriend', { friendUid: 'bob' });
  await run('bob', 'respondFriend', { friendUid: 'alice', accept: true });
  store.set(`friendMessageLimits/alice_${day}`, { count: 200 });
  await assert.rejects(
    () =>
      run('alice', 'sendFriendMessage', {
        friendUid: 'bob',
        messageId: 'message-1',
        body: 'No',
      }),
    /limit/
  );
  await assert.rejects(
    () =>
      run('alice', 'sendFriendMessage', {
        friendUid: 'bob',
        messageId: 'message-2',
        body: 'x'.repeat(2001),
      }),
    /Invalid text/
  );
});
