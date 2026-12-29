# CMS-controlled signup survey and homepage CTA/popup

## Owner controls

**Admin CMS → Signup survey / Registreringsenkät** uses the existing verified Google owner gate. Configuration defaults **disabled**, rewards disabled. No campaign starts and no grants are created merely by merging/deploying.

Manage campaign ID, date window, enabled switch, CTA/popup placement, EN/SV title/introduction/button/terms, 1–8 ordered questions (single choice, multi choice or text), options/required flag/minimum text length and optional condition on an earlier question's selected option. Question IDs are stable generated values; removing/reordering dependencies may require updating conditions before server validation permits saving. Reward campaigns require at least three required configured questions. The eight default questions cover tried services, cancellation reasons (including Still using), a conditional specific note, previous monthly price bracket, perceived price/value, included features, barriers and realistic weekly commitment. Price/value and included features are conditional on having tried a prior service. Included features support multiple selections: progression, exercise library, plan, technique, timer, tracking, coaching/community, nutrition, other or unsure. No cancellation reason is requested after No. Price has Not sure/not applicable.

Changes are revision-checked; conflicting edits require reloading. Previewing/configuring does not publish answers or automatically enable the campaign. Owner can read all stored responses in pages of 100 (Load / refresh answers, then Load next 100 answers). A stable submittedAt + UID cursor handles matching timestamps. The 100-item page size is not a retention/deletion limit. Each record shows original question/option labels in EN/SV, selected answers and full saved record. Failed page requests keep loaded records/cursor for retry. Responses snapshot the actual questions/config revision/terms and explicit storage consent, so future question edits do not relabel old answers. Unsaved edits warn on CMS tab/close/browser navigation. Response records may contain personal feedback: access is restricted to that member and owner; avoid sensitive data and establish a retention/deletion policy with your Firebase owner. There is no outbound marketing consent or mailing-list enrollment.

## Display

When enabled and within dates, homepage renders CTA; popup/both also opens a native modal dialog after five seconds, once per campaign revision per tab session (sessionStorage, not an anti-abuse identity). CTA remains as accessible fallback. Native dialog supplies modal focus behavior/Escape; user can close and reopen. Dashboard and the signed-in app Account tab provide survey entry and earned first-week check-in. Completing the survey is not required to use ordinary member features. Sign in/verify email before submission; draft answers remain in memory while opening Google sign-in. New campaign/language labels use EN/SV with English fallback for FR/DE. Time estimates are not guaranteed.

## Actual reward enforcement

All survey writes/rewards use the updated `community` callable, never client Firestore writes. It requires a verified Firebase token. Owner-only config/response-list actions use the existing exact verified Google owner policy. It validates active dates, campaign/revision, known options, required answers, conditional skip, lengths and basic obvious placeholder checks. These checks **cannot prove honesty, real prior cancellation or detect all gibberish**; do not describe this as identity/quality verification or promise a minimum-character count ensures meaningful feedback.

A single `signupSurveyResponses/{uid}` document gives **one submission per account across survey campaigns**. Repeated requests return the recorded receipt without issuing another grant. Transaction reads receipt/account/config together; valuable grant creation is atomic. An account with any existing `communityAccounts.grant` never receives another survey grant. There is **no device, IP, household or multi-account identity enforcement**; do not advertise those restrictions as implemented. There is no anti-fraud fingerprinting, no collected IP, and no guarantee against multiple verified accounts.

When enabled + gateReward is on, legacy direct/bulk `claimCampaign` paths cannot bypass the survey to create new grants. Already-awarded grants remain valid. Setting survey enabled off restores existing campaign handling; gateReward false collects feedback only. The separate pre-existing community campaign controls still exist: review their dates/copy when switching modes. This PR does not rewrite historical grants or silently turn other offers off.

Owner chooses 1–3 months and either:
- **Immediate:** all configured months after complete, consented answers and verified email.
- **Week check-in:** one month initially; remaining months after an explicit **self-reported check-in no earlier than seven elapsed days**. No workout performance/week-completion is verified and users are told rest/recovery matters. Snapshot terms/months apply to earned receipts even if the campaign later closes. Stage two is a transaction, verifies matching campaign and prior server grant, and is idempotent; repeated check-in does not extend again. There is no pressure to train while ill.

Grants use existing `communityAccounts.grant.freeUntil` membership logic. Existing paidThrough is respected on initial award where recorded. A billing-adjustment review record is created/updated, **not an actual payment-provider billing modification**. No promo/coupon code is minted, no card collected, no automatic renewal, no credit-card rate change, no subscription charged/cancelled or extended at an external provider. Owner must reconcile any already-paid subscription externally. No email/push delivery is implemented.

## Required Firebase deployment

Owner must review/publish current `firestore.rules` (new public-get-only `settings/signupSurvey` and private `signupSurveyResponses`, all client writes denied) **and updated community Cloud Function**. No new secrets/env variables or database. Existing owner deployment workflow after review:

```sh
cd functions
npm ci
npm test
cd ..
firebase deploy --project calathltx --only firestore:rules,functions:community
```

This replaces targeted live rules. Preserve legitimate live rules before deployment. A Vercel build does not deploy Firebase. If function/rules are absent, config/submission fails; no local reward success is claimed. No real Firebase configuration, responses, grants, products, account claims or payment operations are changed by this coding session. Live authenticated submission and staged membership behavior need owner acceptance after activation.

## Acceptance

1. Deploy reviewed backend; owner saves disabled test configuration, adjusts questions/dates/terms, then explicitly enables CTA/reward as intended. Reload for stale config errors. Test non-owner cannot save config/read others' responses.
2. Public homepage CTA/modal; No skips cancellation and Yes (including Still using) requires selected reason and specific note. Try missing fields, unknown options, short/repeated notes, stale revision, no consent, unverified login. Verify private response storage and snapshot.
3. Fresh verified account receives correct initial grant; existing-grant account stores response without extra reward. Repeat submit returns same receipt. Legacy direct claim cannot bypass enabled reward gate.
4. Stage two denied before seven days; after seven elapsed days the self-reported check-in awards only the remainder once. Check account benefit and billing-review record; externally billed subscription unchanged. Do not alter live timestamps as a production test workaround.
5. Disable/expire campaign, verify no new CTA/submissions. Verify earned check-in terms and existing grants unaffected. Test default member features still usable without survey.

Unit/DOM tests cover config/answer bounds, conditional validation, basic placeholder rejection, timing decision, form consent/sign-in constraints and product publication. Emulator rule tests added but require Java/emulator and are not implied run by the unit suite. Actual transactional grants, authenticated response privacy and live delivery remain unverified until owner testing; passing schema tests are not proof of deployed reward safety.

## Adding service-detail questions to an existing campaign

Existing saved CMS configurations do not automatically adopt new defaults. In **Admin CMS → Signup survey**, select **Add missing price-value and included-feature questions**, review translations/required flags, then **Save survey & campaign**. The helper adds only missing standard IDs (`price_value`, `included`), preserves custom questions, dates/rewards/settings and requires the earlier `tried` → `yes` choice. If the eight-question limit would be exceeded, remove/adjust another question or add tailored questions manually. No existing response is rewritten or retroactively required to answer new questions. One submission per account remains; retries return the original saved receipt, not an overwritten answer.

All validated, applicable answers in a completed consented submission are saved, including all selected features and no-reward responses; the original questions/terms/revision are retained. Hidden conditional stale input is deliberately excluded. Partial/abandoned drafts are **not** automatically collected. This update does not enable repeat submissions, expire/purge records, change reward eligibility or expose answers publicly. Apply an appropriate retention policy; “save all answers” does not imply collecting abandoned forms or keeping personal data indefinitely.

Publish the updated `community` function for response pagination; rules/schema paths remain unchanged from the original survey release. If original survey rules/functions are not yet deployed, activate those first. No Firebase deployment is performed by the PR. Owner-only CMS and active backend configuration block full preview-browser verification without owner login; DOM tests use injected response pages and do not prove production Firebase writes.
