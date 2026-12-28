# Exercise media CMS

> **Owner-only CMS policy:** this release restricts CMS and administrative writes/uploads to the verified Google owner. Earlier instructions below about local owner preview, generic admin claims or the admins registry are superseded. They no longer authorize CMS access. Deploy the reviewed backend changes as described in [Owner-only CMS rollout](owner-only-cms.md).

> **Current backend target:** Firebase `calathltx`, Firestore `(default)`. Follow [the new connection and owner activation checklist](firebase-calathltx-setup.md) before deploying. Earlier named-database deployment advice is superseded by this confirmed new-project target. No old data is migrated.

## Scope

Open the app’s **Admin CMS → Övningar / Exercises**. All 30 catalog exercises are listed immediately, including Pro movements, with their existing names/category and stable IDs. Search by name or ID and filter by category. This does not add or remove workout definitions or change membership access.

Each exercise has independent start image, end image and video URL fields, a draft preview, explicit **Save & publish exercise**, discard, reload and default-image controls. Isometric exercises can copy the start image to the end image. Uploaded posters are available in the reference gallery and source selector. The four new unique posters (the duplicate glute bridge upload is deduplicated) are included. Select a poster for both endpoints, then crop each independently; nothing is assigned to an exercise automatically.

- Images: direct HTTPS URLs or root-relative local image paths. Publish assets on your own image host or in this repository’s public assets and paste the resulting path. A crop editor now supports a shared source image: drag a rectangle separately for Start and End, or adjust Left/Top/Width/Height percentages. Full-image, left-half and right-half presets are available. Crops preserve the source aspect ratio and are stored as metadata; the original image is not modified. The current release also supports public image uploads (see below); retouching, image rotation and mirroring are not provided.
- Videos: HTTPS YouTube, hosted video file or other video-page URL. YouTube and `.mp4`/`.webm`/`.ogg` files support an opt-in preview player; other links open in a new tab. External players load only when explicitly opened.
- Empty image fields restore the current built-in image/vector endpoint. Broken overrides fall back to the built-in illustration.
- Empty video fields hide the video after saving, including any legacy video for that exercise. New video links are not labelled coach-reviewed merely because they were saved.
- Save publishes immediately for all visitors using the library/timer. There is no separate approval workflow. Check the technique with a qualified coach before publishing.
- Unsaved edits are protected when switching exercises, admin tabs, closing the panel or leaving the page. Background snapshots do not overwrite a draft. Each write compares a revision in a Firestore transaction; stale writes fail and ask the editor to reload.

## Shared persistence and activation

Media is stored in `exerciseMedia/{exerciseId}` in the **`calathltx` project’s `(default)` Firestore database**, not localStorage or `settings/community`. Each record contains `startImageUrl`, `endImageUrl`, `videoUrl`, optional `startCrop`/`endCrop` rectangles (`x`, `y`, `width`, `height` in image percentages), integer `revision`, server `updatedAt`, and the editor’s UID (`updatedBy`, not email). These documents and image/video URLs are public. Do not store secrets, private training footage or personal notes here. Writes require the existing verified Firebase administrator authorization and strictly validated fields/IDs. Deletion is disabled; restore defaults with empty fields instead.

**The Vercel build does not deploy Firestore rules or create production documents.** A Firebase project owner must review `firestore.rules`, then deploy it using their existing authenticated Firebase CLI:

```sh
firebase deploy --project <existing-Firebase-project-id> --only firestore:rules
```

Use the Firebase project already configured in `firebase-applet-config.json`. `firebase.json` targets the confirmed `(default)` database in `calathltx`; do not deploy to the old project/database. Exercise cropping requires no new Cloud Function and no service-account secret in the browser or Vercel environment.

After merging/deploying the frontend and rules:

1. Sign in using the existing verified Firebase administrator account or a UID present in the server-managed `admins` collection. Local demo accounts do not authorize writes.
2. Open **Admin CMS → Övningar / Exercises**.
3. Click **Skapa saknade övningsposter / Create missing exercise records**. This creates only missing records for all 30 exercises in a transaction; existing corrections are never overwritten. Repeat runs create zero records. Existing reviewed YouTube links are copied to new records, without inventing new review claims. Existing illustrations remain the defaults.
4. Select an exercise, change the URLs, inspect the draft and explicitly save. Saving a single exercise before initialization also creates that record. Success is reported only after Firestore acknowledges the transaction.
5. Reload and verify from a second browser session that images/video appear in the library and timer. Check an ordinary member cannot save. Concurrent administrator writes must not overwrite one another silently.

The media listener reconnects on Firebase authentication changes and has a manual Retry control after a read error (available even with a draft; the editor stays mounted and keeps unsaved changes). Permission-denied is distinguished from connectivity failures; neither is silently treated as a successful save. When rules/network access are missing, the admin shows an activation warning and shared save/initialization remain disabled. Public exercise panels keep their built-in illustrations. An empty collection is different from an unreadable collection; records are not falsely reported as created.

Legacy reviewed video settings in Growth & partners remain readable for backward compatibility only where no exercise-media document exists. After initialization, maintain videos in Exercises; clearing a video there intentionally suppresses the old link.

## Checks

```sh
bun install --frozen-lockfile
bun run lint
bun run test
bun run build
```

Local tests cover all 30 catalog/rule IDs and editors, URL validation, endpoint overrides/defaults, draft preservation on save failure, revision handling in the editor, concurrent-edit warnings, reload/reset, and broken-image fallback.

Run the security-rule tests with Java 21+ and Firebase CLI installed, **only** against a local demo emulator:

```sh
firebase emulators:exec --project demo-calathltx-exercise-cms --only firestore 'bun run test:exercise-rules'
```

The rule suite refuses to run without `FIRESTORE_EMULATOR_HOST`. It covers guest/member/unverified-admin write denial, verified-admin writes, known IDs, public reads, schema/URL validation, revision enforcement and delete denial. Emulator execution and authenticated live two-session acceptance are separate from frontend tests and must be confirmed before activation. No live Firebase rules or documents were changed from this Vercel session.

## Sponsor positions and introduction goals

The website introduction now asks **What is your goal? / Vad är ditt mål?** with weight management, mobility, strength and endurance options. Selection uses the existing four goal values in the training profile, saved through the existing local profile flow and reflected in onboarding. It does not promise weight loss or introduce a new medical/personalization algorithm. Labels are provided in all four languages.

In **Admin CMS → Growth & partners → Paid sponsor banners**, choose **Position on the website / Placering på webbplatsen** per sponsor:

- Community section (legacy default)
- After the introduction
- Before the exercise library
- Before membership plans

Only saved, enabled sponsors within their dates appear, once at their selected slot, with paid sponsorship labelling. Slots apply to website mode, not app mode, and never interrupt the exercise timer. The form includes an explicitly labelled unsaved preview. Publish the updated `community` Cloud Function to persist and validate placements; the old function discards unknown fields. The updated frontend warns rather than confirming positions if the backend does not acknowledge placement support. Sponsor settings still use the existing Firebase admin authorization.

For this combined release, a Firebase project owner must deploy **both** the updated crop rules and community function, using the configured `calathltx` project and `(default)` database:

```sh
cd functions
npm ci
npm test
cd ..
firebase deploy --project <existing-Firebase-project-id> --only functions:community,firestore:rules
```

After activation, test cropping a combined poster into two endpoints, saving/reloading from another browser, rejected non-admin writes, sponsor dates and all four placements. The frontend deployment alone cannot complete that activation.

## Catalog removal, injury tags and language-specific captions

Use **Remove exercise from active catalog**, then **Save & publish**. This is reversible archival, not destructive deletion: the exercise disappears from the active library and future generated schedules, but historical workout IDs/records remain intact. **Restore exercise to catalog** reactivates it. The CMS continues to list archived records for restoration. If no suitable movement remains for a day, the plan becomes a recovery day and the timer shows a non-running explanation; it never reintroduces a removed/avoided movement as a fallback.

Injury labels are **Use built-in guidance**, **OK — editorial note only**, **Not OK / avoid**, and **Not reviewed**. Avoid and explicit Not reviewed exclude that exercise for profiles with the matching injury. An OK tag cannot remove an existing built-in contraindication. This is not medical clearance: get qualified clinical/coaching review before changing guidance. Supported injuries remain knee, shoulder, wrist, lower back and neck.

For each EN/SV/FR/DE locale, edit start caption, end caption and accessible image description. Empty fields use the existing translated defaults. Captions change with the visitor language; text baked into a JPEG does not. Crop printed text away and use the translated captions. Pixel-level retouching or automatic translation of poster lettering is not provided.

## Image uploads and article SEO

Both exercise sources and article covers now accept JPEG, PNG and WebP uploads up to **5 MiB**, using Firebase Storage. Files are public editorial assets under `cms-images/{uid}/{random-id}`. No SVG uploads, private photos or arbitrary file types. Uploading returns a URL only after Storage acknowledges it; save the exercise/article separately to publish the selection. Unused uploads are not automatically deleted. Existing private-photo features do not use this prefix.

The Storage rule permits creation only by the existing verified owner or a verified Firebase user with a server-issued `admin: true` claim. The Firestore `admins/{uid}` registry in `(default)` also enables CMS writes, but registry-only admins need a Storage admin claim from the Firebase owner to upload. No browser/local-demo flow can grant it. Storage rules are a separate authorization boundary from Firestore rules.

Article fields now include URL slug, SEO title, meta description, canonical URL, social image URL, image alt text, image caption and comma-separated tags. Uploaded covers can replace the stock cover choices. Tags/captions render safely as text; metadata is applied while the article reader is open, with an `?article=<slug>` deep link. This Vite client-rendered implementation does **not** guarantee search-engine indexing or social-crawler previews; dedicated server-rendered article routes would be a separate change. Existing article fields remain compatible.

## Complete Firebase activation checklist

1. In the **existing** configured Firebase project, enable Google Authentication and authorize the production domain (and a stable preview domain if you need preview sign-in). Ensure the account’s email is verified.
2. Enable/configure the existing Storage bucket. `firebase-applet-config.json` supplies the client configuration. Never paste a service-account key into a Vite/browser variable.
3. Review and test the repository rules against the current live configuration. CLI deploys replace live rule sources: preserve any live changes not yet represented in this repository. The checked-in Storage rule default-denies non-CMS prefixes; review any existing private-photo storage rules before deployment.
4. From an authenticated owner workstation, build/test the function and deploy only the required services:

```sh
cd functions
npm ci
npm test
cd ..
firebase deploy --project <existing-Firebase-project-id> --only functions:community,firestore:rules,storage
```

`firebase.json` now targets the confirmed **`(default)` Firestore database in `calathltx`**. Do not initialize or switch to a different database as a workaround. Deploying on Vercel does not perform this Firebase step.

5. Sign in with the existing verified owner, server-managed Firestore admin registry entry or admin custom claim. The UI now recognizes verified claims and registry admins, not only the bootstrap owner email. For registry-only admins, arrange the Storage claim separately if uploads are needed.
6. In **Admin CMS → Exercises**, create missing exercise records and test one image upload/save/reload. In **Growth & partners**, explicitly save shared settings to initialize `settings/community`. This initializes services but does not automatically grant campaigns or modify payment-provider billing. Review any campaign before granting it.
7. Verify from two accounts: an admin can edit/upload; an ordinary verified member cannot; members can load shared settings and use a server-timed challenge/session. Test image rejection, archive/restore, injury exclusion and caption languages. Existing emulator tests require Java and Firebase CLI and have not been run in this sandbox.

References: [Google sign-in](https://firebase.google.com/docs/auth/web/google-signin), [rules deployment](https://firebase.google.com/docs/rules/manage-deploy), [CLI partial deployment](https://firebase.google.com/docs/cli).

No live Firebase rules, functions, Storage objects or production documents were changed by this coding session. Firebase activation and authenticated end-to-end uploads/saving remain owner actions, not verified outcomes.

## Public showcase and safe demos

Signed-out website visitors see labelled example feature cards and links to `/?demo=guest`, `/?demo=basic` and `/?demo=pro` instead of personal Today, Community, progression and competition dashboards. Gamification/reminders remain member features; app mode retains its explicit guest-preview gate. These links can be used for preview acceptance tests without a test login.

Demos are isolated in-memory views, **not Firebase accounts**, paid entitlements or admin bypasses. They never replace/sign out the real account, persist workout changes, run shared reward/challenge actions, upload media or publish CMS changes. Exercise metadata may be read publicly. Guest shows the four existing examples; Basic shows the catalog with Pro exercises locked (17 built-in Basic exercises before archival); Pro unlocks all active exercise cards. Basic timer schedules exclude Pro movements. Progress cards are explicitly samples.

Storage security checks (local emulator only, not executed in this sandbox):

```sh
firebase emulators:exec --project demo-calathltx-cms-storage --only storage 'bun run test:storage-rules'
```

## Workout calendar and consecutive-day milestones

Logged-in website members see **Workout calendar** beside gamification; signed-in app users find it in **Progress**. It marks completed logs automatically, supports month navigation and day details, and allows explicit manual completion for past days/today (1–180 whole minutes). A date with an existing completed workout cannot be double-marked. Future dates are disabled. Only manual calendar entries offer a calendar removal control; timer logs are retained unless explicitly removed from the existing workout history.

Calendar entries use the existing **device-local workout history**. They are self-reported, earn/recalculate local workout XP, and never create shared reward points, wallet credit or server-timed session records. No new cloud syncing is claimed. Rest/recovery remain important; badges are not a reason to train through pain. Current streak counts back from today, or yesterday if today is not yet logged. Multiple logs on one day count as one streak day; incomplete/invalid/future dates do not count. Milestones at **3, 5, 7, 14 and 30 consecutive days** use the best historical streak and recalculate when logs are removed. Badge/calendar labels support all four languages.

`/?demo=basic` and `/?demo=pro` → **progress** demonstrate the calendar and badges with clearly labelled sample logs and in-memory-only edits. Guest demo has no personal calendar. The real calendar remains signed-in only.

## Exercise SEO for the full catalog

All 30 exercises have default SEO title, description, comma-separated tags and descriptive text in EN/SV/FR/DE, derived from the existing translated exercise instructions—no invented clinical claims. In **Admin CMS → Exercises → Exercise SEO & descriptive text**, select a language, edit fields and save the exercise. Empty fields fall back to defaults, or restore that language’s defaults. Image alt text/captions remain in the existing language controls. Metadata is stored with the shared exercise-media record; publish the updated Firestore rules before saving new SEO fields.

Expanded, accessible exercise cards show the descriptive text/tags and set browser title, description, keywords, canonical and Open Graph fields. `?exercise=<exercise-id>` opens a card only when it is not archived and the current guest/member plan can access it. These links never unlock Pro movements. As with article metadata, **client-side metadata does not guarantee search indexing or social-crawler previews**; server-rendered exercise pages remain separate work.

## Where to upload images

- **Admin CMS → Blog & CMS → Edit/New article → Upload article cover** covers both blog posts and articles; they share one content editor.
- **Admin CMS → Exercises → Upload image to / Upload exercise image** can target start only, end only, or a shared start/end source for cropping.

JPEG/PNG/WebP, max 5 MiB. Existing Storage authorization and owner deployment are still required; buttons do not bypass Firebase. No live Firebase activation or successful authenticated upload was performed in this session.

## Member-only workout tools

The live website timer, daily focus, reminder controls, partner offers, real challenge forms and personal progress tools require an application sign-in. Signed-out visitors retain the labelled showcase and exercise examples; pressing the primary workout action opens sign-in rather than an empty timer anchor. Starting a schedule day while signed out also opens sign-in.

The app's explicit guest preview can still browse exercise examples/account/install information, but Train, Progress, Community and Leaderboard show a sign-in prompt rather than personal tools. Real reminder settings are hidden for guests. The separate `?demo=basic/pro` experiences remain deliberately labelled isolated examples, not real sessions or shared-service access.

The reminder now asks **Have you logged your workout?** and opens the workout calendar. It no longer promises a fixed +140 XP or pressures the visitor to protect a streak. English, Swedish, French and German banner/push copy include recovery-friendly language. This visibility boundary does not replace Firebase authorization or activate unavailable shared services.

## Expanded progress showcase and complete member demos

Signed-out visitors now see a dedicated **progress showcase** within the public app showcase: a fixed illustrative calendar, 3/5/7/14/30 milestone examples, XP/achievement preview, optional-reminder explanation, sample trend chart, photo-feature explanation and a clearly fictitious leaderboard. It contains no live completion/measurement/photo/notification forms and never loads personal records. The preview uses sample labels throughout and links straight to the member progress demos.

- `/?demo=basic&tab=progress`: interactive sample calendar/achievements, simulated reminder settings, weight/workout history and sample friends board. Pro-only charts/measurements/photos/exports remain gated.
- `/?demo=pro&tab=progress`: the same components plus measurements, trend charts, personal records, in-memory photo previews and sample CSV/JSON exports.
- `/?demo=guest&tab=progress`: explains the sign-in requirement and links to Basic/Pro sample dashboards; it does not present a fake logged-in account.

Sample workouts, measurements and friends are freshly constructed without calling any real-session/local-storage loaders. Calendar edits, measurements, reminder preferences, sample friends and photo previews stay in React memory and reset on navigation/remount. Demo photos are never uploaded; use a non-private test image (at most three in memory). Reminder controls only show simulation feedback: no notification permission requests, scheduled notifications or actual test alerts. A sample friend challenge only marks the demo board; no email, invitation or backend call is sent. Sample exports are deliberate downloads of sample data, not member exports. Sample contact domains use `.invalid` and the demo user is never an administrator.

The full interactive calendar, gamification/reminders, progression and friends sections remain in signed-in website accounts and their existing app Progress/Board views. This change does not expose real account tools on the public page or activate Firebase services. The new public progress illustration currently has Swedish and English copy with English fallback for French/German; reused member/demo dashboard components retain their existing locale behavior.

## Credit-card offer placement

The home/membership page no longer shows the **Add credit card during free month** switch or **Credit card added — lowest rate unlocked** status. **Go to Creem Checkout** now opens an on-site checkout review containing the optional card preference, followed by **Continue to secure checkout**. The option text uses the configured monthly surcharge amount and all four locales.

The review selection is temporary intention only: it resets when closed and never writes `cardAddedUpfront`, adds a card, changes account entitlements or grants a discount. The old local card flag is no longer treated as proof of a saved card when rendering landing estimates. No card number is collected by this app.

The provider’s existing configured checkout link remains unchanged and controls actual price/trial/billing. The preference is not passed as an invented coupon and does not change that link’s price; the dialog explicitly labels rates illustrative and warns that continuing may require payment. A real discounted checkout link/provider-side offer and server-confirmed card state are still required before claiming **Credit card added — lowest rate unlocked**. This change does not edit the provider-hosted checkout or implement that missing integration. Unconfigured checkout links retain the existing visible fallback instead of navigating to a placeholder.


## Recovery when uploads, saves or account initialization fail

- Exercise **Discard unsaved changes** and **Reload saved version** are outside the disabled edit fieldset. A pending upload can be cancelled explicitly; discarding remounts/cancels the upload control and restores the editor baseline. A cancelled or late upload never replaces the restored draft. Uploads use a bounded resumable request; URL lookup is bounded separately. A file that finished before cancellation may remain in public Storage, so cancellation is not a deletion promise.
- **Retry connection** no longer requires discarding a draft. The editor stays mounted during listener reconnects. A different saved revision still raises the existing conflict/reload warning. Initialization and publishing remain disabled when reads/auth are unavailable; retry does not change permissions.
- A pending Firestore save cannot be undone by resetting the editor. Discard warns that the earlier write may still complete and blocks a new save until the user reconnects/reloads. A late save result does not replace a reset draft. Revisions/transactions remain the server-side concurrency check.
- Google account bootstrap now has its own status/error notice and retry action, rather than reusing article errors. It shows a bounded safe error code (permission-denied, unavailable, deadline-exceeded, unauthenticated or failed-precondition), never raw tokens/profile fields. Retry refreshes the current user's token, then reattempts initialization. Old/out-of-order account results are ignored. Account creation is transactional and creates only a missing basic account; retries do not overwrite an existing account or grant a plan/admin role.
- **Google sign-in succeeded but account initialization failed is not proof of the exact backend cause.** A real permission-denied still needs review/deployment of the calathltx `(default)` rules. A timeout may have an unknown write outcome. No client recovery button can deploy Firebase or bypass authorization. Follow [the owner activation checklist](firebase-calathltx-setup.md), then retry with the verified owner.

## Partner shop offer images

In **Growth & partners → Partner shop offers**, each offer now has **Upload partner offer image**, an optional HTTPS image URL, image alt text, remove-image control and unsaved preview. Uploads use the same public CMS Storage rules/type/5 MiB limit as article/exercise images; a verified owner/admin claim and activated Storage are required. Saving shared settings publishes the selection; a file upload alone does not enable an offer. Active, unexpired offers show the image in the member rewards shop. Broken images hide without hiding the offer's terms/redeem control.

Deploy the updated **community Cloud Function** to persist and validate `imageUrl`/`imageAlt`. The save response confirms `offerImages` support; the client warns rather than claiming image persistence when an older function discarded the fields. Existing offers without images remain compatible, and redemption terms/cost snapshots are unchanged. Removing a selection does not delete its Storage object. No automatic image assignment, fulfillment, reward granting or billing changes are included.

Checks added for pending upload cancellation/late completion, discard during a pending save, deadline/error classification, safe offer preview and server-side image-field validation. Firebase authenticated account bootstrap, deployed rule behavior and live saves/uploads still require owner activation and two-account acceptance; these were not verified from this coding sandbox.

## Notifications & coupons CMS

A new **Admin CMS → Notifications & coupons** tab creates/edits/disables in-app campaigns with title/body, audience (`all` or an exact Firebase UID), start/expiry dates, internal destination, type and inactivity threshold. Changes require a verified Firebase administrator and the updated `community` function. Refresh the shared list to inspect saved records; previews are explicitly unsaved. Lists are bounded to the latest 100 records.

The member inbox is shown only to verified real Firebase users, not local/demo accounts. It reads campaigns addressed to `all` or that exact UID; Firestore rules deny other members' targeted records. It is in-app only, evaluated when opened—**no email, push sender, background scheduler, delivery receipt, or persistent read/unsubscribe system is implemented**. Session dismissals reset on reload. Before implementing outbound delivery, add opt-in/topic preferences, quiet hours, durable deduplication, unsubscribe and an actual delivery provider.

Types:
- No workout logged: only if this device has no valid completed workout dates.
- Inactivity: only when local completed history is at least the configured 1–30 days old. Local history is not authoritative cross-device tracking.
- Challenge update: only with a real currently active joined challenge created by someone else; this does not invent a friend challenge or send invitations.
- Milestone: only after a 3/5/7/14/30-day best streak.
- Partner gift: exact member UID and real fulfillment terms required. A message does not issue inventory, wallet points or a voucher; the owner must arrange the actual gift.
- Announcement/new content/offer expiring/recovery are editorial date-window campaigns, not automatic detection of new content, expiry or illness.

More ideas: technique-video announcements, fulfilled reward updates, rest-day encouragement and verified trial/renewal reminders (the latter require payment-provider events first). Do not send fictitious social activity or pressure users to train through illness.

### Coupon catalog

Create a draft app code, percent/fixed-USD amount, plan/interval eligibility, dates and terms. Create the actual corresponding coupon in the payment provider, then enter its provider code before enabling the CMS code. Disable a record to withdraw it; changing its code creates/updates a different lookup record, so disable the previous code deliberately. Coupon documents are not readable by members; a verified-member callable lookup checks active dates and scope and is rate-limited per UID. Codes are not authentication credentials and must never grant admin/Pro access themselves.

Checkout has **Check code (not applied yet)**. It returns the eligible provider code and terms for use at secure provider checkout. **It does not apply a discount, modify the amount, reserve/redeem a coupon, enforce usage limits, create a provider coupon or change billing.** The provider must enforce actual eligibility/redemption limits and confirm final price. No invented coupon URL parameter is added to the configured checkout link. If the provider checkout does not accept codes, the owner needs a supported provider API/eligible checkout-link integration; this PR does not claim one.

### Explicit pricing matrix

Pricing CMS now has eight editable rates: Basic/Pro × monthly/yearly × with/without card, plus two referral discounts. Yearly values are monthly equivalents, with annual totals shown. Legacy documents derive four no-card rates from the previous surcharge; once explicit values are saved they take precedence. Landing/checkout estimates use these rates, but saving them does not update payment-provider products/subscriptions. The legacy surcharge remains for reading old data only.

Pricing save/reset now waits for Firestore acknowledgement before reporting shared success or replacing local pricing. Local demo admins cannot publish shared pricing. Authentication/rules errors are not treated as successful saves.

### Authentication status and deployment

The CMS includes **Check my Firebase session**, a callable diagnostic requiring a verified Firebase token. It reports whether the server recognizes the current user as administrator and whether the account document exists. It does not verify Storage uploads, notification delivery or payment-provider integration. This coding session did not sign in as the owner and cannot certify that the owner's live session now works.

Deploy the updated `community` function and Firestore rules with the existing owner workflow (`npm run firebase:deploy -- --confirm-reviewed-rules`, after review). Tests cover audience/trigger filtering, safe gift requirements, coupon validation/expiry/scope with `applied:false`, and pricing migration/gates. Emulator authorization tests were extended but remain unrun without Java/emulator. Live authenticated campaign saves, inbox isolation, pricing saves and provider coupon redemption must be checked after owner deployment. New CMS/inbox labels currently use English fallback copy.

## Multi-position exercises (Start → Position 1 → … → End)

Under **Admin CMS → Exercises → Intermediate positions**, add up to **eight intermediate positions** between the existing Start and End images. Existing two-position records need no migration and keep their current images/crops/captions. For a burpee, an editor could add squat, plank, push-up and return-to-squat images before the final jump; choose the steps appropriate to the actual variation and have a qualified coach check technique before publishing. No new intermediate artwork is generated or automatically assigned.

Each intermediate position has:
- an image URL or the existing JPEG/PNG/WebP public upload (max 5 MiB, real Firebase admin/Storage authorization required);
- **Use start image source**, then an independent crop rectangle for a shared poster;
- localized EN/SV/FR/DE caption and accessible image description (blank caption uses Position 1/2/…);
- Move earlier/later and Remove controls. Start/End remain the fixed endpoints; intermediate captions/crops move together.

Changes belong to the existing exercise draft and revision-checked save. Discard/reload, unsaved-navigation protection, archive/injury tags, SEO and video behavior remain unchanged. Each intermediate position must have an image before saving. **Use default images** removes intermediate positions as well as endpoint overrides; Discard restores the saved sequence. Cancelling/discarding a pending upload prevents its late result changing the draft (an already-uploaded public asset may remain unused in Storage).

The library, timer, demonstrations and CMS draft preview reuse the same numbered, wrapping sequence renderer, including compact displays. Missing/broken intermediate images are explicitly marked unavailable, never substituted with a misleading Start/End pose. Endpoints retain their existing built-in fallback. Changing language changes captions, not lettering embedded in an image. No position timings, animation/video editing or new coaching-review guarantee is implied.

### Activation and verification

`exerciseMedia/{exerciseId}` has an optional ordered `positions` list; each entry stores `id`, `imageUrl`, optional `crop` and localized `captions` (`label`/`alt`). Records without it keep working. Updated Firestore rules validate every entry and keep verified-admin writes, revision checks and public editorial reads. The existing Storage rules/upload service are reused. A Firebase owner must review/deploy **Firestore rules** before publishing positions; a Vercel build alone does not activate this schema. No Firebase rules, shared records or Storage objects are deployed/written by this PR. No data migration is needed.

Tests cover backward compatibility, bounded/safe input, round-trip order/crops/translations, full/compact rendering, rejected-save retention, save/discard/reset and reorder/remove. Emulator tests include all eight entries in all four languages, unsafe nested fields and member write rejection; execution requires Java and a local emulator and is not confirmed by the regular unit suite.

For preview-only visual checks, the existing account modal's **owner preview** action (`handleOwnerPreview` in `AuthModal`) opens the seeded local admin UI. It is not Firebase authentication and cannot publish/upload. Inspect draft edits only; do not treat this as live persistence verification.

## Reusable image gallery and sponsor affiliate links

### Exercises → Reusable image gallery

Upload **1–10 JPEG/PNG/WebP images per batch**, at most 5 MiB each. All files are checked before a batch starts. Files upload sequentially using the existing public `cms-images/{uid}/…` Storage permissions. Each acknowledged image is registered separately in the new admin-only `cmsImages` Firestore collection (`name`, HTTPS `url`, server `createdAt`, `createdBy`). Only verified Firebase administrators can read/create gallery metadata; no update/delete endpoint is introduced. Storage images remain public editorial assets, not private progress photos.

Use **Refresh shared image gallery**, search loaded names, and **Load more images** (40 per page). The gallery is shared across exercises and administrator sessions, not localStorage. **Apply selected image to** selects Start, End, both, or an existing intermediate position. A selection resets that position's crop to the full source; crop it independently and Save & publish the exercise. Captions, other positions, SEO, injury tags and video stay intact. Gallery registration is immediate; exercise publication is a separate draft save. Reusing an image never deletes or changes another exercise's selection.

Partial failures retain previously saved images and show per-file errors. Cancel/discard stops the batch and ignores late UI results. A Storage upload or metadata write already underway may still finish; refresh before retrying to avoid duplicates. A failed registration can leave an unused public Storage asset; this PR does not remove those assets automatically. Existing single-image uploads and repository posters are **not automatically indexed**; their existing upload/source controls remain available. No new private photos or secrets should be uploaded. New gallery and affiliate controls use English fallback copy.

Activation: a Firebase owner must review/publish updated **Firestore rules** for `cmsImages`; existing Storage rules must already be deployed. No Cloud Function is needed for gallery operations. Vercel deploys alone do not activate the new rules. Actual authenticated multi-upload, metadata persistence across accounts and paginated selection remain owner acceptance tests after activation. Rules emulator tests are included but not run without Java.

### Growth & partners → Paid sponsor banners → Affiliate link

An optional HTTPS affiliate URL overrides the normal Destination for **Visit sponsor**. You can supply only an affiliate link; a separate normal destination is then optional. Leave it blank to use the original destination. Attribution query parameters/fragments are preserved; URLs with credentials or unsafe schemes are rejected by the server. Public banners retain Paid sponsorship and `rel="sponsored noopener noreferrer"` and automatically show a commission disclosure for affiliate links. Enabled/date/placement behavior remains unchanged. Preview links with invalid/unfinished URLs are not clickable.

The updated **community Cloud Function** must be deployed to save affiliate URLs. The UI checks the function's `sponsorAffiliates` acknowledgement and does not claim unsupported fields were saved by an older function. Configure partner-approved tracking links with the partner yourself; this feature does not create affiliate accounts, shorten URLs, redirect through the app, track commissions, report conversions or change billing. Do not put credentials or private member details in tracking parameters. Review the destination, disclosure and partner terms before enabling.

## Accessible multi-image upload queue

**Exercises → Upload multiple images for the selected exercise** jumps to and focuses the selected exercise's gallery file-picker button. In the gallery:
1. **Choose images** (keyboard button or native multiple-file input), or drag files into the dashed upload area. Up to ten JPEG/PNG/WebP files, max 5 MiB each. The picker may be reopened to add files; duplicate name/size/modified-time entries are skipped. Invalid files show feedback without discarding valid files.
2. Review filenames, local thumbnails, sizes and Ready status. Remove unwanted entries before upload. Selection does **not** start uploading automatically.
3. **Upload queued images** explicitly starts the sequential batch. Count/progress and per-file states distinguish ready, uploading, saved, failed and cancelled. Retry an individual failed image or failed images only; successful rows are not re-uploaded. Remaining files pause on Storage/auth denial instead of repeating the same denied operation ten times.
4. Select acknowledged images in the shared gallery and save the exercise separately. Existing target/crop/reuse behavior remains unchanged. Refresh is available even with failed files queued, to check uncertain registrations before a retry.

Choose/Remove/Clear remain usable in a local owner preview for inspecting/preparing a temporary queue, but upload buttons require a real verified Google session and server rules still authorize every write. Preparing a nonempty unsaved queue protects against accidental navigation via the existing editor dirty-state prompt; Clear queue or Discard releases it. Queues/files live only in this page, are not persisted to localStorage and are cleared on account change/unmount/discard. Object URLs are revoked when entries are removed/cleared/unmounted. Stop aborts active uploads and ignores late UI completion; a file or Firestore registration already in flight may still finish. Refresh before retrying uncertain failures/cancellations to avoid duplicates. Clearing the queue never deletes saved Storage/gallery assets.

### Resolving `storage/unauthorized`

This error is from **Firebase Storage**, not the Firestore exercise collection. A successful 30/30 exercise initialization does not prove Storage authorization. The existing policy permits only the verified configured owner or a token with `admin: true` to create public editorial images under their own UID; a Firestore `admins/{uid}` entry alone is not a Storage claim. The uploader now checks this claim/owner distinction before starting a request. It cannot deploy rules or grant privileges.

The Firebase owner must review the checked-in `storage.rules` against the currently deployed rules and publish them to the existing `calathltx.firebasestorage.app` bucket. From a current repository checkout:

```sh
firebase deploy --project calathltx --only storage
```

This replaces the targeted live Storage rules; preserve legitimate rules for other existing data first. Do not make uploads public or use allow-all test rules. The gallery's `cmsImages` Firestore rules from PR #16 must separately be deployed for metadata registration. Refresh sign-in after the owner grants any admin custom claim. The error panel links to the existing owner activation guide and identifies the bucket/project without exposing private object paths. Zero successful uploads never reports that an image is ready to select.

This change **does not alter Storage/Firestore rules or deploy Firebase**. It improves discoverability, queuing, retry/error handling and early feedback, not the live policy. Real owner upload/registration success must still be checked after Firebase activation. New labels use English fallback. Tests exercise queues, invalid/oversized batches, drag/drop, partial success, permission pauses, retries, cancellation/late completion, object-URL cleanup and local-preview upload gating using a mock upload boundary; no live assets are written.

## Split a shared poster by total position count

In an exercise editor, **Split one image into positions** (Swedish: **Dela en bild i flera positioner**) accepts **2–10 total positions, including Start and End**. Choose/upload the poster as Start above, or enter the shared source URL. Select the total, then **Split image across all positions** and confirm the replacement. Three produces Start/one intermediate/End; five produces Start/three intermediates/End. The same source is assigned to all panels with equal-width, full-height crops ordered left to right.

Each panel's crop editor also has matching **Part 1/N … Part N/N** buttons (Swedish **Del**), with left/right labels and center/middle on odd totals. Two retains Left half/Right half. Full image, pointer selection and percentage inputs remain available for manual refinement. Posters with headings, margins, uneven spacing or multiple rows need manual crop refinement; this feature splits one horizontal row, not automatic pose recognition or image generation.

Changing the count selector alone does not alter the exercise. Applying is a draft operation: replaces all position image URLs/crops, adds intermediate records as needed, and removes trailing intermediates if reducing count (confirmation required). Existing retained intermediate IDs/captions and other exercise fields are preserved. New IDs are generated locally. Save & publish still uses existing validation/revision rules; Discard restores saved metadata. Count is derived from Start + intermediates + End, not a new backend field. No new Firebase rules, function or Storage deployment is required beyond existing multi-position support. No live shared data is modified by local splitting.

Unit/UI checks cover 2–10 slice coverage/bounds, 3/5 center labels, preserved metadata, invalid inputs, confirmation cancellation, applying 3/5, manual refinement, mock save and discard. Real authenticated publication remains a separate acceptance check.

## Starter guides and an empty article library

Six editorial topics now have English and Swedish editions (12 starter records): first 15-minute home session, following exercise positions, adapting without pushing through pain, everyday food, sleep and recovery. Includes local bundled illustrative cover images, alt text, SEO descriptions/tags and relevant source links. No fabricated testimonials, credentials or professional review. General educational content is not a diagnosis, individualized exercise clearance or prescribed diet. Nutrition/sleep guidance cites NHS/CDC; app-specific technique/recovery advice is editorial.

When the loaded list contains no published posts, **Guides & articles** displays the built-in starter collection with an explicit Starter guides/provenance label. This also works before shared CMS publishing or when shared reads are unavailable; it does not claim that a Firestore write succeeded. Once any published shared article is loaded, that shared list replaces the built-in collection. **If all shared articles are later unpublished/deleted, built-in starters appear again by design.** They are not copies of unpublished owner edits. This is a site fallback, not a cloud publication or substitute for CMS controls. English/Swedish articles follow the existing language filter; French/German visitors can explicitly include English articles. Stories/Updates may remain empty—we do not invent member stories or release claims.

In **Admin CMS → Blog & CMS** or **Growth & partners**, select **Import missing starter articles** (SV: **Importera saknade startartiklar**) as a real verified Google administrator. Confirmation explicitly publishes only missing starter IDs. Each ID uses a Firestore transaction: existing edits/drafts are preserved, and retrying a partial import skips existing records. No automatic browser write, background publication, overwrite or backfill of existing starter covers. Existing starters with old image links can be edited manually. Once imported, edit title/body/status/SEO/images normally in Blog & CMS. This coding session does not authenticate as the owner or publish records. Normal existing `posts` rules are required; no new rules or Cloud Functions.

App startup no longer briefly exposes legacy fabricated seed posts while the shared list loads. Successful article snapshots clear earlier read-error messages. Bundled guides are passed to the public renderer only, not inserted into the CMS list as though they had been saved.

### Multiple-position rules reminder

The optional `exerciseMedia.positions` list requires the already-checked-in `validPositionCaption`, `validPositionCaptions`, `validPosition` and `validPositions` helpers; `validExerciseMedia` must include `positions` in its allowed keys and call `validPositions(data.positions)` when present. The latest repository `firestore.rules` includes all of these, supports up to eight intermediate positions (ten including Start/End) and preserves admin-only revision-checked writes. Publish the complete reviewed file to **calathltx → (default)** if the live rules are older. The count/slice controls from PR #19 use these existing fields and require no additional rule schema. Storage uploads and gallery `cmsImages` metadata have separate existing rules; do not weaken them to make position saves work.

## Dedicated member Dashboard

**Dashboard** is now a main navigation destination at `/?page=dashboard`, shared by homepage and webshop. Personal Schedule/Timer navigation is inside Dashboard; footer shortcuts point to Dashboard anchors. Guests get a sign-in prompt, not personal tools; an existing member session opens its dashboard. Website/app/account/CMS authentication and owner-only authorization are unchanged. Signing in to the Dashboard does not grant an admin role.

The website Dashboard contains Today/daily focus, notifications, shared community/rewards/challenges, profile/weekly schedule builder, live timer/check-in, full plan-gated exercise library, workout calendar, streaks/XP/achievements/reminders, progression/measurements/photos/exports/friends and member pricing/referral/gift tools. Internal section links reach plan/timer/exercises/calendar/community/membership. App mode keeps its focused member tools; app→membership opens Dashboard membership.

The homepage remains a public presentation **even when the visitor is signed in**: hero (no saved workout count/plan), local non-persisting goal selection, labelled public app/progress showcase, stories/guides, four public exercise examples and public plan comparison. It does not render the real profile builder, timer, completion forms, personal dashboard/rewards/challenges or local referral/gift tools. Member identity may still be shown in the shared account menu; that is not a public display to other visitors. Public plan prices ignore local referral discounts. Primary workout/schedule CTAs open Dashboard, and member plan preview links use existing isolated demos. No user history/profile/measurements/photos are deleted. Public goal choice does not overwrite the member profile.

This is a frontend organization change with **no new Firestore/Storage/function schema**. Shared saves still require current owner-only backend rules. The attached older rules examined during this task included gallery/positions but lacked shopProducts and still authorized generic admin claims/registry entries; replace with the complete reviewed latest rules if that is the deployed version. Publishing a Vercel build does not deploy Firebase rules. Preserve legitimate unrelated live rules first. The Dashboard does not repair product permission failures by exposing drafts/public writes.

Regression checks render main vs Dashboard for signed-in and signed-out sessions; assert personal controls remain confined, public sample showcase stays, guest Dashboard never evaluates private children, member sections/anchors remain, public prices don't use local discounts and shared shop links are updated. Real Firebase owner operations remain separate acceptance work; no backend data/deployment changes performed.
