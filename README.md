# calathltx.com – 15-Minute Calisthenics Platform

Multilingual (`EN`, `FR`, `DE`, `SV`) 15-minute calisthenics web app with an injury-adapted weekly schedule generator, built-in Circle/EMOM timer with Web Audio cues, 30-exercise library, progression tracking, Day/Night mode, **Creem** membership config, and **Firebase** architecture blueprint with automatic `localStorage` fallback.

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

### Firebase (MVP Backend – optional during local preview)

When these variables are omitted, the app runs seamlessly with `localStorage`. To connect Firebase later:

```env
VITE_FIREBASE_API_KEY="..."
VITE_FIREBASE_AUTH_DOMAIN="..."
VITE_FIREBASE_PROJECT_ID="..."
VITE_FIREBASE_STORAGE_BUCKET="..."
VITE_FIREBASE_MESSAGING_SENDER_ID="..."
VITE_FIREBASE_APP_ID="..."
```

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
