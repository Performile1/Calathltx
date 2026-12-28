# Owner-only Admin CMS rollout

## Policy

Only a Firebase-authenticated **Google** session with verified email **wigrund81@gmail.com** may open Admin CMS or use privileged CMS actions. The token must contain `email_verified: true`, the exact owner email and `firebase.sign_in_provider: google.com`. Firebase validates the token before server evaluation. No password/email-only, anonymous, local preview, cached role, custom-provider token, generic admin claim or Firestore registry entry grants administrative access. Regular member Google/local previews remain member experiences; they cannot acquire the CMS. A Google-linked account signed in through a different provider must sign in through Google.

The public **Open Admin CMS (owner preview)** action is removed. Local logins cannot select seeded admin members, and stored roles are demoted on load. Header/mobile/footer/account admin controls and the entire CMS mount are gated by a live token check, denied by default on startup. Token/account loss closes the panel; cached owner-email local data cannot open it. Technical guide rendering is also owner-gated. Firestore rules, Storage rules and the `community` callable use the same owner-only restriction, not only hidden buttons.

The owner UI requires a matching initialized Firebase member session as well as the token check. If account initialization is denied, publish the correct reviewed rules and retry; no local preview bypass is provided. A fail-closed token observer prevents stale asynchronous checks authorizing a different user. None of this grants paid membership to ordinary members or removes their own account/workout access.

## Required activation—merging alone is not sufficient

1. Merge/redeploy the frontend to remove public/local owner-preview access. This PR does not merge itself or alter production deployments directly.
2. Firebase owner reviews **both** `firestore.rules` and `storage.rules` against current live policies, preserving legitimate unrelated rules. They replace the targeted live rules. Generic admin/registry grants are deliberately revoked for CMS/privileged access by this policy.
3. From the latest checkout, authenticated as Firebase project owner, run the existing guarded deployment workflow:

```sh
npm install -g firebase-tools
firebase login
cd functions
npm ci
npm test
cd ..
npm run firebase:check
npm run firebase:deploy -- --confirm-reviewed-rules
```

This targets only the configured `calathltx` project, `(default)` Firestore, existing `calathltx.firebasestorage.app` bucket and community function. This session cannot perform Firebase owner deployment; **live rules/function enforcement remains unverified until owner deployment**. Do not put service-account files or secrets in the browser or Vercel Vite variables. Never use allow-all rules as a workaround.

4. Sign out of any old local account. Use **Continue with Google**, choose the owner account and ensure Google sign-in is authorized for your domain. Admin CMS appears only after the live owner check succeeds. Confirm exercise save/upload, article import, sponsor settings and notification administration.
5. Test a signed-out visitor and ordinary member (also a non-owner with an old admin custom claim/registry entry): no CMS controls or panel, direct privileged operations denied. Member-owned account/workout access must still work. Sign out of the owner account and confirm CMS disappears immediately. Existing sessions may need refreshed tokens. No bulk user/data deletion or migration is performed.

## Verification scope

Unit/UI tests cover owner token allow/deny combinations, removed owner-preview button, local spoofed owner/admin identities, retained member Google sign-in, full App rendering with forged stored admin data, and demoted local roles. Backend emulator tests now use owner token fixtures and deny non-owner admin claims, non-Google owner tokens and unverified identities. They require Java and the Firebase emulators and are not claimed executed by the regular unit suite. Node function import checks do not prove deployed access control.

No live Firebase rules, functions, users, claims, registry entries or assets are changed by this coding session. No credentials are requested. Firebase Admin/console operators with project IAM privileges remain outside browser Security Rules; control those project permissions separately. Source code/public documentation is not a secret store.
