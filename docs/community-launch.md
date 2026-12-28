# Member experience rollout

## What is implemented

- Website daily focus + mobile Today check-in. Choosing pain/unwell prevents the start CTA; tiredness explicitly recommends easier effort without silently changing the plan.
- Constant-length pike joint solver (fixed hands/feet; ribcage/hip travel), seated projected thoracic rotation with front/oblique cameras. Thirty motion definitions get finite-coordinate/bounds checks, **not** professional biomechanical certification. Other exercises retain existing poses. Written guidance, reduced-motion autoplay behavior, review status and 8-second watermarked WebM draft export are available in exercise players.
- Shared Firestore settings for sponsor placements (dates, enabled switch, HTTPS destination), partner offers (cost, terms, expiry), coach-reviewed YouTube links, and campaign months/deadline/enabled state. Sponsors are labelled, use sponsored links and contain no ad-network tracking.
- Default launch offer: **3 calendar months**. Initially open through **31 March 2027** (editable; this date is a proposed launch default, not an existing business agreement). Existing/new members can claim once. Admin can grant the saved offer to all existing shared user records in resumable 100-member pages. Grants do not shrink when settings change. If confirmed paid-through data exists in the server-only `communityBilling` collection, free months start after it; otherwise they start now.
- Server-written wallet, lifetime points separate from XP, transactional balance deductions, immutable redemption terms, private history and admin fulfillment queue. Points do not expire. No invented partner inventory or codes.
- One server-timed award (25 points) per UTC completion day; server time must show at least 15 minutes and less than 24 hours since session start. This records participation/time, **not actual physical activity, form, biometric validation or anti-cheat certification**. Device-local workout history never mints partner points.
- Invitation-based challenges: target, deadline, shared anonymous scores, ties, final unique-winner sharing, membership limit and bounded active challenges. One challenge creation per day, replay-safe. Join is deliberate; links do not auto-enroll. Scores/names are never publicly readable. Invitation holders can join; do not post a link if you want it kept within a small group.
- Native sharing, clipboard/manual fallback, PNG card downloads, deliberately logged workout achievements and challenge invitations/wins. No automatic social posting. No friends' names, photos or health data on cards.
- Nutrition, sleep and recovery categories, English editorial starters, source links, credentials/review fields, related movements and shared CMS publication. Non-English visitors can opt into English starters; new member/admin feature copy currently uses an English fallback.
- Live shared counters for reward accounts, active challenges, pending redemptions and billing reviews. Legacy seeded charts/competitors and membership simulations are explicitly labelled local demos.

## Required activation (not performed by the Vercel build)

This release targets the **`(default)` Firestore database in project `calathltx`**. `firebase.json` and `functions/database.json` now agree on that target. Follow [the new owner setup checklist](firebase-calathltx-setup.md); old named-database guidance is superseded. No users or data are migrated from the old project.

A Firebase project owner must review the rules and callable code, then use their own authenticated Firebase CLI to deploy:

```sh
cd functions
npm ci
npm test
cd ..
firebase deploy --project <the-existing-Firebase-project-id> --only functions:community,firestore:rules
```

No Firebase service-account secret belongs in the Vite environment or browser. Cloud Functions uses its managed runtime identity. Grant it only the necessary access to this `(default)` database. The callable runs in `us-central1`; the client uses the same region. No Firebase or payment-provider credentials were available through this Vercel session, and no live rules/functions were changed.

Then sign in using the existing verified Firebase administrator account (or a server-managed `admins/{uid}` entry):

1. Open the app's Admin panel → **Growth & partners**.
2. Review campaign months/deadline, then **Save shared campaign, sponsors, offers & videos**. Until shared services work, valuable operations are disabled and a visible explanation is shown.
3. Optionally **Grant saved campaign to all existing members**. Repeating skips already granted accounts.
4. Add real partners, fulfillment terms and paid sponsor placements. Enable only agreed offers.
5. **Publish lifestyle starters**, or edit/review them in the Blog tab before publication. Publishing errors are shown; local drafts are not falsely reported as shared saves.
6. Test as two separate verified members before opening the shop publicly.

## Billing is intentionally not automatic

There is no verified Creem event ingestion or subscription-change API in this repository. A campaign grant **does not defer an existing provider charge**. Each grant creates a billing review. For an existing paying member, extend their subscription in the provider first, then record the reference and confirmed access end date in **Billing extension review**. The callable will not shorten previously granted access. New grants do not collect a card or auto-renew; continuing requires an explicit checkout.

Trial-to-paid conversion, cancellations, actual revenue and partner cash-cost metrics remain **unavailable until verified provider/fulfillment cost events are integrated**. Do not treat seeded MRR charts, local card toggles, plan previews, gift simulations, or a checkout success query parameter as billing evidence. Existing checkout links must be reviewed separately so their immediate payment behavior does not contradict the launch campaign. The app does not claim a future billing date it cannot verify.

## Review and external work still needed

- A qualified coach must audit **every exercise**, approve the revised pike/thoracic movement, supply real front/side camera footage where needed, and review draft recordings before YouTube publication. Only thoracic currently has two projected camera views; other exercises retain their original illustration/single-view motion. This change does not claim to have redrawn all illustrations.
- Obtain partner agreements, offers, fulfillment capacity and sponsor creative/pricing. Empty inventory is intentional.
- Payment-provider integration is required for automatic paid-member extensions and revenue/conversion/cancellation analytics.
- YouTube uploads need the owner's channel access. Exported video is a watermarked schematic draft, not a finished narrated tutorial or an automatic upload.
- New English feature copy and articles need professional translation if full locale parity is required.
- No application test account/bypass is documented in the original repository. Browser checks can cover public/guest screens, but not Google-authenticated wallet/admin operations without an authorized test account.

## Checks

Achievements do not use seeded workout data: Today shares only real shared participation points; an explicitly logged workout can be shared as a self-reported log.

`npm test` runs targeted motion and pure business-rule checks. `npm run lint` type-checks the client; `npm run build` builds the frontend. Function-module import is smoke-tested separately. These checks do **not** replace Firebase Emulator Suite security/concurrency tests or live two-user acceptance tests; no Java runtime is available in this sandbox to run Firestore's emulator. Before production activation, test unauthorized writes/reads, concurrent redemption and session replay, cross-user isolation, bulk-grant retries, sponsor expiry, challenge ties/end dates and billing confirmation permissions.
