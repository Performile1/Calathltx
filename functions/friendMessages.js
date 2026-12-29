import { text, integer } from './domain.js';
import { memberId } from './memberData.js';
const actions = new Set([
  'friendOverview',
  'requestFriend',
  'respondFriend',
  'blockFriend',
  'sendFriendMessage',
  'readFriendMessages',
  'reportFriendMessage',
]);
export const friendshipId = (a, b) =>
  Buffer.from(JSON.stringify([memberId(a), memberId(b)].sort())).toString(
    'base64url'
  );
export function canMessage(relation, uid) {
  return (
    relation?.members?.includes(uid) &&
    relation.status === 'accepted' &&
    relation.blockedBy?.length === 0
  );
}
function participant(r, uid) {
  return r?.members?.includes(uid);
}
function requestId(value) {
  if (typeof value !== 'string' || !/^[a-zA-Z0-9_-]{8,80}$/.test(value))
    throw new Error('Invalid message ID');
  return value;
}
export async function friendAction({
  action,
  payload,
  uid,
  db,
  userAuth,
  now,
  fail,
  admin,
}) {
  if (!actions.has(action)) return undefined;
  const memberUid =
    payload.memberUid === undefined ? uid : memberId(payload.memberUid);
  if (
    memberUid !== uid &&
    (!admin || !['friendOverview', 'readFriendMessages'].includes(action))
  )
    fail('Cannot act as another member.');
  const auditRead = async () => {
    if (admin)
      await db
        .collection('memberAudit')
        .add({
          actor: uid,
          target: memberUid,
          action: `friend-owner-read:${action}`,
          at: now,
        });
  };
  if (action === 'friendOverview') {
    const page = await db
      .collection('friendships')
      .where('members', 'array-contains', memberUid)
      .limit(100)
      .get();
    await auditRead();
    return {
      friends: page.docs.map((d) => ({ id: d.id, ...d.data() })),
      truncated: page.docs.length === 100,
    };
  }
  const other = memberId(payload.friendUid);
  if (other === memberUid) fail('Choose another member.');
  const id = friendshipId(memberUid, other),
    ref = db.doc(`friendships/${id}`);
  if (action === 'requestFriend') {
    // No email search or public directory. Recipient must share their UID deliberately.
    const me = await userAuth.getUser(uid);
    let recipient;
    try {
      recipient = await userAuth.getUser(other);
    } catch {
      fail('Friend request cannot be sent.');
    }
    if (!recipient?.emailVerified || recipient.disabled)
      fail('Friend request cannot be sent.');
    const day = new Date(now).toISOString().slice(0, 10),
      quota = db.doc(`friendRequestLimits/${uid}_${day}`);
    return db.runTransaction(async (tx) => {
      const [old, q] = await Promise.all([tx.get(ref), tx.get(quota)]);
      const r = old.data();
      if (r?.blockedBy?.length) fail('Friend request cannot be sent.');
      if (r?.status === 'accepted' || r?.status === 'pending')
        return { ok: true, alreadyExists: true };
      if (r?.updatedAt && now - r.updatedAt < 86400000)
        fail('Wait before sending another request.');
      if ((q.data()?.count || 0) >= 20)
        fail('Daily friend request limit reached.');
      tx.set(quota, { count: (q.data()?.count || 0) + 1, at: now });
      tx.set(ref, {
        members: [uid, other].sort(),
        requestedBy: uid,
        status: 'pending',
        blockedBy: [],
        names: {
          [uid]: (me.displayName || 'Member').slice(0, 120),
          [other]: (recipient.displayName || 'Member').slice(0, 120),
        },
        createdAt: r?.createdAt || now,
        updatedAt: now,
        lastSent: {},
      });
      return { ok: true };
    });
  }
  if (action === 'respondFriend' || action === 'blockFriend') {
    return db.runTransaction(async (tx) => {
      const snap = await tx.get(ref),
        r = snap.data();
      if (!participant(r, uid)) fail('Friend relationship unavailable.');
      if (action === 'blockFriend') {
        if (typeof payload.blocked !== 'boolean')
          fail('Invalid block setting.');
        const blockedBy = payload.blocked
          ? [...new Set([...r.blockedBy, uid])]
          : r.blockedBy.filter((v) => v !== uid);
        tx.update(ref, { blockedBy, status: 'closed', updatedAt: now });
        return { ok: true };
      }
      if (r.status !== 'pending' || r.requestedBy === uid || r.blockedBy.length)
        fail('Only the recipient can answer a pending request.');
      if (typeof payload.accept !== 'boolean')
        fail('Invalid request response.');
      tx.update(ref, {
        status: payload.accept ? 'accepted' : 'closed',
        updatedAt: now,
      });
      return { ok: true };
    });
  }
  if (action === 'sendFriendMessage') {
    const body = text(payload.body, 2000),
      messageId = requestId(payload.messageId),
      msg = db.doc(`friendships/${id}/messages/${messageId}`),
      day = new Date(now).toISOString().slice(0, 10),
      quota = db.doc(`friendMessageLimits/${uid}_${day}`);
    return db.runTransaction(async (tx) => {
      const [rel, old, q] = await Promise.all([
        tx.get(ref),
        tx.get(msg),
        tx.get(quota),
      ]);
      const r = rel.data();
      if (!canMessage(r, uid))
        fail('Messaging requires an accepted friendship and no blocks.');
      if (old.exists) {
        if (old.data().sender !== uid) fail('Message ID unavailable.');
        return { ok: true, messageId, alreadySent: true };
      }
      if (now - (r.lastSent?.[uid] || 0) < 2000)
        fail('Wait a moment before sending again.');
      if ((q.data()?.count || 0) >= 200) fail('Daily message limit reached.');
      tx.create(msg, { sender: uid, body, createdAt: now });
      tx.set(quota, { count: (q.data()?.count || 0) + 1, at: now });
      tx.update(ref, {
        lastSent: { ...r.lastSent, [uid]: now },
        updatedAt: now,
      });
      return { ok: true, messageId };
    });
  }
  if (action === 'readFriendMessages') {
    const snap = await ref.get(),
      r = snap.data();
    if (!participant(r, memberUid)) fail('Private conversation unavailable.');
    await auditRead();
    let query = ref
      .collection('messages')
      .orderBy('createdAt', 'desc')
      .orderBy('__name__', 'desc');
    if (payload.cursor) {
      const c = payload.cursor;
      integer(c.createdAt, 0, Number.MAX_SAFE_INTEGER);
      requestId(c.id);
      query = query.startAfter(c.createdAt, c.id);
    }
    const page = await query.limit(51).get(),
      docs = page.docs.slice(0, 50),
      last = docs.at(-1);
    return {
      messages: docs.map((d) => ({ id: d.id, ...d.data() })),
      nextCursor:
        page.docs.length > 50
          ? { createdAt: last.data().createdAt, id: last.id }
          : null,
    };
  }
  if (action === 'reportFriendMessage') {
    const messageId = requestId(payload.messageId),
      reason = text(payload.reason, 1000),
      rel = await ref.get();
    if (!participant(rel.data(), uid))
      fail('Private conversation unavailable.');
    const msg = await ref.collection('messages').doc(messageId).get();
    if (!msg.exists) fail('Message unavailable.');
    // Explicit report shares only that message with the site owner for review.
    await db.doc(`friendMessageReports/${id}_${messageId}_${uid}`).set({
      reporter: uid,
      friendUid: other,
      friendshipId: id,
      messageId,
      reason,
      message: msg.data(),
      at: now,
    });
    return { ok: true };
  }
}
