# Dashboard sections and friend cards

Dashboard retains top XP/reminders and open Progress/gym details. Friends, wellness/family, community, saved plan, exercise library, calendar and membership are native details/summary sections, closed initially. Today's focus and timer remain directly available. Main menu and quick navigation retain text labels alongside the existing Lucide icon family; these are product/feature icons, not third-party brand endorsements. Desktop quick nav is a single horizontally scrollable row instead of many wrapped rows; mobile retains the labelled selector.

Details hide **without unmounting**: editors, drafts, save status and workout state remain in memory. This deliberately does not stop all existing subscriptions/polling on collapse; changing data lifetime is outside a visual cleanup. A target hash, in-page shortcut, mobile selector or App programmatic scroll opens target ancestor details before focus/scroll. New error alerts inside collapsed panels open the parent panel. Global private save errors remain outside disclosures. Nested SVG/image proportions are unchanged. Existing first-plan gate remains before personal Dashboard tools.

Real friend area has matching paired cards (stacked mobile): invite a new friend by email/personal message, or connect an existing member by ID. Standard token surfaces, icon headings, input sizing, explicit action buttons, counters/help copy and private ID/copy control. Primary static labels follow selected SV/EN instead of concatenating both languages. Existing server operations, exact-email acceptance, permission gates, rate/duplicate checks, delivery notices and block/report remain unchanged. No new email service activated; no fake session/streaks or contact data seeded. Copy has clear success/fallback; IDs remain intentionally shared only with intended recipient.

## Preview

Explicit /?demo=pro&tab=dashboard (also Basic) previews shared navigation/disclosures, real invitation presentation in disabled preview mode, an example member-ID connection card and existing isolated progress/wellness components. No invite/request/copy/mail/real account/model/Firebase write is possible via the new friend preview. Sample data remains confined to explicit demo. For real messages/invites use owner-controlled verified test accounts after backend activation; no login bypass added.

## Acceptance

- Desktop/mobile menu links have decorative aria-hidden icons plus labels; no icon-only guessing.
- Collapsing then reopening a filled editor retains the text; save errors open containing details. Keyboard Enter/Space toggles native summary; focus ring visible.
- Deep-link to #gym-workouts, #friend-messages, #schema, #meal-planner and nested chart data opens correct ancestor; repeated same-hash link still works.
- Main header icon links preserve cross-page anchors/shop menu callbacks. Existing membership/plan gates and private first setup unchanged.
- Native tab order doesn't expose controls in closed details. Check both themes, mobile wrapping and no horizontal document overflow.

Frontend only: no new Firebase rules/functions, env values, paid integrations or live data changes. The separate #45 mobile assistant correction is not included or overwritten by this PR.
