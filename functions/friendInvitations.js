import { randomUUID } from 'node:crypto';
import { text } from './domain.js';
import { friendshipId } from './friendMessages.js';
export const DEFAULT_INVITATION_TEMPLATE = {
  title: 'Träna med mig / Train with me',
  body: 'Bygg en träningsrutin tillsammans på Calathltx. / Build a workout routine together on Calathltx.',
  button: 'Acceptera inbjudan / Accept invitation',
  footer:
    'Inbjudan gäller i 7 dagar. Verifierad inloggning krävs. / Valid for 7 days. Verified sign-in required.',
  accent: '#f97316',
  imageUrl: '',
  emailEnabled: false,
};
export function invitationTemplate(input) {
  const color = text(input.accent, 7);
  if (!/^#[0-9a-fA-F]{6}$/.test(color)) throw Error('Invalid invitation color');
  const imageUrl = input.imageUrl || '';
  if (
    typeof imageUrl !== 'string' ||
    imageUrl.length > 2000 ||
    (imageUrl && !/^https:\/\/[^\s\\]+$/.test(imageUrl))
  )
    throw Error('Invalid invitation image');
  if (imageUrl) {
    const u = new URL(imageUrl);
    if (u.username || u.password) throw Error('Invalid invitation image');
  }
  return {
    title: text(input.title, 150),
    body: text(input.body, 2000),
    button: text(input.button, 100),
    footer: text(input.footer, 1000),
    accent: color,
    imageUrl,
    emailEnabled: input.emailEnabled === true,
  };
}
const escape = (s) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        c
      ]
  );
export function invitationEmail(template, inviter, greeting, url) {
  return {
    subject: template.title,
    text: `${inviter}\n\n${template.body}\n\n${greeting}\n\n${template.button}: ${url}\n\n${template.footer}`,
    html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;border-top:6px solid ${template.accent};padding:24px">${template.imageUrl ? `<img alt="" style="max-width:100%" src="${escape(template.imageUrl)}">` : ''}<h1>${escape(template.title)}</h1><p>${escape(inviter)}</p><p style="white-space:pre-wrap">${escape(template.body)}</p><p style="white-space:pre-wrap">${escape(greeting)}</p><p><a style="background:${template.accent};color:#000;padding:12px;display:inline-block" href="${escape(url)}">${escape(template.button)}</a></p><p>${escape(template.footer)}</p></div>`,
  };
}
const tokenId = (v) => {
  if (typeof v !== 'string' || !/^[a-f0-9-]{73}$/.test(v))
    throw Error('Invalid invitation ID');
  return v;
};
export async function invitationAction({
  action,
  payload,
  uid,
  identity,
  admin,
  db,
  now,
  fail,
}) {
  if (
    ![
      'getInvitationTemplate',
      'saveInvitationTemplate',
      'createFriendInvitation',
      'listFriendInvitations',
      'inspectFriendInvitation',
      'acceptFriendInvitation',
      'cancelFriendInvitation',
    ].includes(action)
  )
    return undefined;
  const settings = db.doc('settings/friendInvitations');
  if (action === 'getInvitationTemplate') {
    const s = await settings.get();
    return { template: s.data() || DEFAULT_INVITATION_TEMPLATE };
  }
  if (action === 'saveInvitationTemplate') {
    if (!admin) fail('Administrator required.');
    const template = invitationTemplate(payload);
    await db.runTransaction(async (tx) => {
      tx.set(settings, template);
      tx.create(db.collection('memberAudit').doc(), {
        actor: uid,
        target: uid,
        action: 'invitation-template-updated',
        at: now,
      });
    });
    return { ok: true, template };
  }
  if (action === 'createFriendInvitation') {
    const email = text(payload.email, 200).toLowerCase();
    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      email === identity.email?.toLowerCase()
    )
      throw Error('Invalid invitation email');
    const greeting =
      typeof payload.greeting === 'string' ? payload.greeting.trim() : '';
    if (greeting.length > 1000) throw Error('Invalid invitation greeting');
    const inviteId = payload.id
        ? tokenId(payload.id)
        : `${randomUUID()}-${randomUUID()}`,
      ref = db.doc(`friendInvitations/${inviteId}`),
      quota = db.doc(
        `friendInviteLimits/${uid}_${new Date(now).toISOString().slice(0, 10)}`
      );
    return db.runTransaction(async (tx) => {
      const [s, q, existing] = await Promise.all([
        tx.get(settings),
        tx.get(quota),
        tx.get(ref),
      ]);
      if (existing.exists) {
        const previous = existing.data();
        if (
          previous.inviterUid !== uid ||
          previous.recipientEmail !== email ||
          previous.greeting !== greeting
        )
          fail('Invitation ID unavailable.');
        return {
          ok: true,
          id: inviteId,
          url: `https://calathltx.vercel.app/?page=dashboard&friendInvite=${inviteId}`,
          mailQueued: previous.mailQueued,
          delivery: 'unconfirmed',
          alreadyCreated: true,
        };
      }
      const template = invitationTemplate(
        s.data() || DEFAULT_INVITATION_TEMPLATE
      );
      if ((q.data()?.count || 0) >= 10) fail('Daily invitation limit reached.');
      const url = `https://calathltx.vercel.app/?page=dashboard&friendInvite=${inviteId}`;
      const record = {
        inviterUid: uid,
        inviterName: (identity.displayName || 'Member').slice(0, 120),
        recipientEmail: email,
        greeting,
        template,
        createdAt: now,
        expiresAt: now + 7 * 86400000,
        status: 'pending',
        mailQueued: template.emailEnabled,
      };
      tx.create(ref, record);
      tx.set(quota, { count: (q.data()?.count || 0) + 1, at: now });
      if (template.emailEnabled)
        tx.create(db.doc(`mail/${inviteId}`), {
          to: [email],
          message: invitationEmail(template, record.inviterName, greeting, url),
        });
      return {
        ok: true,
        id: inviteId,
        url,
        mailQueued: template.emailEnabled,
        delivery: 'unconfirmed',
      };
    });
  }
  if (action === 'listFriendInvitations') {
    const page = await db
      .collection('friendInvitations')
      .where('inviterUid', '==', uid)
      .limit(100)
      .get();
    const invites = await Promise.all(
      page.docs.map(async (d) => {
        const r = d.data(),
          mail = r.mailQueued ? await db.doc(`mail/${d.id}`).get() : null;
        const state = mail?.data()?.delivery?.state;
        return {
          id: d.id,
          email: r.recipientEmail,
          status: r.status==='pending'&&r.expiresAt<now?'expired':r.status,
          expiresAt: r.expiresAt,
          mailState: ['SUCCESS', 'ERROR', 'PROCESSING', 'PENDING'].includes(
            state
          )
            ? state
            : r.mailQueued
              ? 'PENDING'
              : 'NOT_QUEUED',
        };
      })
    );
    return { invites };
  }
  const id = tokenId(payload.id),
    ref = db.doc(`friendInvitations/${id}`);
  if (action === 'cancelFriendInvitation')
    return db.runTransaction(async (tx) => {
      const s = await tx.get(ref),
        r = s.data();
      if (r?.inviterUid !== uid || r.status !== 'pending')
        fail('Invitation unavailable.');
      tx.update(ref, { status: 'cancelled', updatedAt: now });
      return { ok: true };
    });
  if (action === 'inspectFriendInvitation') {
    const snap = await ref.get(),
      r = snap.data();
    if (
      !r ||
      r.status !== 'pending' ||
      r.expiresAt < now ||
      identity.email?.toLowerCase() !== r.recipientEmail
    )
      fail('Invitation unavailable for this verified account.');
    return {
      inviterName: r.inviterName,
      greeting: r.greeting,
      template: r.template,
      expiresAt: r.expiresAt,
    };
  }
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref),
      r = snap.data();
    if (
      !r ||
      r.status !== 'pending' ||
      r.expiresAt < now ||
      identity.email?.toLowerCase() !== r.recipientEmail ||
      r.inviterUid === uid
    )
      fail('Invitation unavailable for this verified account.');
    const relation = db.doc(`friendships/${friendshipId(uid, r.inviterUid)}`),
      old = await tx.get(relation);
    if (old.data()?.blockedBy?.length) fail('Friendship blocked.');
    tx.set(relation, {
      members: [uid, r.inviterUid].sort(),
      names: {
        [uid]: (identity.displayName || 'Member').slice(0, 120),
        [r.inviterUid]: r.inviterName,
      },
      requestedBy: r.inviterUid,
      status: 'accepted',
      blockedBy: [],
      createdAt: old.data()?.createdAt || now,
      updatedAt: now,
      lastSent: old.data()?.lastSent || {},
    });
    tx.update(ref, { status: 'accepted', acceptedBy: uid, acceptedAt: now });
    return { ok: true };
  });
}
