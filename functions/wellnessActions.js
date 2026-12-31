import { text, integer } from './domain.js';
import { memberId, PRIVATE_DEFAULT, memberGamification } from './memberData.js';
import {
  FEATURE_DEFAULTS,
  WELLNESS_DEFAULT,
  validateFeatures,
  validateWellness,
  familyActive,
  recoveryFocus,
} from './wellnessDomain.js';
import { foodDetails, searchFoods, foodRecipe } from './foodData.js';
const ACTIONS = [
  'featureSettings',
  'saveFeatureSettings',
  'readWellness',
  'saveWellness',
  'foodSearch',
  'foodDetails',
  'foodRecipe',
  'familyStatus',
  'familyAccess',
  'createFamily',
  'inviteFamily',
  'acceptFamily',
  'removeFamilyMember',
  'listFamilies',
  'activateFamily',
  'requestAccountDeletion',
  'coachContext',
  'listPrivacyRequests',
];
export async function effectiveFamilyPlan(db, uid, now) {
  const membership = (await db.doc(`familyMemberships/${uid}`).get()).data();
  if (!membership?.familyId) return null;
  const f = (
    await db.doc(`families/${memberId(membership.familyId)}`).get()
  ).data();
  return familyActive(f, now) && f.members?.includes(uid) ? f.plan : null;
}
export async function wellnessAction({
  action,
  payload,
  uid,
  identity,
  admin,
  db,
  now,
  fail,
  foods = { searchFoods, foodDetails, foodRecipe },
}) {
  if (!ACTIONS.includes(action)) return undefined;
  const today = new Date(now).toISOString().slice(0, 10);
  const settingsRef = db.doc('settings/memberFeatures');
  const config = () =>
    settingsRef.get().then((s) => s.data() || FEATURE_DEFAULTS);
  const ownerOnly = [
    'featureSettings',
    'saveFeatureSettings',
    'listFamilies',
    'activateFamily',
    'listPrivacyRequests',
  ];
  if (ownerOnly.includes(action) && !admin) fail('Administrator required.');
  const target = payload.uid ? memberId(payload.uid) : uid;
  if (
    target !== uid &&
    (!admin || !['readWellness', 'saveWellness'].includes(action))
  )
    fail('Private data belongs to its account.');
  const audit = (kind, t = uid) =>
    db
      .collection('memberAudit')
      .add({ actor: uid, target: t, action: kind, at: now });
  const stateRef = db.doc(`memberWellness/${target}`);
  async function rateFood(cost=1) {
    await db.runTransaction(async (tx) => {
      const r = db.doc(`foodUsage/${uid}`),
        s = (await tx.get(r)).data(),
        n = s?.window === Math.floor(now / 60000) ? s.count : 0;
      if (n + cost > 40) fail('Food request limit reached. Wait one minute.');
      tx.set(r, { window: Math.floor(now / 60000), count: n + cost });
    });
  }
  async function requireAdult() {
    const state = (await db.doc(`memberPrivate/${uid}`).get()).data()?.state;
    if (
      !state ||
      state.profile?.age < 18 ||
      !Number.isInteger(state.profile?.age)
    )
      fail(
        'Save an adult profile (18+) before using family membership or AI coaching.'
      );
  }

  if (action === 'listPrivacyRequests') {
    const page = await db
      .collection('privacyRequests')
      .orderBy('at', 'desc')
      .limit(100)
      .get();
    await audit('privacy-requests-read');
    return { items: page.docs.map((d) => ({ uid: d.id, ...d.data() })) };
  }
  if (action === 'featureSettings') return config();
  if (action === 'saveFeatureSettings') {
    const data = validateFeatures(payload);
    await db.runTransaction(async (tx) => {
      const old = await tx.get(settingsRef);
      if ((old.data()?.revision || 0) !== data.revision)
        fail('Settings changed. Reload before saving.');
      tx.set(settingsRef, { ...data, revision: data.revision + 1 });
      tx.create(db.collection('memberAudit').doc(), {
        actor: uid,
        target: uid,
        action: 'member-features-updated',
        at: now,
      });
    });
    return { ...data, revision: data.revision + 1 };
  }
  if (action === 'readWellness') {
    const snap = await stateRef.get();
    if (admin) await audit('wellness-read', target);
    return {
      state: snap.data()?.state || WELLNESS_DEFAULT,
      revision: snap.data()?.revision || 0,
    };
  }
  if (action === 'saveWellness') {
    await rateFood();
    const state = validateWellness(payload.state, today),
      revision = integer(payload.revision, 0, 1e8);
    const ids = [
      ...new Set(
        state.meals
          .flatMap((m) => m.ingredients.map((i) => i.foodId))
          .filter(Boolean)
      ),
    ];
    // Only source-issued snapshots are labelled Livsmedelsverket; never trust browser nutrition values.
    if (ids.length > 30)
      fail('Maximum 30 distinct source foods per saved plan.');
    const previous = (await stateRef.get()).data();
    if ((previous?.revision || 0) !== revision)
      fail(
        'Wellness data changed on another device. Export this draft and reload before saving.'
      );
    const savedFoods = new Map(
      (previous?.state?.meals || [])
        .flatMap((m) => m.ingredients)
        .filter((i) => i.foodId && i.source === 'Livsmedelsverket')
        .map((i) => [i.foodId, i])
    );
    const foodMap = new Map(
      await Promise.all(
        ids.map(async (id) => [
          id,
          savedFoods.get(id) || (await foods.foodDetails(id)),
        ])
      )
    );
    for (const m of state.meals)
      for (const i of m.ingredients)
        if (i.foodId) {
          const f = foodMap.get(i.foodId);
          i.name = f.name;
          i.per100 = f.per100;
        }
    await db.runTransaction(async (tx) => {
      const old = await tx.get(stateRef);
      if ((old.data()?.revision || 0) !== revision)
        fail(
          'Wellness data changed on another device. Export this draft and reload before saving.'
        );
      if (
        target !== uid &&
        state.coachConsent !== (old.data()?.state?.coachConsent || false)
      )
        fail('Only the member may change AI consent.');
      tx.set(stateRef, {
        ownerId: target,
        state,
        revision: revision + 1,
        updatedAt: now,
      });
      if (admin)
        tx.create(db.collection('memberAudit').doc(), {
          actor: uid,
          target,
          action: 'wellness-updated',
          at: now,
        });
    });
    return { state, revision: revision + 1 };
  }
  if (action === 'foodSearch' || action === 'foodDetails' || action==='foodRecipe') {
    // A recipe fans out to ingredient nutrient requests; reserve8 source units.
    await rateFood(action==='foodRecipe'?8:1);
    if(action==='foodRecipe')return await foods.foodRecipe(integer(payload.id,1,1000000));
    return action === 'foodSearch'
      ? { items: await foods.searchFoods(text(payload.query, 80)) }
      : await foods.foodDetails(integer(payload.id, 1, 1000000));
  }
  if (action === 'familyAccess')
    return { plan: await effectiveFamilyPlan(db, uid, now) };
  if (action === 'createFamily') {
    const cfg = await config();
    if (!cfg.family.enabled) fail('Family memberships are not enabled.');
    if (payload.adult !== true)
      fail('Family memberships require adult account holders.');
    await requireAdult();
    const id = uid,
      ref = db.doc(`families/${id}`),
      memberRef = db.doc(`familyMemberships/${uid}`);
    await db.runTransaction(async (tx) => {
      const [m, f] = await Promise.all([tx.get(memberRef), tx.get(ref)]);
      if (m.exists || f.exists) fail('A family membership already exists.');
      tx.create(ref, {
        ownerId: uid,
        members: [uid],
        status: 'pending-payment-review',
        seats: cfg.family.seats,
        plan: cfg.family.plan,
        paidUntil: 0,
        createdAt: now,
        revision: 0,
        terms: cfg.family.terms,
      });
      tx.create(memberRef, { familyId: id });
    });
    return { ok: true };
  }
  if (action === 'familyStatus') {
    const [m, cfg, invites] = await Promise.all([
      db.doc(`familyMemberships/${uid}`).get(),
      config(),
      db
        .collection('familyInvitations')
        .where('email', '==', identity.email.toLowerCase())
        .limit(50)
        .get(),
    ]);
    const id = m.data()?.familyId,
      f = id ? (await db.doc(`families/${memberId(id)}`).get()).data() : null;
    // Family payer receives membership identifiers only, never health/history/chat data.
    return {
      config: cfg.family,
      family: f
        ? {
            id,
            ownerId: f.ownerId,
            members: f.members,
            status: f.status,
            seats: f.seats,
            plan: f.plan,
            paidUntil: f.paidUntil,
            revision: f.revision,
            active: familyActive(f, now),
          }
        : null,
      invitations: invites.docs
        .filter(
          (d) => d.data().status === 'pending' && d.data().expiresAt > now
        )
        .map((d) => ({
          id: d.id,
          ownerName: d.data().ownerName,
          expiresAt: d.data().expiresAt,
        })),
      plan: await effectiveFamilyPlan(db, uid, now),
    };
  }
  if (action === 'listFamilies') {
    const cursor = payload.cursor ? memberId(payload.cursor) : null;
    let q = db.collection('families').orderBy('__name__').limit(50);
    if (cursor) q = q.startAfter(cursor);
    const page = await q.get();
    await audit('family-list');
    return {
      items: page.docs.map((d) => ({ id: d.id, ...d.data() })),
      cursor: page.docs.length === 50 ? page.docs.at(-1).id : null,
    };
  }
  if (action === 'activateFamily') {
    const id = memberId(payload.familyId),
      ref = db.doc(`families/${id}`),
      status = payload.active === true ? 'active' : 'suspended',
      seats = integer(payload.seats, 2, 6),
      plan = payload.plan;
    if (!['basic', 'pro'].includes(plan)) throw Error('Invalid family plan');
    if (payload.confirmed !== true)
      fail('Confirm review of the external payment or suspension decision.');
    const reference = text(payload.paymentReference, 200),
      paidUntil = Date.parse(payload.paidUntil);
    if (
      !Number.isFinite(paidUntil) ||
      paidUntil <= now ||
      paidUntil > now + 2 * 366 * 864e5
    )
      throw Error('Invalid family expiry');
    await db.runTransaction(async (tx) => {
      const f = await tx.get(ref);
      if (!f.exists) fail('Family not found.');
      if ((f.data().revision || 0) !== integer(payload.revision, 0, 1e8))
        fail('Family changed. Reload.');
      if (f.data().members.length > seats)
        fail('Remove surplus members before reducing seats.');
      tx.update(ref, {
        status,
        seats,
        plan,
        paidUntil,
        revision: (f.data().revision || 0) + 1,
        paymentReference: reference,
      });
      tx.create(db.collection('memberAudit').doc(), {
        actor: uid,
        target: id,
        action: 'family-entitlement-reviewed',
        at: now,
        status,
        paymentReference: reference,
      });
    });
    return { ok: true };
  }
  if (action === 'inviteFamily') {
    const email = text(payload.email, 200).toLowerCase();
    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      email === identity.email.toLowerCase()
    )
      throw Error('Invalid invitation email');
    const invitation = db.collection('familyInvitations').doc();
    await db.runTransaction(async (tx) => {
      const ref = db.doc(`families/${uid}`),
        snap = await tx.get(ref),
        f = snap.data();
      if (f?.ownerId !== uid || !familyActive(f, now))
        fail('An active paid family membership is required.');
      if (f.members.length >= f.seats) fail('No free family seats.');
      const day = f.inviteDay === today ? f.inviteCount : 0;
      if (day >= 10) fail('Daily family invitation limit reached.');
      tx.update(ref, { inviteDay: today, inviteCount: day + 1 });
      tx.create(invitation, {
        familyId: uid,
        email,
        ownerName: identity.displayName || 'Family member',
        status: 'pending',
        createdAt: now,
        expiresAt: now + 7 * 864e5,
      });
    });
    return { ok: true, id: invitation.id, delivery: 'in-app-only' };
  }
  if (action === 'acceptFamily') {
    if (payload.adult !== true) fail('Confirm you are an adult.');
    await requireAdult();
    const ref = db.doc(`familyInvitations/${memberId(payload.invitationId)}`),
      memberRef = db.doc(`familyMemberships/${uid}`);
    await db.runTransaction(async (tx) => {
      const [i, m] = await Promise.all([tx.get(ref), tx.get(memberRef)]),
        v = i.data();
      if (
        !v ||
        v.email !== identity.email.toLowerCase() ||
        v.status !== 'pending' ||
        v.expiresAt <= now
      )
        fail('Invitation unavailable for this verified account.');
      const familyRef = db.doc(`families/${memberId(v.familyId)}`),
        fs = await tx.get(familyRef),
        f = fs.data();
      if (m.exists) fail('Leave your current family before joining another.');
      if (!familyActive(f, now) || f.members.length >= f.seats)
        fail('Family expired or no seats available.');
      tx.update(familyRef, {
        members: [...f.members, uid],
        revision: (f.revision || 0) + 1,
      });
      tx.create(memberRef, { familyId: v.familyId });
      tx.update(ref, { status: 'accepted', acceptedBy: uid, acceptedAt: now });
    });
    return { ok: true };
  }
  if (action === 'removeFamilyMember') {
    const targetUid = memberId(payload.memberUid),
      membership = db.doc(`familyMemberships/${uid}`);
    await db.runTransaction(async (tx) => {
      const m = await tx.get(membership),
        id = m.data()?.familyId;
      if (!id) fail('Family unavailable.');
      const ref = db.doc(`families/${memberId(id)}`),
        fs = await tx.get(ref),
        f = fs.data();
      if (
        !f ||
        !f.members.includes(uid) ||
        !f.members.includes(targetUid) ||
        (f.ownerId !== uid && targetUid !== uid)
      )
        fail('Only the family owner can remove others.');
      if (targetUid === f.ownerId)
        fail(
          'Family owner must contact support to close or transfer membership.'
        );
      tx.update(ref, {
        members: f.members.filter((x) => x !== targetUid),
        revision: (f.revision || 0) + 1,
      });
      tx.delete(db.doc(`familyMemberships/${targetUid}`));
    });
    return { ok: true };
  }
  if (action === 'requestAccountDeletion') {
    if (payload.confirm !== true) fail('Confirm your deletion request.');
    await db
      .doc(`privacyRequests/${uid}`)
      .set({ uid, status: 'requested', at: now });
    await audit('account-deletion-requested');
    return { ok: true, status: 'requested-not-deleted' };
  }
  if (action === 'coachContext') {
    await requireAdult();
    const cfg = await config();
    if (!cfg.coach.enabled) fail('The assistant is not enabled yet.');
    const [member, wellness] = await Promise.all([
      db.doc(`memberPrivate/${uid}`).get(),
      stateRef.get(),
    ]);
    const w = wellness.data()?.state || WELLNESS_DEFAULT,
      p = member.data()?.state || PRIVATE_DEFAULT;
    if (!w.coachConsent) fail('Consent to the assistant is required.');
    // Minimise personal disclosure: no weight, measurements, photos, injuries, notes, friends or messages sent to the model.
    const stats = memberGamification(p, today),
      weekStart = new Date(Date.parse(today) - 6 * 864e5)
        .toISOString()
        .slice(0, 10);
    const context = {
      goal: w.goal,
      weeklyWorkoutDays: new Set(
        p.workouts
          .filter((x) => x.completed && x.date >= weekStart && x.date <= today)
          .map((x) => x.date)
      ).size,
      completedWorkouts: stats.completedWorkouts,
      recoveryAdvice: recoveryFocus(w, today),
      dataSource:
        'Saved self-reported workouts; no physical performance verification',
    };
    await db.runTransaction(async (tx) => {
      const a = db.doc(`coachUsage/${uid}`),
        b = db.doc(`coachGlobalUsage/${today}`),
        [as, bs] = await Promise.all([tx.get(a), tx.get(b)]),
        n = as.data()?.day === today ? as.data().count : 0,
        total = bs.data()?.count || 0;
      if (n >= cfg.coach.dailyLimit || total >= cfg.coach.globalDailyLimit)
        fail('Assistant daily limit reached. Try again tomorrow.');
      tx.set(a, { day: today, count: n + 1 });
      tx.set(b, { count: total + 1 });
    });
    return { context, model: cfg.coach.model };
  }
}
