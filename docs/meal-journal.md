# Meal journal and nutrition graphs

## Behavior

- Period controls select7 or30 calendar days, default last7 days through today; arrows move a full period, Through today resets the end to today, date field picks a custom start. List/charts/shopping use the same range. All saved recipes can still be opened from the existing chooser, which reveals their period. No recipes are deleted when hidden by range/search/status filters.
- New searchable date-grouped meal cards show name, ingredient quantities, planned/eaten badge and nutrition. Planned card is per recipe serving. Eaten card shows total for explicitly logged eaten servings. Click Open to focus the same editable recipe, not a duplicate. Closing editor retains changes in the parent private draft. Max60 meals/30 ingredients per recipe and all existing save limits remain; no unlimited history implied.
- New optional persisted `status: planned|eaten` and `consumedServings` fields. **Legacy recipes stay planned**, no guessed historical intake. Mark1 serving eaten in editor, then adjust a decimal number from0.1 to the recipe yield. Future/empty recipes cannot count as eaten. Undo returns to planned without deleting ingredient data. The meal's date is the intake date. This is a single logged eating event per meal record, not a leftover/inventory model. If eating the same recipe on another date, use a separate record.
- Graphs derive eaten amount as sum(ingredient grams × per100 /100) / recipe servings × eaten servings. Source recipes and independent health/workout docs are never mutated by chart math. Changing recipe quantities also updates the associated log estimates; no frozen historical recipe snapshot/versioning is introduced.
- Daily energy bars and protein/carbohydrate/fat lines, numeric logged-meal/day/energy/protein/fibre summaries and accessible daily data table. Null values remain gaps/—. **No logs is unknown, not no food**; actual zero nutrient is allowed when logged. Any missing nutrient in an eaten entry marks that nutrient unknown for that day. Partial summary covers only fully known logged days and displays incomplete-day count. Recording meals doesn't prove complete diet coverage, nutritional adequacy or physical consumption. No calorie budget, weight-loss pressure, medical guidance or rewards.
- Existing explicit Save wellness + private revision checks handle persistence; charts include current **draft** edits until server acknowledgment. A frontend old-backend response that strips status/portion metadata is detected rather than falsely announcing success/discarding the draft. An old backend may have written only its understood fields; export retained draft, update backend, reload server revision and reapply before retry. Never use open Firestore rules as workaround.

## Activation

Deploy latest **community** via existing approved owner GitHub workflow for the validated optional meal fields, then frontend. No new Firestore/Storage rules, env values, external services or AI calls. Review changes first. Existing privacy/verified UID isolation/admin audit/consent scopes retained. A Vercel build alone does not update Firebase validation. Old-client recipes remain compatible; full cloud two-session save/reload still requires authenticated acceptance.

## Acceptance

1. Load existing meal with grams, yield and source values. It is planned and excluded from intake totals. Nothing is migrated/deleted.
2. Recipe200g at300kcal/100g, yield2, consumed0.5 →150kcal. Verify list, daily table and graphs agree. Change grams, undo eaten, filter/range changes; no source or workout/weight history is overwritten.
3. Missing nutrient →— and incomplete warning, not zero. Empty recipe and future-date eaten denied, invalid serving values rejected server-side. Last7 day range crosses month/year/leap dates without dropping a day.
4. Save, await real server acknowledgment and reload same UID in another session. Older revision must be denied retaining draft. Another member may not read/write this account; no auto import of legacy local data.
5. Test narrow and wide screens, keyboard cards/filter/date/editor controls and accessible chart data, which should also work without SVG graphics. Correct raw/cooked source remains user responsibility.

Preview: existing documented /?demo=pro&tab=wellness (Basic too) shares the components. Create manual ingredients/values in memory, mark eaten and view charts. No prefilled official meal/health values, no Firebase save, actual official search or AI calls. This validates presentation/math only, not cloud persistence.
