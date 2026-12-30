# Floating training assistant

The authenticated Dashboard/app wellness owner keeps one shared draft and one server revision. The assistant and its consent checkbox move into a bottom-right, collapsed-by-default, non-modal panel (390px maximum; viewport bounded, internally scrollable). On mobile app mode it clears the bottom navigation and safe-area inset. It is not placed on marketing, guest views, CMS or incomplete onboarding. If the private wellness state cannot load, existing loading/error/retry stays visible rather than fabricating consent.

A portal to document.body lets the panel remain available even when the app's meal/wellness tab is hidden. Closing, Escape or navigation shortcuts minimize, not unmount, the chat: unsent question/response remains until the account/workspace unmounts. Escape restores focus to the launcher, panel is labelled as a region (non-modal, no focus trap). Main form remains usable. Dashboard #training-assistant links and mobile select/hash open it. Auth/account-bound parent teardown removes overlay and local chat state.

Privacy/model processing details remain available under an expandable disclosure. Safety note is still visible; saving consent uses **the existing saveWellness path**, revision/conflict rules and acknowledgment. It also saves any other meal/goal edits in that draft, expressly disclosed in the panel. Save failures preserve draft, remain actionable on the page and appear in the panel. No AI call happens on open, checking consent or saving. Submission remains disabled until consent and edits are saved; the handler also checks the gate. Runtime/CMS model switches, server identity/consent/adult/quota checks unchanged. Existing Vercel/Firebase activation still required; this PR itself requires no new cloud rules/functions/env.

## Preview

Documented isolated /?demo=pro&tab=wellness (or Basic) shows the same portal and chat layout without saved consent, AI requests or Firebase writes. Demonstration checkbox is in-memory only; save and Ask remain disabled. No pre-seeded real member information.

## Checks

- Real account: launcher in Dashboard and every app tab after private wellness load, above mobile bottom nav. Not visible for guests/incomplete onboarding/CMS. Portal is removed on sign-out/account change.
- Open/close/Escape/focus and #training-assistant deep links. Reopen preserves question; disclosure reachable and labels readable on narrow view/virtual keyboard.
- Consent alone does not enable Ask before save. Existing dirty goal/meal changes require save and maintain revision checks. Failure preserves draft; both save locations show same acknowledgment. No real backend operation tested by a demo.
- Desktop/mobile, day/night, overlay below auth/CMS modal layer, close button fixed while body scrolls. No background request/push/notification on open.
