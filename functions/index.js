import {mealPartnerAction} from './mealPartners.js';
import { wellnessAction } from './wellnessActions.js';
import {commerceAction} from './commercePolicy.js';
import {invitationAction} from './friendInvitations.js';
import {friendAction} from './friendMessages.js';
import { onDocumentWrittenWithAuthContext } from 'firebase-functions/v2/firestore';
import { cmsAuditEvent } from './cmsAudit.js';
import { memberAction } from './memberActions.js';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';
import {
  DEFAULT_SURVEY,
  validateSurvey,
  activeSurvey,
  validateSurveyAnswers,
  surveyGrantMonths,
  canSurveyCheckIn,
  listSurveyResponses,
} from './signupSurvey.js';
import { isOwnerToken } from './ownerPolicy.js';
import { validateNotice, validateCoupon, couponPreview } from './marketing.js';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore, FieldPath } from 'firebase-admin/firestore';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { readFileSync } from 'node:fs';
import {
  addMonths,
  canClaim,
  date,
  integer,
  text,
  validateSettings,
} from './domain.js';

initializeApp();
const { databaseId } = JSON.parse(
  readFileSync(new URL('./database.json', import.meta.url))
);
const db = getFirestore(databaseId);
const defaults = {
  campaign: {
    id: 'launch-2026',
    enabled: true,
    months: 3,
    endsAt: '2027-03-31',
  },
  sponsors: [],
  offers: [],
  videos: [],
};
const settingsRef = db.doc('settings/community');
const fail = (message) => {
  throw new HttpsError('failed-precondition', message);
};
const validId = (v) => {
  const id = text(v, 128);
  if (!/^[\w-]+$/.test(id)) throw new Error('Invalid ID');
  return id;
};

// All valuable state is server-written. Client workout logs never mint money-like points.
export const community = onCall(
  { region: 'us-central1', maxInstances: 10 },
  async (request) => {
    if (!request.auth?.token.email_verified)
      throw new HttpsError(
        'unauthenticated',
        'Sign in with a verified account.'
      );
    const uid = request.auth.uid;
    // Revocation/disabled-account check, not only an unexpired client token.
    const identity = await getAdminAuth().getUser(uid);
    if (
      identity.disabled ||
      !identity.emailVerified ||
      Date.parse(identity.tokensValidAfterTime || '') / 1000 >
        (request.auth.token.auth_time || 0)
    )
      throw new HttpsError('unauthenticated', 'Sign in again.');
    const { action, payload = {} } = request.data || {};
    const accountRef = db.doc(`communityAccounts/${uid}`);
    const now = Date.now(),
      today = new Date(now).toISOString().slice(0, 10);
    const admin =
      isOwnerToken(request.auth.token) &&
      identity.email === 'wigrund81@gmail.com' &&
      identity.emailVerified;
    const requireAdmin = () => {
      if (!admin)
        throw new HttpsError('permission-denied', 'Administrator required.');
    };
    try {
      if (
        admin &&
        action &&
        ![
          'authStatus',
          'memberInbox',
          'readMemberData',
          'saveMemberData',
          'listRealMembers',
          'createRealMember',
          'setRealMember',
          'listMemberAudit',
        ].includes(action)
      )
        await db.collection('memberAudit').add({
          actor: uid,
          target: uid,
          action: `callable-attempt:${String(action).slice(0, 80)}`,
          at: now,
        });
      const mealPartnersResult=await mealPartnerAction({action,payload,uid,admin,db,now,fail});if(mealPartnersResult!==undefined)return mealPartnersResult;
      const wellnessResult=await wellnessAction({action,payload,uid,identity,admin,db,now,fail});if(wellnessResult!==undefined)return wellnessResult;
      const commerceResult=await commerceAction({action,payload,uid,admin,db,now,fail});if(commerceResult!==undefined)return commerceResult;
      const invitationResult=await invitationAction({action,payload,uid,identity,admin,db,now,fail});
      if(invitationResult!==undefined)return invitationResult;
      const friendResult=await friendAction({action,payload,uid,admin,db,userAuth:getAdminAuth(),now,fail});
      if(friendResult!==undefined)return friendResult;
      const memberResult = await memberAction({
        action,
        payload,
        uid,
        admin,
        db,
        userAuth: getAdminAuth(),
        now,
        fail,
      });
      if (memberResult !== undefined) return memberResult;
      if (action === 'saveSignupSurvey') {
        requireAdmin();
        const config = validateSurvey(payload);
        await db.runTransaction(async (tx) => {
          const ref = db.doc('settings/signupSurvey');
          const old = await tx.get(ref);
          if ((old.data()?.revision ?? 0) !== config.revision)
            fail('Survey changed. Reload configuration before saving.');
          tx.set(ref, { ...config, revision: config.revision + 1 });
        });
        return {
          ok: true,
          config: { ...config, revision: config.revision + 1 },
        };
      }
      if (action === 'listSignupSurveyResponses') {
        requireAdmin();
        return await listSurveyResponses(
          db,
          FieldPath.documentId(),
          payload.cursor
        );
      }
      if (action === 'submitSignupSurvey') {
        return await db.runTransaction(async (tx) => {
          const ref = db.doc(`signupSurveyResponses/${uid}`);
          const [configSnap, receiptSnap, accountSnap, billingSnap] =
            await Promise.all([
              tx.get(db.doc('settings/signupSurvey')),
              tx.get(ref),
              tx.get(accountRef),
              tx.get(db.doc(`communityBilling/${uid}`)),
            ]);
          if (receiptSnap.exists)
            return { ...receiptSnap.data(), alreadySubmitted: true };
          const config = validateSurvey(configSnap.data() || DEFAULT_SURVEY);
          if (!activeSurvey(config, today)) fail('Survey is not available.');
          if (
            payload.revision !== config.revision ||
            payload.campaignId !== config.id
          )
            fail('Survey changed. Reload the form before submitting.');
          const answers = validateSurveyAnswers(config, payload.answers);
          if (payload.consent !== true)
            fail('Confirm that your answers will be stored before submitting.');
          const account = accountSnap.data() || {
            balance: 0,
            lifetimePoints: 0,
          };
          const rewardGranted = config.gateReward && !account.grant;
          const months = rewardGranted ? surveyGrantMonths(config) : 0;
          const receipt = {
            campaignId: config.id,
            revision: config.revision,
            submittedAt: now,
            answers,
            questions: config.questions,
            terms: config.terms,
            consent: true,
            rewardGranted,
            initialMonths: months,
            remainingMonths: rewardGranted ? config.months - months : 0,
            checkedInAt: null,
          };
          tx.create(ref, receipt);
          if (rewardGranted) {
            const base = Math.max(
              now,
              Date.parse(billingSnap.data()?.paidThrough || '') || 0
            );
            const grant = {
              campaignId: config.id,
              months,
              grantedAt: new Date(now).toISOString(),
              freeUntil: addMonths(new Date(base).toISOString(), months),
            };
            tx.set(accountRef, { ...account, grant });
            tx.set(db.doc(`billingAdjustments/${uid}`), {
              uid,
              campaignId: config.id,
              months,
              status: 'needs-provider-review',
              requestedAt: grant.grantedAt,
            });
          }
          return receipt;
        });
      }
      if (action === 'checkInSignupSurvey') {
        if (payload.confirm !== true) fail('Confirm your first-week check-in.');
        return await db.runTransaction(async (tx) => {
          const ref = db.doc(`signupSurveyResponses/${uid}`);
          const [receiptSnap, accountSnap] = await Promise.all([
            tx.get(ref),
            tx.get(accountRef),
          ]);
          const receipt = receiptSnap.data(),
            account = accountSnap.data();
          if (receipt?.checkedInAt) return receipt;
          if (
            !canSurveyCheckIn(receipt, now) ||
            account?.grant?.campaignId !== receipt.campaignId
          )
            fail(
              'Check-in is not available yet or this account already has a different grant.'
            );
          const months = receipt.remainingMonths;
          const base = Math.max(now, Date.parse(account.grant.freeUntil) || 0);
          tx.update(accountRef, {
            grant: {
              ...account.grant,
              months: account.grant.months + months,
              freeUntil: addMonths(new Date(base).toISOString(), months),
            },
          });
          const next = { ...receipt, remainingMonths: 0, checkedInAt: now };
          tx.set(ref, next);
          tx.set(db.doc(`billingAdjustments/${uid}`), {
            uid,
            campaignId: receipt.campaignId,
            months: account.grant.months + months,
            status: 'needs-provider-review',
            requestedAt: new Date(now).toISOString(),
          });
          return next;
        });
      }
      if (action === 'authStatus') {
        const account = await db.doc(`users/${uid}`).get();
        return {
          verified: true,
          administrator: admin,
          accountExists: account.exists,
          uid,
        };
      }
      if (action === 'listMarketing') {
        requireAdmin();
        const [notices, coupons] = await Promise.all([
          db
            .collection('notificationCampaigns')
            .orderBy('updatedAt', 'desc')
            .limit(100)
            .get(),
          db
            .collection('coupons')
            .orderBy('updatedAt', 'desc')
            .limit(100)
            .get(),
        ]);
        return {
          notices: notices.docs.map((d) => ({ ...d.data(), id: d.id })),
          coupons: coupons.docs.map((d) => ({ ...d.data(), id: d.id })),
        };
      }
      if (action === 'saveNotice' || action === 'saveCoupon') {
        requireAdmin();
        const notice = action === 'saveNotice';
        const data = notice ? validateNotice(payload) : validateCoupon(payload);
        const ref = notice
          ? payload.id
            ? db.doc(`notificationCampaigns/${validId(payload.id)}`)
            : db.collection('notificationCampaigns').doc()
          : db.doc(`coupons/${data.code}`);
        await ref.set({ ...data, updatedAt: now, updatedBy: uid });
        return {
          ok: true,
          id: ref.id,
          delivery: notice ? 'in-app-only' : 'provider-confirmation-required',
        };
      }
      if (action === 'checkCoupon') {
        const code = text(payload.code, 40).toUpperCase();
        if (
          !/^[A-Z0-9][A-Z0-9_-]{2,39}$/.test(code) ||
          !['basic', 'pro'].includes(payload.plan) ||
          !['monthly', 'yearly'].includes(payload.interval)
        )
          fail('Invalid coupon request.');
        const rate = db.doc(`couponChecks/${uid}`);
        await db.runTransaction(async (tx) => {
          const previous = await tx.get(rate);
          if (previous.exists && now - previous.data().at < 3000)
            fail('Wait a few seconds before checking another code.');
          tx.set(rate, { at: now });
        });
        const snapshot = await db.doc(`coupons/${code}`).get();
        return couponPreview(
          snapshot.data(),
          payload.plan,
          payload.interval,
          today
        );
      }
      if (action === 'saveSettings') {
        requireAdmin();
        const settings = validateSettings(payload);
        await db.runTransaction(async (tx) => {
          const old = await tx.get(settingsRef);
          // Changing an offer creates a new version of its terms; redemptions keep a snapshot.
          tx.set(settingsRef, settings);
          tx.create(db.collection('communityAudit').doc(), {
            actor: uid,
            action,
            at: new Date(now).toISOString(),
            previous: old.data() || null,
          });
        });
        return {
          ok: true,
          sponsorPlacements: true,
          offerImages: true,
          sponsorAffiliates: true,
        };
      }
      if (action === 'claimCampaign') return await grantCampaign(uid, now);
      if (action === 'grantAllMembers') {
        requireAdmin();
        let q = db
          .collection('users')
          .orderBy(FieldPath.documentId())
          .limit(100);
        if (payload.cursor) q = q.startAfter(validId(payload.cursor));
        const page = await q.get();
        let granted = 0;
        // Bounded concurrency; retrying a page never grants twice.
        for (let i = 0; i < page.docs.length; i += 10) {
          const results = await Promise.all(
            page.docs.slice(i, i + 10).map((d) => grantCampaign(d.id, now))
          );
          granted += results.filter((r) => !r.alreadyGranted).length;
        }
        return {
          granted,
          cursor: page.size === 100 ? page.docs.at(-1).id : null,
        };
      }
      if (action === 'startSession') {
        const ref = db.doc(`communityAccounts/${uid}/sessions/${today}`);
        return await db.runTransaction(async (tx) => {
          const snap = await tx.get(ref);
          if (snap.exists) return snap.data();
          const session = { startedAt: now, completedAt: null, points: 25 };
          tx.create(ref, session);
          return session;
        });
      }
      if (action === 'finishSession') {
        return await db.runTransaction(async (tx) => {
          const [recent, accountSnap, awardSnap] = await Promise.all([
            tx.get(
              db
                .collection(`communityAccounts/${uid}/sessions`)
                .orderBy('startedAt', 'desc')
                .limit(2)
            ),
            tx.get(accountRef),
            tx.get(db.doc(`communityAccounts/${uid}/awards/${today}`)),
          ]);
          if (awardSnap.exists) return { ok: true, alreadyRecorded: true };
          const sessionSnap = recent.docs.find((d) => !d.data().completedAt);
          const session = sessionSnap?.data();
          if (
            !session ||
            now - session.startedAt < 15 * 60 * 1000 ||
            now - session.startedAt > 86400000
          )
            fail(
              'Complete a server-timed 15-minute session first (within 24 hours).'
            );
          const account = accountSnap.data() || {
            balance: 0,
            lifetimePoints: 0,
          };
          const challenges = await tx.get(
            db.collection('challenges').where('members', 'array-contains', uid)
          );
          tx.update(sessionSnap.ref, { completedAt: now });
          tx.create(db.doc(`communityAccounts/${uid}/awards/${today}`), {
            points: 25,
            at: now,
          });
          tx.set(accountRef, {
            ...account,
            balance: account.balance + 25,
            lifetimePoints: account.lifetimePoints + 25,
          });
          for (const c of challenges.docs) {
            const d = c.data();
            if (d.startsAt <= session.startedAt && now <= d.endsAt)
              tx.update(c.ref, {
                scores: { ...d.scores, [uid]: (d.scores[uid] || 0) + 1 },
              });
          }
          return { ok: true };
        });
      }
      if (action === 'redeem') {
        const offerId = validId(payload.offerId),
          requestId = validId(payload.requestId);
        const redemptionRef = db.doc(
          `communityAccounts/${uid}/redemptions/${requestId}`
        );
        return await db.runTransaction(async (tx) => {
          const [settings, account, existing] = await Promise.all([
            tx.get(settingsRef),
            tx.get(accountRef),
            tx.get(redemptionRef),
          ]);
          if (existing.exists) return { ok: true };
          const offer = settings
            .data()
            ?.offers.find(
              (o) => o.id === offerId && o.enabled && o.expiresAt >= today
            );
          if (!offer) fail('Offer expired or unavailable.');
          const balance = account.data()?.balance || 0;
          if (balance < offer.cost) fail('Not enough points.');
          tx.update(accountRef, { balance: balance - offer.cost });
          tx.create(redemptionRef, {
            title: offer.title,
            partner: offer.partner,
            terms: offer.terms,
            cost: offer.cost,
            createdAt: new Date(now).toISOString(),
            status: 'requested',
          });
          tx.create(db.doc(`fulfillmentQueue/${uid}_${requestId}`), {
            uid,
            requestId,
            title: offer.title,
            partner: offer.partner,
            cost: offer.cost,
            status: 'requested',
            createdAt: new Date(now).toISOString(),
          });
          return { ok: true };
        });
      }
      if (action === 'createChallenge') {
        const title = text(payload.title, 100),
          target = integer(payload.target, 1, 7),
          days = integer(payload.days, 1, 30);
        // One new challenge per member/day bounds creation, membership and score fanout.
        const ref = db.collection('challenges').doc(),
          limit = db.doc(`challengeLimits/${uid}_${today}`);
        const id = await db.runTransaction(async (tx) => {
          const existing = await tx.get(limit);
          if (existing.exists) return existing.data().challengeId;
          const joined = await tx.get(
            db.collection('challenges').where('members', 'array-contains', uid)
          );
          if (joined.docs.filter((d) => d.data().endsAt > now).length >= 10)
            fail('Maximum 10 active challenges.');
          tx.create(ref, {
            title,
            target,
            creator: uid,
            startsAt: now,
            endsAt: now + days * 86400000,
            members: [uid],
            scores: { [uid]: 0 },
          });
          tx.create(limit, { challengeId: ref.id });
          return ref.id;
        });
        return { id };
      }
      if (action === 'joinChallenge') {
        const ref = db.doc(`challenges/${validId(payload.id)}`);
        await db.runTransaction(async (tx) => {
          const snap = await tx.get(ref);
          if (!snap.exists) fail('Challenge not found.');
          const c = snap.data();
          if (c.members.includes(uid)) return;
          if (c.endsAt <= now || c.members.length >= 20)
            fail('Challenge ended or is full.');
          const joined = await tx.get(
            db.collection('challenges').where('members', 'array-contains', uid)
          );
          if (joined.docs.filter((d) => d.data().endsAt > now).length >= 10)
            fail('Maximum 10 active challenges.');
          tx.update(ref, {
            members: [...c.members, uid],
            scores: { ...c.scores, [uid]: 0 },
          });
        });
        return { ok: true };
      }
      if (action === 'fulfill') {
        requireAdmin();
        const member = validId(payload.uid),
          id = validId(payload.requestId),
          fulfillment = text(payload.fulfillment, 1000);
        const ref = db.doc(`communityAccounts/${member}/redemptions/${id}`);
        await db.runTransaction(async (tx) => {
          if (!(await tx.get(ref)).exists) fail('Redemption not found.');
          tx.update(ref, { status: 'fulfilled', fulfillment });
          tx.update(db.doc(`fulfillmentQueue/${member}_${id}`), {
            status: 'fulfilled',
          });
        });
        return { ok: true };
      }
      if (action === 'confirmBillingExtension') {
        requireAdmin();
        const member = validId(payload.uid),
          reference = text(payload.reference, 300),
          freeUntil = date(payload.freeUntil);
        const ref = db.doc(`billingAdjustments/${member}`),
          memberRef = db.doc(`communityAccounts/${member}`);
        await db.runTransaction(async (tx) => {
          const [review, account] = await Promise.all([
            tx.get(ref),
            tx.get(memberRef),
          ]);
          if (!review.exists || !account.data()?.grant)
            fail('Campaign grant not found.');
          if (
            Date.parse(freeUntil + 'T23:59:59.999Z') <
            Date.parse(account.data().grant.freeUntil)
          )
            fail('Do not shorten an existing free-access grant.');
          tx.update(ref, {
            status: 'confirmed-externally',
            reference,
            confirmedBy: uid,
            confirmedAt: new Date(now).toISOString(),
            freeUntil,
          });
          tx.update(memberRef, {
            grant: {
              ...account.data().grant,
              freeUntil: freeUntil + 'T23:59:59.999Z',
            },
          });
          tx.create(db.collection('communityAudit').doc(), {
            actor: uid,
            action,
            member,
            reference,
            at: new Date(now).toISOString(),
          });
        });
        return { ok: true };
      }
      if (action === 'metrics') {
        requireAdmin();
        const [accounts, pending, adjustments, active] = await Promise.all([
          db.collection('communityAccounts').count().get(),
          db
            .collection('fulfillmentQueue')
            .where('status', '==', 'requested')
            .count()
            .get(),
          db
            .collection('billingAdjustments')
            .where('status', '==', 'needs-provider-review')
            .count()
            .get(),
          db.collection('challenges').where('endsAt', '>', now).count().get(),
        ]);
        return {
          accounts: accounts.data().count,
          pendingRewards: pending.data().count,
          billingReviews: adjustments.data().count,
          activeChallenges: active.data().count,
        };
      }
      throw new HttpsError('invalid-argument', 'Unknown operation.');
    } catch (error) {
      if (['foodSearch','foodDetails','foodRecipe'].includes(action) && !(error instanceof HttpsError))throw new HttpsError('unavailable','Food lookup unavailable. Retry or use manual food entry; your meal draft is retained.');
      if (error instanceof HttpsError) throw error;
      if (
        error instanceof Error &&
        /Invalid|Duplicate|At most|HTTPS|precedes|Please answer|Please select|Share a specific|Use /.test(
          error.message
        )
      )
        throw new HttpsError('invalid-argument', error.message);
      console.error('Community operation failed', {
        action,
        code: error?.code,
      });
      throw new HttpsError(
        'internal',
        'Unable to save. Please retry; previous requests are deduplicated.'
      );
    }
  }
);

async function grantCampaign(uid, now) {
  const accountRef = db.doc(`communityAccounts/${uid}`),
    today = new Date(now).toISOString().slice(0, 10);
  return db.runTransaction(async (tx) => {
    const [settingsSnap, accountSnap, billingSnap, surveySnap] =
      await Promise.all([
        tx.get(settingsRef),
        tx.get(accountRef),
        tx.get(db.doc(`communityBilling/${uid}`)),
        tx.get(db.doc('settings/signupSurvey')),
      ]);
    const campaign = (settingsSnap.data() || defaults).campaign;
    const account = accountSnap.data() || { balance: 0, lifetimePoints: 0 };
    if (account.grant) return { ...account.grant, alreadyGranted: true };
    const survey = surveySnap.data();
    if (survey?.enabled && survey?.gateReward)
      fail('Complete the signup survey to request this reward.');
    if (!canClaim(campaign, today, account.grant))
      fail('Campaign is not available.');
    const base = Math.max(
      now,
      Date.parse(billingSnap.data()?.paidThrough || '') || 0
    );
    const grant = {
      campaignId: campaign.id,
      months: campaign.months,
      grantedAt: new Date(now).toISOString(),
      freeUntil: addMonths(new Date(base).toISOString(), campaign.months),
    };
    tx.set(accountRef, { ...account, grant });
    tx.set(db.doc(`billingAdjustments/${uid}`), {
      uid,
      campaignId: campaign.id,
      months: campaign.months,
      status: 'needs-provider-review',
      requestedAt: grant.grantedAt,
    });
    return grant;
  });
}

// Direct CMS Firestore edits need an audit trail too; no payload/health data is copied.
export const auditCmsWrites = onDocumentWrittenWithAuthContext(
  {
    document: '{collectionId}/{documentId}',
    database: databaseId,
    region: 'us-central1',
    retry: true,
  },
  async (event) => {
    const entry = cmsAuditEvent(event);
    if (!entry) return;
    // Event ID is stable across retries: don't duplicate audit entries.
    await db.collection('memberAudit').doc(event.id).set(entry);
  }
);
