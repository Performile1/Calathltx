# calathltx.com – 15-Minute Calisthenics Platform

Multilingual (`EN`, `FR`, `DE`, `SV`) 15-minute calisthenics web app with an injury-adapted weekly schedule generator, built-in Circle/EMOM timer with Web Audio cues, 30-exercise library, progression tracking, Day/Night mode, **Creem** membership config, and **Firebase** architecture blueprint with automatic `localStorage` fallback.

## Admin CMS access

Only the verified Google owner account may open the CMS. The public owner-preview shortcut is removed; local/cached roles, generic admin claims and registry entries grant no CMS access. Publish this release’s reviewed Firestore/Storage rules and community function to enforce the same restriction on the backend. See [owner-only rollout](docs/owner-only-cms.md). Regular member sign-in remains available.

## Local Development

```bash
npm install
npm run dev
```

Build and type-check:

```bash
npm run lint
npm run build
```

## Environment Variables

Copy `.env.example` to `.env` and fill in your values when deploying:

### Creem (Merchant of Record)

Create monthly and yearly payment links in your Creem dashboard (`creem.io`):

```env
VITE_CREEM_PRO_MONTHLY_URL="https://www.creem.io/payment/..."
VITE_CREEM_PRO_YEARLY_URL="https://www.creem.io/payment/..."
```

> **Security:** Never rely solely on `?checkout=success` to grant Pro access in production. Verify `checkout.completed`, `subscription.active`, and `subscription.canceled` inside a server-side endpoint or Firebase Cloud Function using HMAC-SHA256 signature verification (`CREEM_WEBHOOK_SECRET`), then update `users/{uid}.plan` via Firebase Admin SDK. A ready-to-adapt snippet lives in `src/config/creem.ts`.

### Firebase — new Calathltx connection

The app now targets project **`calathltx`**, database **`(default)`** and bucket **`calathltx.firebasestorage.app`**. The former project/key is not a fallback. Before merging/deploying this release, set **`VITE_FIREBASE_API_KEY`** yourself from this exact web app's Firebase configuration (Production/Preview as appropriate), then rebuild. All other known client identifiers are checked in; optional matching overrides are documented in `.env.example`.

Without the API-key variable, or with mismatched old identity overrides, the site displays a setup-required screen and does not import the application/Firebase SDK. This is not a deployment failure and does not activate Firebase. Never put OAuth client secrets, service-account keys or server credentials into `VITE_*` variables.

**[Full owner setup, deployment, initialization and acceptance checklist](docs/firebase-calathltx-setup.md)**

```sh
npm run firebase:check  # checks target files only, no deployment
# AFTER reviewing/testing rules, from an authenticated owner workstation:
# npm run firebase:deploy -- --confirm-reviewed-rules
```

This connection change does not deploy Firebase or migrate old users/documents/images. Vercel variables alone do not deploy Firestore/Storage rules or the community function.

Reference Firestore Security Rules, Storage Rules, and data schema (`users/{uid}` including `locale` and `theme`, `profile/main`, `workouts/{workoutId}`, and `progressPhotos/{photoId}`) are available inside the app under **Rules & webhook** and in `src/data/architectureDocs.ts`.

## Deploying to Vercel or Netlify

### Vercel
1. Import the repository in Vercel.
2. Framework preset: **Vite**, Build command: `npm run build`, Output directory: `dist`.
3. Add your `VITE_CREEM_*` and `VITE_FIREBASE_*` environment variables in Project Settings.
4. Deploy.

### Netlify
1. Connect the repository in Netlify.
2. Build command: `npm run build`, Publish directory: `dist`.
3. Add environment variables under Site configuration → Environment variables.
4. Deploy.

## Internationalization (i18n)

All copy, exercises, injuries, success stories, roadmap items, and dates/numbers are localized across:
- `src/i18n/en.ts` (default/fallback)
- `src/i18n/fr.ts`
- `src/i18n/de.ts`
- `src/i18n/sv.ts`

## Community, sponsorships and launch campaigns

See [the member experience rollout guide](docs/community-launch.md) for the new Today screen,
partner wallet/shop, invitation challenges, private sharing, admin sponsor/campaign controls,
exercise video drafts, lifestyle blog and **required Firebase activation**. The frontend build
alone does not deploy Cloud Functions or Firestore rules. Existing paid subscription dates
must be extended with the payment provider; campaign grants never silently change charges.

## Exercise media CMS

All 30 exercises are available under **Admin CMS → Övningar / Exercises** for start/end image and video URL corrections. Shared saves require the Firestore rules to be deployed by a Firebase project owner; the Vercel build alone does not activate them. See [setup, editing and tests](docs/exercise-cms.md).

## Webshop

Public catalog at `/?page=shop`; manage products in **Admin CMS → Shop / Webbshop** as the verified Google owner. Stock/POD classification, product images, pricing and external product checkout links are supported. New Firestore product rules require owner publication; orders, automated inventory and POD supplier fulfillment are not integrated. See [webshop activation and limits](docs/webshop.md).

## Signup survey campaign

The verified owner can configure **Admin CMS → Signup survey**, including questions, EN/SV copy, homepage CTA/popup, dates and optional one-account survey reward with a 7-day self-reported check-in. Disabled by default. Updated Firestore rules and community function require owner deployment. No device/IP enforcement or payment-provider billing changes are implied. See [survey setup and limits](docs/signup-survey.md). Product editor primary action is now **Save & publish**; explicit Save draft remains available.

## Publish the community backend from GitHub

A ready-to-install keyless **Firebase community** GitHub Actions template tests PRs without cloud credentials and can publish only `community` from `main` after a protected-environment approval. The template must first be copied to `.github/workflows/firebase-community.yml` by the repository owner; this PR cannot publish workflow files. Deployment is **disabled by default**. The Firebase owner must first configure GitHub reviewers/branch restrictions and Google Workload Identity Federation; no service-account keys or `FIREBASE_TOKEN` are needed. See the [browser-first setup guide (Swedish)](docs/community-github-deploy.md). This workflow does **not** publish Firestore/Storage rules, import CMS data or migrate users.

## Private member accounts rollout

Real member login now requires Firebase verification and the new private-member backend before entering the workspace. The exact verified Google owner can administer real Auth accounts and inspect private data. Ordinary accounts access only their own saved state/photos; session caches never import shared device history. Server derives nonfinancial XP and selects in-app campaigns from saved activity. See [owner rollout and acceptance](docs/private-members.md) **before merging the frontend**: publish reviewed Firestore/Storage rules, updated community and the new auditCmsWrites trigger, configure Auth/password providers/runtime IAM/CORS and test two real accounts. Existing community-only GitHub deploy does not deploy rules or the new audit trigger. No shared starter password is set.

## Friend messages

Real verified members can request/accept friends by shared UID, then send private in-app text messages with blocking/reporting and audited owner review. Requires updated community function; review the server-only Firestore paths. Local sample leaderboard contacts do not message real users. Empty campaign notices are hidden; genuine load failures remain visible. See [activation, privacy and limits](docs/friend-messages.md).

## Gym logs and commercial preferences

Manual gym entry and a generic UTF-8 CSV template (Excel-compatible) are in Workouts/Progression. Import preview skips known duplicates and appends without overwriting existing history. Direct binary Excel/source-app sync isn't included. The owner can configure a separate paid-member mat CTA and billing/benefit-provider preferences, but no automatic charge, mandate, invoice or wellness receipt is issued by a settings flag. See [rollout and limits](docs/gym-commerce.md).
