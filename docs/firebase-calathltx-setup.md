# Connect and activate the new Calathltx Firebase project

> **Owner-only CMS policy:** this release restricts CMS and administrative writes/uploads to the verified Google owner. Earlier instructions below about local owner preview, generic admin claims or the admins registry are superseded. They no longer authorize CMS access. Deploy the reviewed backend changes as described in [Owner-only CMS rollout](owner-only-cms.md).

## Scope and before-merge requirement

This release connects the frontend and community function to the **new** Firebase project. It does **not** deploy Firebase, copy old users/documents/images, grant campaigns or change payment-provider billing.

| Setting | Target |
| --- | --- |
| Project ID | `calathltx` |
| Project number / messaging sender ID | `192910872393` |
| Web app ID | `1:192910872393:web:ba31128aac3e3317f65498` |
| Authentication domain | `calathltx.firebaseapp.com` |
| Firestore database ID | `(default)` |
| Storage bucket | `calathltx.firebasestorage.app` (no `gs://`) |

**Set `VITE_FIREBASE_API_KEY` from this project's own web-app configuration before merging/redeploying.** The old project's key is deliberately removed and never used as fallback. Without the value, the deployed site shows a setup-required page; the real application and Firebase SDK are not loaded. That avoids a blank auth error or accidental writes to the previous project. A present value is configuration, not proof of successful Firebase authentication or deployed services.

## 1. Enter the web API key yourself

In Firebase **Project settings → Your apps → Calathltx → Config**, use the `apiKey` value from the same web app whose ID is in the table. Do not mix identifiers or keys from the old project.

In the Vercel project's **Environment Variables** page, add `VITE_FIREBASE_API_KEY`, choose the environments you will use (Production and Preview, and Development if needed), and save it. Values apply only to new builds; rebuild/redeploy after changing them. For local development, copy `.env.example` to `.env.local` and fill in the value yourself. Never commit that file or put the value into a PR/comment/chat.

The web config is browser-visible. Firebase web API keys identify the project; Security Rules and authentication enforce access. **Never use a service-account private key, OAuth web client secret, Firebase CLI token or other server credential as a `VITE_*` value.** No server credential is required in Vercel for this app's client connection.

Only `VITE_FIREBASE_API_KEY` is required. These optional identity variables default to the checked-in target values; omit them unless necessary:

```env
VITE_FIREBASE_PROJECT_ID="calathltx"
VITE_FIREBASE_AUTH_DOMAIN="calathltx.firebaseapp.com"
VITE_FIREBASE_APP_ID="1:192910872393:web:ba31128aac3e3317f65498"
VITE_FIREBASE_MESSAGING_SENDER_ID="192910872393"
VITE_FIREBASE_STORAGE_BUCKET="calathltx.firebasestorage.app"
VITE_FIREBASE_DATABASE_ID="(default)"
```

Remove old conflicting `VITE_FIREBASE_*` identity overrides from each deployment environment. A mismatch produces a setup warning naming the variable, never echoing its value. Overrides intentionally cannot redirect this release to a different Firebase project or database; changing the deployment target requires a reviewed code/configuration update.

## 2. Owner checks in Firebase

Use the existing **calathltx** project, not the former AI Studio project. The owner has reported creating the `(default)` database and `calathltx.firebasestorage.app` bucket; this session has not independently verified their live state.

- Enable Google sign-in. Authorize `calathltx.vercel.app` and `calathltx.com` and only controlled test domains needed for sign-in. Do not add every random preview hostname.
- Confirm the database and bucket above exist and remain access-restricted. Do not create a new/default replacement or delete the old database as a troubleshooting step.
- Cloud Functions deployment and Firebase Storage require the Blaze plan/billing. Review usage and billing before activation; no plan upgrade or billing change was performed here.
- Review `firestore.rules` and `storage.rules` against the new project's live rules. **CLI deployment replaces the targeted rule sources.** Preserve any live permissions not yet reflected in the repository; do not deploy permissive test/allow-all rules. The checked-in Storage rule denies all non-CMS prefixes, including private photos, unless separately reviewed rules are added.
- Current administrator recognition is the existing verified owner email in the rules/code, a server-issued `admin: true` claim or a Firestore `admins/{uid}` entry. Storage uploads require the verified owner or admin claim, not a registry-only entry. Claims/registry entries must be managed by the Firebase owner, never by a browser or a local demo.

## 3. Build/test and deploy from an owner workstation

Use a fresh checkout of the **merged** PR. Node 22 is required by the functions package. Install Firebase CLI and authenticate in your own environment; do not send tokens to the assistant:

```sh
npm install -g firebase-tools
firebase login

# Repository root: validate checked-in targets (read-only, no network)
npm run firebase:check

# Frontend checks using the repository's Bun lockfile
bun install --frozen-lockfile
bun run lint
bun run test
bun run build

# Function dependencies/tests
cd functions
npm ci
npm test
cd ..
```

Review security behavior with the local emulator suites (Java and Firebase CLI required):

```sh
firebase emulators:exec --project demo-calathltx-exercise-cms --only firestore 'bun run test:exercise-rules'
firebase emulators:exec --project demo-calathltx-cms-storage --only storage 'bun run test:storage-rules'
```

After owner review/testing, choose **one** deployment command:

```sh
# Guarded helper: checks all targets and requires explicit rules acknowledgement
npm run firebase:deploy -- --confirm-reviewed-rules

# Equivalent direct command (do not run a second time just to repeat the helper)
# firebase deploy --project calathltx --only functions:community,firestore:rules,storage
```

The helper always supplies `--project calathltx`; `.firebaserc` defaults to the same project. `firebase.json` deploys only this project's `(default)` database rules. `functions/database.json` points the Admin SDK at `(default)` as well. No Hosting deployment is needed: the frontend remains on Vercel.

The helper does not create database documents or migrate data. It cannot bypass owner permissions. Its target check verifies files only, not resource existence, credentials or security correctness. Do not run `firebase init` over these files or switch aliases to the old project.

## 4. Deploy the frontend and initialize deliberately

Once the API key is configured for the intended environment, merge/deploy the frontend on Vercel. Existing deployments retain their build-time variables. Then:

1. Open the new deployment and sign in with Google as the verified Firebase administrator. Old-project Firebase sessions/users are not migrated; cached Firebase UI sessions are cleared when the new project has no authenticated user. Device-local workout history remains device-local and is not deleted/copied by this release.
2. **Admin CMS → Exercises → Create missing exercise records**. The initializer creates missing records only; existing exercise edits are preserved. Confirm the shared count, edit one harmless caption, save and reload from a second browser.
3. Upload one non-private test image and save its exercise/article selection. Confirm a regular member cannot upload or edit the CMS. Public CMS images are not private progress photos.
4. **Admin CMS → Growth & partners**: review campaign dates/months and all sponsors/offers, then **Save shared campaign, sponsors, offers & videos**. This deliberately initializes `settings/community`; no grant or automatic charge occurs just because settings were saved.
5. Test a verified member reading shared settings and a server-timed workout/challenge. Wallet points require the actual server-timed flow; calendar/local logs do not mint them. Do not mass-grant a campaign until its terms and any payment-provider extension work are reviewed.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Setup-required screen | Add the new project's `VITE_FIREBASE_API_KEY`, remove mismatched optional overrides, rebuild. The key's presence cannot verify that it belongs to the project; compare locally with Firebase's Config panel. |
| Google unauthorized-domain / invalid API-key error | Confirm provider, authorized domain and the web key from this exact app/project. No client secret belongs in Vite. |
| Permission denied loading/saving exercises | Confirm the new project's `(default)` rules deployment, verified email, admin registration/claim, then retry connection. A local demo admin is not a Firebase login. |
| Upload permission denied | Confirm Storage bucket/rules, billing and owner/admin claim. A Firestore admin registry entry alone does not authorize Storage uploads. |
| Community unavailable | Confirm `community` deployed to the new project in `us-central1`, its runtime can access `(default)`, and shared settings were explicitly saved. More Vercel variables do not deploy Firebase services. |
| Missing old data | Expected: no migration is included. Plan a separately reviewed migration with exports/backups if old data must be retained in the new backend. Do not delete the old project. |

## Evidence and limits

This PR includes configuration/target validation tests and setup-screen checks. The sandbox has no Firebase owner deployment capability or Java/emulator runtime; no live Firebase deployment, data migration, authenticated upload/save or two-account acceptance test was performed. A build or a setup screen is **not** evidence that shared services work. The live API-key value must be entered by the owner; it is not provided in this PR.

Sources: [Firebase web configuration](https://firebase.google.com/docs/web/setup), [rules deployment and overwrite caveat](https://firebase.google.com/docs/rules/manage-deploy), [CLI partial deployment](https://firebase.google.com/docs/cli), [Functions setup](https://firebase.google.com/docs/functions/get-started), [Vercel environment variables and redeployment](https://vercel.com/docs/environment-variables/managing-environment-variables).
