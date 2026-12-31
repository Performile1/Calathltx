# Separate Dashboard views

The logged-in website uses one visible page at a time rather than a long stack of disclosures:

- Overview: XP/achievements, reminders, applicable notifications, daily focus.
- Training & plan: saved profile/plan, timer, exercise library.
- Progress & calendar: workout and gym logging/import, measurements, charts, photos, calendar.
- Meals & nutrition: meal journal, eating status, recipe editing, nutrient charts and shopping list.
- Recovery & goals: rest/sick days, goals and recovery-friendly next steps.
- Friends & messages: invitations, membership-ID connections and messaging.
- Community & rewards: actual community offers/challenges.
- Membership & family: plan choices, surveys, member offer and family seats.
- Your data: existing training/meal export and deletion-request tools.

URL format `/?page=dashboard&view=meals`. Refresh, shareable route, active navigation label, mobile page selector and browser history work without writing account settings. Existing section hashes such as #body-measurements, #meal-planner, #timer and #family-membership select their owning view. Unknown view falls back to Overview. The floating assistant's hash opens the existing panel without forcing a page. Explicit first-plan setup remains before completed-member pages. Signed-out visitors never get private tools.

Views use hidden wrappers while **keeping one mounted copy** of editors and data state: changing views does not reload the document, abandon meal drafts, reset timers or read another account. Sign-out/account changes still tear down private session components. Browser refresh/closing is not draft persistence; existing beforeunload/export/save acknowledgment still matter. Timer/subscriptions can continue while their view is hidden, as under the previous closed accordions—this release doesn't introduce pause-on-navigation.

Existing global private save errors remain outside pages. New wellness save errors/unsaved indicator stay globally visible with an action back to Meals/save; same private revision/draft is used for meals, recovery and consent. Backend loading/errors are retained. Auth/permissions/persistence/purchases have not changed. Training/Progress are still substantial related workflows, not a claim every component is split into a dedicated route.

Native accordion presentation is removed for page-associated outer groups, leaving an ordinary title/content when active. Shared detail components still work outside the page router (installed app's existing tab structure and isolated standalone previews); no standalone hash functionality removed. App uses its existing tabs, while the page partition only applies inside MemberDashboard. Modal/CMS/public shop and marketing remain separate.

## Acceptance / preview

- Actual site: completed verified account, switch all nine pages and verify only selected page content is visible. Save a meal draft, navigate away/back and verify draft retained. Save on server then reload another session; frontend tests are not cloud-save proof.
- Direct `view=...` URL, legacy #weight/#timer actual IDs, menu navigation, modified click/new tab and browser back/forward. Confirm target page opens before focus/scroll; onboarding completion reveals plan or explicitly launched timer.
- Floating assistant remains available after wellness state load across pages; new overlays don't appear for guests. Save errors remain visible even if their page is hidden.
- Existing documented `/?demo=pro&tab=dashboard&view=friends` (Basic also) exercises same MemberDashboard router with disabled invite forms/example ID and in-memory progress/meal controls. No real account, notifications, source search, writes or model calls. Some preview pages show explicit explanatory placeholders rather than live personal data.

Frontend-only. No Firebase rules/functions, env, provider, billing or live health/history changes. Existing functionality's backend activation prerequisites still apply.
