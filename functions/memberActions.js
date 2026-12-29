import {
  PRIVATE_DEFAULT,
  memberId,
  validateMemberData,
  memberGamification,
  eligibleMemberNotices,
} from './memberData.js';
import { text, integer } from './domain.js';
const actions = [
  'readMemberData',
  'saveMemberData',
  'memberInbox',
  'listRealMembers',
  'createRealMember',
  'setRealMember',
  'listMemberAudit',
  'recordMemberAdminAction',
];
export async function memberAction({
  action,
  payload,
  uid,
  admin,
  db,
  userAuth,
  now,
  fail,
}) {
  if (!actions.includes(action)) return undefined;
  const ownerOnly = [
    'listRealMembers',
    'createRealMember',
    'setRealMember',
    'listMemberAudit',
    'recordMemberAdminAction',
  ].includes(action);
  if (ownerOnly && !admin) fail('Administrator required.');
  const target = payload.uid ? memberId(payload.uid) : uid;
  if (target !== uid && !admin)
    fail('Private member data belongs to its account.');
  const audit = async (kind) =>
    db
      .collection('memberAudit')
      .add({ actor: uid, target, action: kind, at: now });
  const ref = db.doc(`memberPrivate/${target}`),
    today = new Date(now).toISOString().slice(0, 10);
  if (action === 'recordMemberAdminAction') {
    if (payload.kind !== 'password-reset-requested')
      fail('Invalid audit action.');
    await audit('password-reset-requested');
    return { ok: true };
  }
  if (action === 'createRealMember') {
    const email = text(payload.email, 200).trim().toLowerCase(),
      displayName = text(payload.displayName, 120);
    // Never accept or set a caller-supplied password, email verification, role or paid plan.
    if ('password' in payload)
      fail('Members set their own passwords using Firebase reset emails.');
    let record;
    try {
      record = await userAuth.getUserByEmail(email);
    } catch (e) {
      if (e.code !== 'auth/user-not-found') throw e;
    }
    if (record) {
      await db
        .collection('memberAudit')
        .add({
          actor: uid,
          target: record.uid,
          action: 'member-create-existing',
          at: now,
        });
      return { ok: true, uid: record.uid, existing: true };
    }
    // Durable intent record exists even if Auth succeeds and Firestore later fails.
    const event = await db
      .collection('memberAudit')
      .add({ actor: uid, action: 'member-create-requested', at: now, email });
    record = await userAuth.createUser({
      email,
      displayName,
      emailVerified: false,
    });
    await event.update({
      target: record.uid,
      action: 'member-created',
      completedAt: Date.now(),
    });
    return { ok: true, uid: record.uid, existing: false };
  }
  if (action === 'listRealMembers') {
    const token =
      payload.pageToken === undefined
        ? undefined
        : text(payload.pageToken, 4000);
    const page = await userAuth.listUsers(50, token);
    await audit('member-list');
    return {
      members: page.users.map((u) => ({
        uid: u.uid,
        email: u.email || '',
        displayName: u.displayName || '',
        emailVerified: u.emailVerified,
        disabled: u.disabled,
        providers: u.providerData.map((p) => p.providerId),
      })),
      nextPageToken: page.pageToken || null,
    };
  }
  if (action === 'setRealMember') {
    const record = await userAuth.getUser(target);
    if (record.email === 'wigrund81@gmail.com')
      fail('Owner account cannot be disabled here.');
    if (typeof payload.disabled !== 'boolean') fail('Invalid account status.');
    const event = await db.collection('memberAudit').add({
      actor: uid,
      target,
      action: 'member-status-requested',
      disabled: payload.disabled,
      at: now,
    });
    await userAuth.updateUser(target, { disabled: payload.disabled });
    await userAuth.revokeRefreshTokens(target);
    await event.update({
      action: 'member-status-updated',
      completedAt: Date.now(),
    });
    return { ok: true };
  }
  if (action === 'listMemberAudit') {
    await audit('audit-read');
    const page = await db
      .collection('memberAudit')
      .orderBy('at', 'desc')
      .limit(100)
      .get();
    return { entries: page.docs.map((d) => ({ id: d.id, ...d.data() })) };
  }
  if (action === 'readMemberData') {
    const snap = await ref.get();
    if (admin) await audit('private-data-read');
    const data = snap.data();
    return {
      state: data?.state || PRIVATE_DEFAULT,
      revision: data?.revision || 0,
      gamification: memberGamification(data?.state || PRIVATE_DEFAULT, today),
    };
  }
  if (action === 'saveMemberData') {
    const state = validateMemberData(payload.state, target, today),
      revision = integer(payload.revision, 0, 100000000);
    const gamification = memberGamification(state, today);
    await db.runTransaction(async (tx) => {
      const existing = await tx.get(ref);
      if ((existing.data()?.revision || 0) !== revision)
        fail(
          'Member data changed on another device. Reload before retrying; your unsaved changes remain.'
        );
      tx.set(ref, {
        ownerId: target,
        state,
        revision: revision + 1,
        gamification,
        updatedAt: now,
        updatedBy: uid,
      });
      if (admin)
        tx.create(db.collection('memberAudit').doc(), {
          actor: uid,
          target,
          action: 'private-data-updated',
          at: now,
        });
    });
    return { ok: true, revision: revision + 1, gamification };
  }
  if (action === 'memberInbox') {
    const [snap, all, mine, challenges] = await Promise.all([
      ref.get(),
      db
        .collection('notificationCampaigns')
        .where('audienceUid', '==', 'all')
        .limit(100)
        .get(),
      db
        .collection('notificationCampaigns')
        .where('audienceUid', '==', target)
        .limit(100)
        .get(),
      db
        .collection('challenges')
        .where('members', 'array-contains', target)
        .limit(100)
        .get(),
    ]);
    if (admin && target !== uid) await audit('member-inbox-read');
    const notices = [...all.docs, ...mine.docs].map((d) => ({
      id: d.id,
      ...d.data(),
    }));
    return {
      items: eligibleMemberNotices(
        notices,
        target,
        snap.data()?.state || PRIVATE_DEFAULT,
        challenges.docs.map((d) => d.data()),
        today,
        now
      ),
      evaluatedAt: now,
      source: 'server-saved-activity',
      truncated: all.docs.length === 100 || mine.docs.length === 100,
    };
  }
}
