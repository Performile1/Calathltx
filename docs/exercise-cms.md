# Exercise media CMS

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

Media is stored in `exerciseMedia/{exerciseId}` in the existing **named Firestore database**, not localStorage or `settings/community`. Each record contains `startImageUrl`, `endImageUrl`, `videoUrl`, optional `startCrop`/`endCrop` rectangles (`x`, `y`, `width`, `height` in image percentages), integer `revision`, server `updatedAt`, and the editor’s UID (`updatedBy`, not email). These documents and image/video URLs are public. Do not store secrets, private training footage or personal notes here. Writes require the existing verified Firebase administrator authorization and strictly validated fields/IDs. Deletion is disabled; restore defaults with empty fields instead.

**The Vercel build does not deploy Firestore rules or create production documents.** A Firebase project owner must review `firestore.rules`, then deploy it using their existing authenticated Firebase CLI:

```sh
firebase deploy --project <existing-Firebase-project-id> --only firestore:rules
```

Use the Firebase project already configured in `firebase-applet-config.json`. `firebase.json` targets the corresponding named database; do not switch to an unrelated/default database. Exercise cropping requires no new Cloud Function and no service-account secret in the browser or Vercel environment.

After merging/deploying the frontend and rules:

1. Sign in using the existing verified Firebase administrator account or a UID present in the server-managed `admins` collection. Local demo accounts do not authorize writes.
2. Open **Admin CMS → Övningar / Exercises**.
3. Click **Skapa saknade övningsposter / Create missing exercise records**. This creates only missing records for all 30 exercises in a transaction; existing corrections are never overwritten. Repeat runs create zero records. Existing reviewed YouTube links are copied to new records, without inventing new review claims. Existing illustrations remain the defaults.
4. Select an exercise, change the URLs, inspect the draft and explicitly save. Saving a single exercise before initialization also creates that record. Success is reported only after Firestore acknowledges the transaction.
5. Reload and verify from a second browser session that images/video appear in the library and timer. Check an ordinary member cannot save. Concurrent administrator writes must not overwrite one another silently.

The media listener reconnects on Firebase authentication changes and has a manual Retry control after a read error (disabled while an unsaved draft exists). Permission-denied is distinguished from connectivity failures; neither is silently treated as a successful save. When rules/network access are missing, the admin shows an activation warning and shared save/initialization remain disabled. Public exercise panels keep their built-in illustrations. An empty collection is different from an unreadable collection; records are not falsely reported as created.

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

For this combined release, a Firebase project owner must deploy **both** the updated crop rules and community function, using the same configured Firebase project/named database:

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

The Storage rule permits creation only by the existing verified owner or a verified Firebase user with a server-issued `admin: true` claim. The named Firestore `admins/{uid}` registry also enables CMS writes, but registry-only admins need a Storage admin claim from the Firebase owner to upload. No browser/local-demo flow can grant it. Storage rules are a separate authorization boundary from Firestore rules.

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

`firebase.json` retains the existing **named Firestore database**. Do not initialize a new/default database as a workaround. Deploying on Vercel does not perform this Firebase step.

5. Sign in with the existing verified owner, server-managed Firestore admin registry entry or admin custom claim. The UI now recognizes verified claims and registry admins, not only the bootstrap owner email. For registry-only admins, arrange the Storage claim separately if uploads are needed.
6. In **Admin CMS → Exercises**, create missing exercise records and test one image upload/save/reload. In **Growth & partners**, explicitly save shared settings to initialize `settings/community`. This initializes services but does not automatically grant campaigns or modify payment-provider billing. Review any campaign before granting it.
7. Verify from two accounts: an admin can edit/upload; an ordinary verified member cannot; members can load shared settings and use a server-timed challenge/session. Test image rejection, archive/restore, injury exclusion and caption languages. Existing emulator tests require Java and Firebase CLI and have not been run in this sandbox.

References: [Google sign-in](https://firebase.google.com/docs/auth/web/google-signin), [rules deployment](https://firebase.google.com/docs/rules/manage-deploy), [CLI partial deployment/named databases](https://firebase.google.com/docs/cli).

No live Firebase rules, functions, Storage objects or production documents were changed by this coding session. Firebase activation and authenticated end-to-end uploads/saving remain owner actions, not verified outcomes.

## Public showcase and safe demos

Signed-out website visitors see labelled example feature cards and links to `/?demo=guest`, `/?demo=basic` and `/?demo=pro` instead of personal Today, Community, progression and competition dashboards. Gamification/reminders remain member features; app mode retains its explicit guest-preview gate. These links can be used for preview acceptance tests without a test login.

Demos are isolated in-memory views, **not Firebase accounts**, paid entitlements or admin bypasses. They never replace/sign out the real account, persist workout changes, run shared reward/challenge actions, upload media or publish CMS changes. Exercise metadata may be read publicly. Guest shows the four existing examples; Basic shows the catalog with Pro exercises locked (17 built-in Basic exercises before archival); Pro unlocks all active exercise cards. Basic timer schedules exclude Pro movements. Progress cards are explicitly samples.

Storage security checks (local emulator only, not executed in this sandbox):

```sh
firebase emulators:exec --project demo-calathltx-cms-storage --only storage 'bun run test:storage-rules'
```
