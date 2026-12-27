# Exercise media CMS

## Scope

Open the app’s **Admin CMS → Övningar / Exercises**. All 30 catalog exercises are listed immediately, including Pro movements, with their existing names/category and stable IDs. Search by name or ID and filter by category. This does not add or remove workout definitions or change membership access.

Each exercise has independent start image, end image and video URL fields, a draft preview, explicit **Save & publish exercise**, discard, reload and default-image controls. Isometric exercises can copy the start image to the end image. The five supplied posters are available in the reference gallery, not assigned automatically to endpoints; a full poster is not a substitute for a correctly cropped exercise pose.

- Images: direct HTTPS URLs or root-relative local image paths. Publish assets on your own image host or in this repository’s public assets and paste the resulting path. This release does **not** provide file uploads or a crop tool.
- Videos: HTTPS YouTube, hosted video file or other video-page URL. YouTube and `.mp4`/`.webm`/`.ogg` files support an opt-in preview player; other links open in a new tab. External players load only when explicitly opened.
- Empty image fields restore the current built-in image/vector endpoint. Broken overrides fall back to the built-in illustration.
- Empty video fields hide the video after saving, including any legacy video for that exercise. New video links are not labelled coach-reviewed merely because they were saved.
- Save publishes immediately for all visitors using the library/timer. There is no separate approval workflow. Check the technique with a qualified coach before publishing.
- Unsaved edits are protected when switching exercises, admin tabs, closing the panel or leaving the page. Background snapshots do not overwrite a draft. Each write compares a revision in a Firestore transaction; stale writes fail and ask the editor to reload.

## Shared persistence and activation

Media is stored in `exerciseMedia/{exerciseId}` in the existing **named Firestore database**, not localStorage or `settings/community`. Each record contains `startImageUrl`, `endImageUrl`, `videoUrl`, integer `revision`, server `updatedAt`, and the editor’s UID (`updatedBy`, not email). These documents and image/video URLs are public. Do not store secrets, private training footage or personal notes here. Writes require the existing verified Firebase administrator authorization and strictly validated fields/IDs. Deletion is disabled; restore defaults with empty fields instead.

**The Vercel build does not deploy Firestore rules or create production documents.** A Firebase project owner must review `firestore.rules`, then deploy it using their existing authenticated Firebase CLI:

```sh
firebase deploy --project <existing-Firebase-project-id> --only firestore:rules
```

Use the Firebase project already configured in `firebase-applet-config.json`. `firebase.json` targets the corresponding named database; do not switch to an unrelated/default database. This change requires no new Cloud Function and no service-account secret in the browser or Vercel environment.

After merging/deploying the frontend and rules:

1. Sign in using the existing verified Firebase administrator account or a UID present in the server-managed `admins` collection. Local demo accounts do not authorize writes.
2. Open **Admin CMS → Övningar / Exercises**.
3. Click **Skapa saknade övningsposter / Create missing exercise records**. This creates only missing records for all 30 exercises in a transaction; existing corrections are never overwritten. Repeat runs create zero records. Existing reviewed YouTube links are copied to new records, without inventing new review claims. Existing illustrations remain the defaults.
4. Select an exercise, change the URLs, inspect the draft and explicitly save. Saving a single exercise before initialization also creates that record. Success is reported only after Firestore acknowledges the transaction.
5. Reload and verify from a second browser session that images/video appear in the library and timer. Check an ordinary member cannot save. Concurrent administrator writes must not overwrite one another silently.

When rules/network access are missing, the admin shows an activation warning and shared save/initialization remain disabled. Public exercise panels keep their built-in illustrations. An empty collection is different from an unreadable collection; records are not falsely reported as created.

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
