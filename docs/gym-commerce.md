# Gym Workouts, Calathltx mat campaign and billing preferences

## Deployment and scope

Owner asked for manual gym workouts + generic import/export template, paid-membership mat offer configurable in CMS, reminder-fee settings, direct debit/invoice/wellness receipt and benefit providers. **This PR implements workout entry/CSV and configuration, NOT payment-provider activation, invoice collection, direct-debit mandates or issuing fiscal receipts.** No live account/data, campaign, bank/benefit agreement, fees or provider payment is changed merely by code preparation.

Publish latest reviewed **community** for new workout set/reps/load fields and owner commerce settings, and review/publish current Firestore rules. Existing private member snapshot and owner boundary retained; no new private-user data path. Public `settings/memberOffer` is get-only, billing policy owner-readable, both browser-write-denied. Functions use owner-authenticated audited writes. Vercel deployment alone does not publish Firebase. Existing invoice/payment simulations are not used as evidence of a paid bank transaction.

## Manual workouts / Excel-compatible generic template

**Dashboard → Workouts / gym import** under Progression, or app Progress tab. Enter date, title, total duration 1–180 minutes, body weight, notes and 1–60 exercise rows: name, sets, reps per set, load kg, RPE (0 means not assessed). Different sets with different load/reps can be separate exercise rows with sets=1. These are actual user-entered records, not seeded examples. Profile-weight correction vs a dated body-weight measurement remains separate; a workout weight is recorded on that workout, not retroactively copied into older measurements.

Download `/templates/workouts.csv` and `/templates/workouts-guide.txt`; the template is **headers only**, no demo workouts. Open/fill in Excel and export **UTF-8 CSV**, semicolon or comma. Direct `.xlsx`/`.xls` binary upload is **not implemented**. This first version does not claim SATS/STC/Nordic Wellness/foreign app direct synchronization or automatic mapping of undocumented formats. Users map their exported columns to the documented generic header. No gym passwords/API scraping.

One CSV row per exercise, grouped by `workout_id`. Same workout metadata (date/title/minutes/weight/notes) must match across grouped rows. ISO valid non-future dates. Max 1MB file, 2,000 data rows, 100 workouts per preview/import, 60 exercise rows per workout. Existing member snapshot max 1,000 logs/700KB still applies; UI rejects over-1000 batch rather than dropping existing history. Structured reps/sets/load are persisted server-side and also included in human-readable repsOrSec for existing history display/export compatibility. Imported gym data remains self-reported; does not mint economic partner points or certify attendance/performance.

Import parses/validates before showing title/date/duration/exercises for review, requires explicit Confirm import. Existing same ID or equivalent date/title/duration/exercise-string matches are skipped (not a universal fuzzy duplicate detector). Stable `gym_` source IDs survive re-import. Batch handler uses functional non-overwriting append so multiple imported workouts don't replace each other because of React stale closures. Different IDs with changed metadata may still be distinct records; review before confirming. No automatic overwrite or erase of existing workouts. Imports added to the private-session save queue; **only the existing server-save acknowledgment confirms persistence**, not an immediate queued notice. CSV export includes gym logs in generic format; cells starting formula-like characters are prefixed for Excel safety, so such edited labels may not round-trip byte-for-byte. Use trusted non-private exports for examples; don't send personal health/workout files to chat.

Both Basic and Pro may manually log/import/export the generic gym format. Existing Pro-only full-account exports/photo/chart feature gates unchanged. Explicit demos use in-memory sample sessions only, never real account writes; their new gym controls are the same component but do not prove live server persistence.

## Mat member offer (separate from partner rewards)

**CMS → Growth & partners → Calathltx campaign & billing policy**:
- Default paid membership **required**, both Basic and Pro. Owner can change paid requirement and eligible plans for future promotion text.
- Title/body/button/image URL or owner CMS upload, start/end date, manually maintained stock count, campaign terms and shipping included/terms. Disabled by default and stock zero; cannot enable without body, stock, campaign and shipping terms.
- Full-width public website CTA below hero and matching member Dashboard block. No partner point price or Redeem button. CTA leads to Dashboard membership. Stock zero/disabled/outside dates hides it. It is **not** an automatic mat grant, stock reservation, claim eligibility decision or fulfillment workflow. Owner reviews actual paid status, address, stock and terms before any mat confirmation. A trial grant or local plan flag is not payment evidence. Existing payment provider still determines checkout amounts.
- Optional exact old partner-offer selector disables **only that selected offer** in the same server transaction when settings saved. No title guessing or silent migration, no deletion or reversal of past redemptions/fulfillment promises. If nothing selected, old points offer remains until owner disables it. Review existing redemption commitments separately. Don't advertise both as the same offer accidentally.

## Reminder fee / invoice / direct debit / wellness providers

Owner settings are **preparation flags and policy records only**, clearly labelled in CMS. No fee/debt/receipt/order/provider entitlement is created, no public payment-method logo advertised as active, and no subscription is changed. Defaults reminder disabled/0, invoice/direct debit/receipt planning off and Epassi/Benify planned but not requested. Owner can add up to 20 provider names/countries including overseas; no fictional automatic integrations.

- Reminder fee: currency, amount in minor units (öre/cent), days, enabled policy flag and reviewed terms required for nonzero fee. This **does not schedule/send reminders, apply penalties or charge anyone**. Owner/legal/accounting team confirms contractual notice, statutory limits and applicable country/currency before integrating a real collection system. No legal default fee assumed.
- Invoice: requesting this option is not an issued invoice, numbered ledger, payment instruction or reconciliation. Needs selected invoicing/payment service and trusted payment-status events.
- Autogiro/direct debit: requires bank/payment-service merchant agreement, valid customer mandate, country/currency rules and reconciliation; checkbox does not authorize a withdrawal or start bank setup.
- Wellness receipts: record business name/organisation number/support contact/instructions, but **no receipt is generated from editable browser state or an unpaid plan**. Actual receipt export needs verified payment ledger/provider transaction, service description/period, seller identity, tax and accounting requirements. Owner must configure provider/accounting source and receipt numbering/retention process before creating real documents. Member cannot self-mark a payment verified.
- Epassi requires approved provider/merchant onboarding and separate payment handling. Benify/Benifex and foreign equivalents likewise require agreements/integration appropriate to each provider; no public undocumented API/login credential collection. Enter secrets only in the provider's protected setup when needed, never CMS free text, repository/Vite/chat.

Relevant owner references:
- Epassi supplier onboarding: https://www.epassi.se/sv/leverantor/friskvardspartner
- Benify/Benifex partner onboarding: https://benifex.com/sv/formans-kompensations-plattform/bli-samarbetspartner/
- Swedish wellness rules: https://www.skatteverket.se/privat/skatter/arbeteochinkomst/formaner/personalvardmotionochfriskvard.4.7459477810df5bccdd4800014540.html

Employer decides eligible reimbursement under rules; there is **no guarantee of friskvårdsbidrag** from having a receipt or subscription. Standalone purchase/rental of equipment is not a qualifying activity, so keep promotional mat/merchandise separate from the activity receipt; get appropriate advice on bundled promotions. No personal identity number is automatically collected for a receipt.

## Owner acceptance / evidence limits

Unit/DOM tests cover valid/invalid gym quantities/dates/CSV/decimal/quotes, group conflict, duplicate preservation, structured server round-trip, no fabricated entries, manual form queues real user input, no server-success claim, campaign disabled/stock/date hiding and paid-vs-free copy, owner-only commerce updates, exact old offer retirement and no billing operations. Added rule fixtures for public campaign/owner-private policy still need local emulators/Java; ordinary tests are not proof of deployed Firebase access control.

This PR does not finish the separately requested Livsmedelsverket meal planner/recipe ingredient mapping. Real provider integrations, receipts, automated mat fulfillment and arbitrary source-app/.xlsx adapters remain unimplemented—not activated by planning flags. Public campaign is disabled unless owner enables a real config. Member UI needs verified account; no preview bypass/test account provided. Preview demos can exercise shared gym form but cannot certify real server saves, payment, receipt eligibility or live member data. Owner should test two private accounts, multi-workout import retaining all history, refresh/cross-device round-trip and exact settings before launch.
