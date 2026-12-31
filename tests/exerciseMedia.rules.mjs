// Run ONLY against a local Firestore emulator, never production.
import { before, after, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  serverTimestamp,
  runTransaction,
  setDoc,
  updateDoc,
} from 'firebase/firestore';

if (!process.env.FIRESTORE_EMULATOR_HOST)
  throw new Error('Start the Firestore emulator first');
let env;
before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-calathltx-exercise-cms',
    firestore: {
      rules: readFileSync(
        new URL('../firestore.rules', import.meta.url),
        'utf8'
      ),
    },
  });
});
after(async () => {
  await env?.cleanup();
});
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'admins', 'editor'), { active: true });
  });
});
const fields = (uid = 'editor', revision = 1) => ({
  startImageUrl: 'https://example.com/start.png',
  endImageUrl: '',
  videoUrl: 'https://youtu.be/dQw4w9WgXcQ',
  revision,
  updatedAt: serverTimestamp(),
  updatedBy: uid,
});
const adminDb = () =>
  env
    .authenticatedContext('editor', {
      email_verified: true,
      email: 'wigrund81@gmail.com',
      firebase: { sign_in_provider: 'google.com' },
    })
    .firestore();
test('only the verified Google owner can create a known exercise', async () => {
  for (const context of [
    env.unauthenticatedContext(),
    env.authenticatedContext('member', { email_verified: true }),
    env.authenticatedContext('editor', { email_verified: false }),
    env.authenticatedContext('editor', {
      email_verified: true,
      admin: true,
      email: 'other@example.invalid',
      firebase: { sign_in_provider: 'google.com' },
    }),
    env.authenticatedContext('editor', {
      email_verified: true,
      email: 'wigrund81@gmail.com',
      firebase: { sign_in_provider: 'password' },
    }),
    env.authenticatedContext('editor', {
      email_verified: false,
      email: 'wigrund81@gmail.com',
      firebase: { sign_in_provider: 'google.com' },
    }),
  ]) {
    await assertFails(
      setDoc(doc(context.firestore(), 'exerciseMedia', 'bird_dog'), fields())
    );
  }
  await assertSucceeds(
    setDoc(doc(adminDb(), 'exerciseMedia', 'bird_dog'), fields())
  );
  await assertFails(
    setDoc(doc(adminDb(), 'exerciseMedia', 'unknown'), fields())
  );
});
test('public visitors can read/list images, but cannot modify or delete them', async () => {
  await setDoc(doc(adminDb(), 'exerciseMedia', 'bird_dog'), fields());
  const guest = env.unauthenticatedContext().firestore();
  assert.equal(
    (
      await assertSucceeds(getDoc(doc(guest, 'exerciseMedia', 'bird_dog')))
    ).exists(),
    true
  );
  assert.equal(
    (await assertSucceeds(getDocs(collection(guest, 'exerciseMedia')))).size,
    1
  );
  await assertFails(
    updateDoc(doc(guest, 'exerciseMedia', 'bird_dog'), { startImageUrl: '' })
  );
  await assertFails(deleteDoc(doc(adminDb(), 'exerciseMedia', 'bird_dog')));
});
test('fields, attribution, URL schemes and server timestamps are validated', async () => {
  const ref = doc(adminDb(), 'exerciseMedia', 'bird_dog');
  for (const changes of [
    { startImageUrl: 'javascript:alert(1)' },
    { startImageUrl: '//example.com/start.png' },
    { videoUrl: 'http://example.com/video.mp4' },
    { videoUrl: '/video.mp4' },
    { videoUrl: 'https://example.com/a b.mp4' },
    { updatedBy: 'member' },
    { extra: true },
    { updatedAt: 'today' },
    { revision: 2 },
    { endImageUrl: 3 },
  ])
    await assertFails(setDoc(ref, { ...fields(), ...changes }));
  await assertSucceeds(
    setDoc(ref, {
      ...fields(),
      startImageUrl: '/exercise-reference/bird_dog.png',
    })
  );
});
test('updates require the next revision, and blank fields can restore built-in media', async () => {
  const ref = doc(adminDb(), 'exerciseMedia', 'bird_dog');
  await setDoc(ref, fields());
  await assertFails(
    setDoc(ref, { ...fields(), endImageUrl: 'https://example.com/stale.png' })
  );
  await assertSucceeds(
    setDoc(ref, {
      ...fields('editor', 2),
      startImageUrl: '',
      endImageUrl: '',
      videoUrl: '',
    })
  );
  assert.equal((await getDoc(ref)).data().revision, 2);
});

test('independent crops are accepted, malformed or out-of-bounds crops are denied', async () => {
  const ref = doc(adminDb(), 'exerciseMedia', 'glute_bridge');
  const startCrop = { x: 0, y: 20, width: 50, height: 60 };
  const endCrop = { x: 50, y: 20, width: 50, height: 60 };
  for (const crop of [
    null,
    {},
    { ...startCrop, x: -1 },
    { ...startCrop, width: 101 },
    { ...startCrop, height: 0 },
    { ...startCrop, x: '0' },
    { ...startCrop, extra: 1 },
  ])
    await assertFails(setDoc(ref, { ...fields(), startCrop: crop }));
  await assertSucceeds(setDoc(ref, { ...fields(), startCrop, endCrop }));
  const saved = (await getDoc(ref)).data();
  assert.deepEqual(saved.startCrop, startCrop);
  assert.deepEqual(saved.endCrop, endCrop);
});

test('editorial archive, injury tags and locale captions are admin-only and validated', async () => {
  const ref = doc(adminDb(), 'exerciseMedia', 'bird_dog');
  for (const extra of [
    { archived: 'yes' },
    { injurySuitability: { injury_knee: 'unknown' } },
    { captions: { es: { start: '', end: '', alt: '' } } },
    { captions: { en: { start: 'x'.repeat(301), end: '', alt: '' } } },
  ])
    await assertFails(setDoc(ref, { ...fields(), ...extra }));
  await assertSucceeds(
    setDoc(ref, {
      ...fields(),
      archived: true,
      injurySuitability: { injury_knee: 'avoid' },
      captions: { sv: { start: 'Start', end: 'Slut', alt: 'Bird-dog' } },
    })
  );
  const member = env
    .authenticatedContext('member', { email_verified: true })
    .firestore();
  await assertFails(
    updateDoc(doc(member, 'exerciseMedia', 'bird_dog'), {
      archived: false,
      revision: 2,
    })
  );
});

test('exercise SEO accepts bounded locale fields and rejects malformed or unknown languages', async () => {
  const ref = doc(adminDb(), 'exerciseMedia', 'pushup_standard');
  const text = {
    title: 'Push-up technique',
    description: 'Controlled movement',
    tags: 'push-up, bodyweight',
    text: 'Use the exercise guidance.',
  };
  for (const seo of [
    null,
    { es: text },
    { en: { ...text, title: 'x'.repeat(301) } },
    { en: { ...text, text: 'x'.repeat(4001) } },
    { en: { ...text, tags: 5 } },
  ])
    await assertFails(setDoc(ref, { ...fields(), seo }));
  await assertSucceeds(
    setDoc(ref, {
      ...fields(),
      seo: { en: text, sv: { ...text, title: 'Armhävningar' } },
    })
  );
});

test('verified account bootstrap can create its own basic record and retries preserve existing fields', async () => {
  const user = env
    .authenticatedContext('new-member', {
      email_verified: true,
      email: 'member@example.invalid',
    })
    .firestore();
  const ref = doc(user, 'users', 'new-member');
  const data = {
    ownerId: 'new-member',
    displayName: 'Member',
    email: 'member@example.invalid',
    plan: 'basic',
    theme: 'day',
    locale: 'en',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  await assertSucceeds(
    runTransaction(user, async (tx) => {
      const snapshot = await tx.get(ref);
      if (!snapshot.exists()) tx.set(ref, data);
    })
  );
  await updateDoc(ref, {
    displayName: 'Edited name',
    updatedAt: serverTimestamp(),
  });
  await assertSucceeds(
    runTransaction(user, async (tx) => {
      const snapshot = await tx.get(ref);
      if (!snapshot.exists()) tx.set(ref, data);
    })
  );
  assert.equal((await getDoc(ref)).data().displayName, 'Edited name');
  await assertFails(
    updateDoc(ref, { plan: 'pro', updatedAt: serverTimestamp() })
  );
  const other = env
    .authenticatedContext('other', { email_verified: true })
    .firestore();
  await assertFails(getDoc(doc(other, 'users', 'new-member')));
});

test('notification audience isolates other members and clients cannot write campaigns or read coupons', async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'notificationCampaigns', 'targeted'), {
      audienceUid: 'one',
      title: 'Gift',
    });
    await setDoc(doc(db, 'notificationCampaigns', 'broadcast'), {
      audienceUid: 'all',
      title: 'Announcement',
    });
    await setDoc(doc(db, 'coupons', 'PRIVATECODE'), { enabled: true });
  });
  const one = env
    .authenticatedContext('one', { email_verified: true })
    .firestore();
  const other = env
    .authenticatedContext('other', { email_verified: true })
    .firestore();
  await assertSucceeds(getDoc(doc(one, 'notificationCampaigns', 'targeted')));
  await assertFails(getDoc(doc(other, 'notificationCampaigns', 'targeted')));
  await assertSucceeds(
    getDoc(doc(other, 'notificationCampaigns', 'broadcast'))
  );
  await assertFails(
    getDoc(
      doc(
        env.unauthenticatedContext().firestore(),
        'notificationCampaigns',
        'broadcast'
      )
    )
  );
  await assertFails(
    setDoc(doc(one, 'notificationCampaigns', 'made-up'), { audienceUid: 'all' })
  );
  await assertFails(getDoc(doc(one, 'coupons', 'PRIVATECODE')));
});

test('position sequences preserve legacy records and validate every bounded nested image/crop/caption', async () => {
  const ref = doc(adminDb(), 'exerciseMedia', 'burpees_controlled');
  const position = (index) => ({
    id: `step-${index}`,
    imageUrl: 'https://example.com/step.png',
    crop: { x: 0, y: 0, width: 50, height: 100 },
    captions: Object.fromEntries(
      ['en', 'sv', 'fr', 'de'].map((l) => [
        l,
        { label: `Step ${index}`, alt: 'Burpee step' },
      ])
    ),
  });
  await assertSucceeds(
    setDoc(ref, {
      ...fields(),
      positions: Array.from({ length: 8 }, (_, i) => position(i)),
    })
  );
  for (const positions of [
    Array.from({ length: 9 }, (_, i) => position(i)),
    {},
    [null],
    [{ ...position(0), imageUrl: '' }],
    [{ ...position(0), imageUrl: 'javascript:alert(1)' }],
    [{ ...position(0), id: '../bad' }],
    [{ ...position(0), crop: { x: 80, y: 0, width: 50, height: 100 } }],
    [{ ...position(0), captions: { en: { label: 'x'.repeat(301), alt: '' } } }],
    [{ ...position(0), captions: { xx: { label: 'X', alt: 'X' } } }],
    [{ ...position(0), extra: true }],
  ]) {
    await assertFails(setDoc(ref, { ...fields('editor', 2), positions }));
  }
  await assertFails(
    setDoc(
      doc(
        env
          .authenticatedContext('member', { email_verified: true })
          .firestore(),
        'exerciseMedia',
        'burpees_controlled'
      ),
      { ...fields('member', 2), positions: [position(0)] }
    )
  );
  await assertSucceeds(setDoc(ref, { ...fields('editor', 2), positions: [] }));
});

test('gallery metadata is admin-only, attributed, HTTPS validated and non-destructive', async () => {
  const editor = adminDb();
  const member = env
    .authenticatedContext('member', { email_verified: true })
    .firestore();
  const guest = env.unauthenticatedContext().firestore();
  const record = {
    name: 'Burpee plank.jpg',
    url: 'https://example.com/plank.jpg',
    createdBy: 'editor',
    createdAt: serverTimestamp(),
  };
  const ref = doc(editor, 'cmsImages', 'gallery-image');
  for (const db of [guest, member]) {
    await assertFails(setDoc(doc(db, 'cmsImages', 'gallery-image'), record));
    await assertFails(getDoc(doc(db, 'cmsImages', 'gallery-image')));
    await assertFails(getDocs(collection(db, 'cmsImages')));
  }
  for (const patch of [
    { url: 'javascript:alert(1)' },
    { url: '' },
    { name: '' },
    { name: 'x'.repeat(181) },
    { createdBy: 'other' },
    { createdAt: 'today' },
    { extra: true },
  ])
    await assertFails(setDoc(ref, { ...record, ...patch }));
  await assertSucceeds(setDoc(ref, record));
  await assertSucceeds(getDocs(collection(editor, 'cmsImages')));
  await assertFails(updateDoc(ref, { name: 'Changed' }));
  await assertFails(deleteDoc(ref));
});

test('shop catalog publishes validated products only; members cannot edit stock or drafts', async () => {
  const owner = adminDb();
  const guest = env.unauthenticatedContext().firestore();
  const member = env
    .authenticatedContext('member', { email_verified: true })
    .firestore();
  const fields = {
    title: 'Shirt',
    description: 'Product',
    sku: 'S1',
    category: 'Clothing',
    priceMinor: 24900,
    currency: 'SEK',
    status: 'published',
    fulfillment: 'stock',
    stock: 3,
    leadTime: '3–5 days',
    checkoutUrl: 'https://example.com/checkout',
    terms: 'Seller, returns and shipping terms',
    images: [{ url: 'https://example.com/shirt.png', alt: 'Shirt' }],
    tags: 'shirt',
    seoTitle: '',
    seoDescription: '',
    revision: 1,
    updatedAt: serverTimestamp(),
    updatedBy: 'editor',
  };
  const ref = doc(owner, 'shopProducts', 'shirt');
  await assertSucceeds(setDoc(ref, fields));
  await assertSucceeds(getDoc(doc(guest, 'shopProducts', 'shirt')));
  await assertFails(
    updateDoc(doc(member, 'shopProducts', 'shirt'), { stock: 99, revision: 2 })
  );
  await assertFails(
    setDoc(doc(member, 'shopProducts', 'fake'), {
      ...fields,
      updatedBy: 'member',
    })
  );
  await assertSucceeds(
    setDoc(doc(owner, 'shopProducts', 'draft'), { ...fields, status: 'draft' })
  );
  await assertFails(getDoc(doc(guest, 'shopProducts', 'draft')));
  await assertSucceeds(
    getDocs(
      query(
        collection(guest, 'shopProducts'),
        where('status', '==', 'published')
      )
    )
  );
  await assertFails(getDocs(collection(guest, 'shopProducts')));
  for (const patch of [
    { stock: -1 },
    { stock: 1.5 },
    { priceMinor: 0 },
    { checkoutUrl: 'javascript:alert(1)' },
    { images: [] },
    { images: Array(7).fill(fields.images[0]) },
    { terms: '' },
    { leadTime: '' },
    { extra: 'secret' },
  ])
    await assertFails(setDoc(ref, { ...fields, ...patch, revision: 2 }));
  await assertSucceeds(
    setDoc(ref, { ...fields, fulfillment: 'pod', stock: 0, revision: 2 })
  );
  await assertFails(deleteDoc(ref));
});

test('signup survey config is public and server-written; private answers are owner/member isolated and server-written', async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'settings', 'signupSurvey'), {
      enabled: true,
    });
    await setDoc(doc(ctx.firestore(), 'signupSurveyResponses', 'member-one'), {
      submittedAt: 1,
      answers: { reason: 'Private feedback' },
    });
  });
  const guest = env.unauthenticatedContext().firestore(),
    own = env
      .authenticatedContext('member-one', { email_verified: true })
      .firestore(),
    other = env
      .authenticatedContext('member-two', { email_verified: true })
      .firestore();
  await assertSucceeds(getDoc(doc(guest, 'settings', 'signupSurvey')));
  await assertSucceeds(getDoc(doc(own, 'signupSurveyResponses', 'member-one')));
  await assertFails(getDoc(doc(other, 'signupSurveyResponses', 'member-one')));
  await assertFails(getDoc(doc(guest, 'signupSurveyResponses', 'member-one')));
  await assertFails(getDocs(collection(own, 'signupSurveyResponses')));
  await assertSucceeds(getDocs(collection(adminDb(), 'signupSurveyResponses')));
  for (const db of [guest, own, adminDb()]) {
    await assertFails(
      setDoc(doc(db, 'settings', 'signupSurvey'), { enabled: true })
    );
    await assertFails(
      setDoc(doc(db, 'signupSurveyResponses', 'member-one'), {
        rewardGranted: true,
      })
    );
  }
});

test('private member snapshots are owner/admin-readable and never client-writable; audit is admin-only',async()=>{
 await env.withSecurityRulesDisabled(async ctx=>{await setDoc(doc(ctx.firestore(),'memberPrivate','alice'),{state:{health:'private'}});await setDoc(doc(ctx.firestore(),'memberAudit','event'),{actor:'owner'});});
 const own=env.authenticatedContext('alice',{email_verified:true}).firestore(),other=env.authenticatedContext('bob',{email_verified:true}).firestore(),guest=env.unauthenticatedContext().firestore();
 await assertSucceeds(getDoc(doc(own,'memberPrivate','alice')));await assertSucceeds(getDoc(doc(adminDb(),'memberPrivate','alice')));
 for(const db of [other,guest])await assertFails(getDoc(doc(db,'memberPrivate','alice')));
 for(const db of [own,other,guest,adminDb()])await assertFails(setDoc(doc(db,'memberPrivate','alice'),{state:{}}));
 for(const db of [own,other,guest]){await assertFails(getDocs(collection(db,'memberPrivate')));await assertFails(getDoc(doc(db,'memberAudit','event')));}
 await assertSucceeds(getDoc(doc(adminDb(),'memberAudit','event')));
});

test('friendships, messages and quotas cannot be enumerated or altered directly by any browser account',async()=>{
 const own=env.authenticatedContext('alice',{email_verified:true}).firestore();
 await env.withSecurityRulesDisabled(async ctx=>{await setDoc(doc(ctx.firestore(),'friendships','pair'),{members:['alice','bob'],status:'accepted'});await setDoc(doc(ctx.firestore(),'friendships','pair','messages','message-id'),{body:'Private'});});
 for(const db of [own,adminDb(),env.unauthenticatedContext().firestore()]){
  await assertFails(getDoc(doc(db,'friendships','pair')));await assertFails(getDocs(collection(db,'friendships')));await assertFails(getDoc(doc(db,'friendships','pair','messages','message-id')));
  await assertFails(setDoc(doc(db,'friendships','pair','messages','new-message'),{body:'Forged'}));await assertFails(setDoc(doc(db,'friendMessageLimits','alice_day'),{count:0}));
 }
});

test('invitation tokens, recipient emails, templates and outgoing mail are not browser-readable or writable even by owner clients',async()=>{
 await env.withSecurityRulesDisabled(async ctx=>{await setDoc(doc(ctx.firestore(),'friendInvitations','invite'),{recipientEmail:'private@example.invalid'});await setDoc(doc(ctx.firestore(),'mail','invite'),{to:['private@example.invalid']});});
 for(const db of [env.unauthenticatedContext().firestore(),env.authenticatedContext('alice',{email_verified:true}).firestore(),adminDb()]){
  for(const path of ['friendInvitations','mail','friendInviteLimits']){await assertFails(getDoc(doc(db,path,'invite')));await assertFails(setDoc(doc(db,path,'new-invite'),{to:['attacker@example.invalid']}));}
  await assertFails(setDoc(doc(db,'settings','friendInvitations'),{emailEnabled:true}));
 }
});

test('member offer is public get-only while billing preferences are owner-private and server-written',async()=>{
 await env.withSecurityRulesDisabled(async ctx=>{await setDoc(doc(ctx.firestore(),'settings','memberOffer'),{enabled:false});await setDoc(doc(ctx.firestore(),'settings','billingPolicy'),{reminderFeeMinor:0});});
 const guest=env.unauthenticatedContext().firestore(),member=env.authenticatedContext('alice',{email_verified:true}).firestore();
 for(const db of [guest,member,adminDb()]){await assertSucceeds(getDoc(doc(db,'settings','memberOffer')));await assertFails(setDoc(doc(db,'settings','memberOffer'),{enabled:true}));await assertFails(setDoc(doc(db,'settings','billingPolicy'),{reminderFeeMinor:99999}));}
 await assertSucceeds(getDoc(doc(adminDb(),'settings','billingPolicy')));await assertFails(getDoc(doc(member,'settings','billingPolicy')));await assertFails(getDoc(doc(guest,'settings','billingPolicy')));
});

test('wellness, family, AI usage and deletion records are callable-only even for the owner',async()=>{
  const member=env.authenticatedContext('alice',{email_verified:true,email:'alice@example.com'}).firestore();
  const guest=env.unauthenticatedContext().firestore();
  const paths=['memberWellness/alice','families/alice','familyMemberships/alice','familyInvitations/invite','coachUsage/alice','coachGlobalUsage/2026-12-30','foodUsage/alice','privacyRequests/alice'];
  await env.withSecurityRulesDisabled(async ctx=>{for(const path of paths)await setDoc(doc(ctx.firestore(),path),{private:'data'});await setDoc(doc(ctx.firestore(),'settings/memberFeatures'),{family:{enabled:false}});});
  for(const db of [member,guest,adminDb()])for(const path of paths){await assertFails(getDoc(doc(db,path)));await assertFails(setDoc(doc(db,path),{spoofed:true}));}
  for(const db of [member,guest,adminDb()]){await assertSucceeds(getDoc(doc(db,'settings/memberFeatures')));await assertFails(setDoc(doc(db,'settings/memberFeatures'),{family:{enabled:true}}));}
});

test('meal-kit partner draft catalog cannot be read or changed directly by clients',async()=>{
 await env.withSecurityRulesDisabled(async ctx=>{await setDoc(doc(ctx.firestore(),'settings/mealPartners'),{revision:1,partners:[{enabled:false}]});});
 for(const db of [env.unauthenticatedContext().firestore(),env.authenticatedContext('member',{email_verified:true}).firestore(),adminDb()]){await assertFails(getDoc(doc(db,'settings/mealPartners')));await assertFails(setDoc(doc(db,'settings/mealPartners'),{revision:2,partners:[]}));}
});
