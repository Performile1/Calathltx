# Food autocomplete and source lookup

## Actual investigation
The public Livsmedelsverket endpoint responded during investigation and the official docs describe the same paginated list/item/nutrient routes. We cannot read the live Firebase logs or inspect which community revision is deployed from this environment, so the user's exact runtime failure is **not confirmed**. Existing search downloaded the full index sequentially per cold request, had no in-flight index sharing, exact substring-only matching, a generic save-error fallback, and a stale meal closure during item loading. No successful signed-in search or persistence is claimed by these changes.

## Changes

- Reusable accessible food combobox waits500ms and at least2 chars. No whole-meal form blocking while merely typing. Swedish names, diacritic-insensitive multiword matching, prefix/exact ranking, bounded20 results. Session-local query cache and server source/index/in-flight caches reduce redundant lookup. Quotas remain on existing authenticated callable path; quick typing can still reach the existing40/minute account ceiling. No external search/machine-generated ingredients or nutrient guesses.
- Up/down/Enter/Escape, selected-option scrolling, loading/empty/error states, retry and honest manual-entry alternative. Earlier query responses ignored; keyed per meal, unmount invalidates pending lookup and prevents applying it to another meal.
- Select a suggestion to fetch nutrients, **then confirm grams** with explicit Add ingredient. It defaults100g but creates no ingredient until confirmation. Ingredient grams/foodID/nutrients flow through existing save/revision/server-source-validation. Existing max30 ingredients unchanged. Meal drafts are not automatically persisted by selection.
- Source pagination uses fixed official paths,8s per-request timeout, bounded6-page complete index; shared cold in-flight index,1h cache. Broken rows filtered; unsupported/incomplete/unavailable response fails rather than inventing data. No failure cache. Detail cache/nutrient normalization retain missing as null. Entire source refresh can still be slow on network failures; do not describe cache as guaranteed availability.
- Callable source lookup errors now return lookup-specific unavailable instead of “Unable to save”; frontend distinguishes absent old-backend operation/auth/rate limit from no matches without echoing raw private errors. No Firebase credential or IAM changes.

## Deploy/verify

1. Merge frontend, deploy latest **community** via existing approved GitHub workflow. Vercel alone does not update Firebase foodSearch/foodDetails. No new Firestore/Storage rules, env or AI provider needed.
2. With owner-controlled verified account, Meals → Add/select meal → type a Swedish ingredient. Check suggestions, select correct raw/cooked item, set50g, Add, then Save wellness and wait for server acknowledgment. Reopen second session and compare. Try composite meal: database average is not a decomposition of your own recipe.
3. If lookup still fails, capture exact current UI error and callable logs for foodSearch/foodDetails (no tokens/private health payloads). Check latest community revision, public upstream access from Firebase and rate limit. Retry does not deploy functions or grant auth. Do not open Firestore rules as a workaround.
4. This release does not repair historical unsaved data or silently create ingredients in real accounts.

## Safe preview

Explicit /?demo=pro&tab=wellness (also Basic) includes a **fixture-labelled typeahead demo**: type gr/gradde to select example cream/creme-fraiche suggestions. They have no official nutrient values, no official source foodID and only in-memory additions. Real food search remains disabled in the demo meal editor; no external requests/Firebase saves. Fixture data must not be presented as official production results. DOM tests inject separate deterministic lookup functions and test race/confirmation behavior; those tests aren't live Firebase proof.

Sources: https://www.livsmedelsverket.se/om-oss/psidata/livsmedelsdatabasen/ (CC BY4.0; attribution preserved), public list inspected at https://dataportal.livsmedelsverket.se/livsmedel/api/v1/livsmedel?limit=2500&offset=0&sprak=1 .
