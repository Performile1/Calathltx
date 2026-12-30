# Member registration and consistent workspace

## User journey

Public Create account / Build plan links open `/?page=dashboard&signup=1` in registration mode. Existing Sign in links still open login mode. Google can authenticate a new or existing real account; password signups still require the verification email and a subsequent verified sign-in. No credentials, owner policies, claims, Firebase rules or billing entitlements are changed. Registration does not bypass verification.

A real authenticated private profile without a valid `onboardingCompletedAt` starts at the **same eight-step OnboardingBuilder** on Dashboard and installed app, before the timer, progression, family, nutrition and other member panels mount. This also applies to older accounts with an unfinished profile; their histories are not deleted or reset. Shop and privacy visits are not forcibly redirected. Root/home sign-in routes an incomplete verified member to Dashboard using history replacement, not a full reload of unsaved private state; invite query parameters are preserved. Completed accounts are not restarted or redirected to setup. First setup has sign-out and privacy access. Existing save-status/errors and unsaved export remain outside the first-plan screen.

Finish stores completion through the existing profile save path; it does not declare the cloud write successful. Observe the existing private server save confirmation. Existing plan edit/cancel and later profile edits remain available; workouts/measurements/photos are never reinitialized by this feature. On completion, the site reveals the normal Dashboard and scrolls to the saved plan (or timer for an explicit launch action).

## Design scope

`.member-workspace` / `.member-content` are shared by signed-in Dashboard, app workspace and documented isolated demo. They standardize semantic day/night surfaces, section spacing, 16px card corners, text input appearance/min44px height, textarea size, labels, ordinary action/summary touch targets, disabled states, focus/error treatment and max-content alignment. Responsive card padding is16/20px. Existing exercise illustrations/crops, SVGs, icon controls, charts, marketing pages, CMS and auth modals are not blanket-restyled. Member data, component feature gates, backend persistence and reward behavior remain unchanged. This is a visual baseline, not a claim every previously bilingual label or every external provider UI is redesigned.

## Test/acceptance

- New verified account and an existing unfinished account: first-plan screen before personal dashboards; no hidden default timer underneath. Password signup verifies before cloud persistence. Existing completed account: no restart.
- Complete all8 steps, await real server saved acknowledgment, refresh another session and check same plan/history. Edit/cancel profile remains non-destructive. Do not infer actual Firebase success from a UI or mock test.
- Preserve friend invitation query when redirecting home; explicit shop/privacy remains public. Saved plans don't redirect.
- Test day/night and mobile keyboard focus, text/control contrast, section navigation, calendar and timer controls/pose proportions; data tables remain scrollable. Public marketing/CMS styling unchanged.
- No Firebase deployment required: frontend only. Real registration email delivery/Google owner acceptance requires real test accounts and existing Firebase Auth configuration.

## Safe preview

`/?demo=pro&tab=setup` (also Basic) is an explicit in-memory first-plan preview. Inputs and completion never register real accounts or save private Firebase data; preview banner remains. `tab=progress` / `tab=wellness` use same scoped styles with clearly labelled separate demo state. Do not use demo as proof of live sign-in/save or entitlement.
