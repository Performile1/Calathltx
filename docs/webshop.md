# Webshop and owner-only product CMS

## What is included

Public shop: `/?page=shop`, linked as Shop/Webbshop in desktop/mobile website navigation. Visitors can search published products, filter stock vs print-on-demand, browse up to six images, read product/fulfillment/return terms, see manual stock and follow a product-specific external checkout link. Product deep links: `/?page=shop&product=<id>` with browser metadata from the SEO fields. Unpublished/archived/invalid records are not displayed. There are no seeded fake products or claimed purchases. If rules/data are not activated, the page says it cannot load rather than fabricating stock.

Owner CMS: **Admin CMS → Shop / Webbshop**. The existing live verified Google owner restriction is unchanged. Local admin roles/preview/password accounts, generic admin claims and registry-only users cannot open CMS or write products. Ordinary customer login remains available.

Products have title, SKU, category, description, price (stored in integer minor units), currency (SEK/USD/EUR), status (draft/published/archived), fulfillment (stock/POD), integer stock quantity, delivery/production time, external HTTPS checkout URL, purchase/shipping/return terms and seller details, tags, SEO title/description, and up to six image URL/alt pairs. Reorder an image earlier or remove its selection. Upload with the existing owner-only image picker, or batch-upload and select from the existing reusable gallery. Uploads save public assets first; **Save product** separately persists the selection. Do not upload private photos or put API credentials in product fields/links. Existing gallery/Storage activation is still required.

Publishing requires a description, at least one image, positive price, delivery/production time and terms. A published product may be showcased without a checkout URL; the UI explicitly says checkout is not enabled. Stock products with zero stock have no buy button; POD products say made after ordering and ignore the stock count. Archive instead of destructive deletion; drafts/archive remain editable in CMS. Per-product revision transactions reject stale overwrites; failed saves retain the draft, and Discard restores the editor baseline. Load/select another product to retrieve the latest saved version after a conflict. Unsaved-product navigation/closing/browser-leave guards apply. Cancellation cannot undo a save already acknowledged/in flight; inspect shared state before repeating an uncertain save.

## What is NOT included

This is a product catalog/CMS with **external checkout**, not a complete order-processing engine:
- No cart, on-site card form, payment-provider product creation, paid-order verification, checkout-return entitlement grant or payment capture.
- No automated stock decrement/reservation, cross-provider stock sync, oversell prevention, order/customer-address database, transactional emails, shipping labels, returns processing or tax calculation.
- No automated POD supplier API calls, supplier account setup, manufacturing/fulfillment requests or mock order success. POD is a fulfillment classification and disclosed lead time.
- No size/color variant inventory. Configure variants in a compatible external product checkout. Price/stock here are owner-maintained; final totals, shipping, tax, choices and availability must be confirmed with that provider.

Choose a payment/commerce provider that supports the actual physical/POD goods and your seller obligations, then configure a **separate product checkout URL for each item**. Do not reuse a membership subscription link for physical goods. A future integration requires the chosen payment and POD suppliers, server-side order/webhook verification, idempotent fulfillment and atomic inventory management. No provider integration is claimed enabled here. SEO is browser/client-rendered, not guaranteed social crawler/search indexing. Product text is one owner-authored language; UI is Swedish/English fallback.

## Firebase activation

This release adds `shopProducts/{id}` Firestore rules. Review them alongside all current live rules and publish the complete reviewed `firestore.rules` to **project calathltx, database (default)**. They enforce owner-only validated/revisioned creates/updates, published-only public reads, and deny deletion. No other user's administrative access is enabled. A Vercel build alone does not deploy Firebase.

From an authenticated Firebase owner workstation, after review:

```sh
firebase deploy --project calathltx --only firestore:rules
```

This replaces the targeted live Firestore rules; preserve legitimate changes first. Existing owner-only Storage and gallery `cmsImages` rules still handle public product images. No new Cloud Function, API key, Vercel environment variable or database is required for the catalog. There is no automatic collection seeding: first successful owner save creates the product record. No live rules/data/products/uploads are deployed by the coding session.

## Acceptance checks

1. Owner Google sign-in → CMS → Shop. Save a draft; confirm no public listing. Upload/select images, set price, terms and lead time; publish and refresh public shop from a signed-out browser.
2. Confirm non-owner/anonymous cannot read drafts or edit stock, even using direct client calls. Owner can still read/edit drafts and published products. Archive a product and confirm it disappears publicly.
3. Stock 0 hides buy; positive stock plus checkout URL enables external link. POD 0 displays made-to-order and can link out. No stock is reserved/decremented by viewing/clicking. Verify the real payment flow separately with the chosen commerce provider before launch.
4. Test failed save retention, concurrent revision rejection, image rejection, gallery reuse, terms, search/filter, mobile, and deep-link metadata. Existing signed-in account tools must still work.

Unit/DOM tests cover validation, stock/POD/public gates, safe links/images, draft save rejection/restoration, upload controls and filtering. Firestore emulator authorization tests were added but require Java/emulator and are not implied by a passing unit suite. Authenticated owner CMS, live product writes/images and payment/POD fulfillment remain unverified until owner acceptance. No admin preview bypass is reintroduced for testing.

## Owner password

The owner signs in with Google; there is no separate local password that grants CMS access. Change/reset the password through the Google account, not through a local preview account. Email/password sign-in alone deliberately does not grant CMS authority. Never send passwords or keys to this assistant.

## Import the nine owner-supplied CALATHLTX merchandise drafts

In **Admin CMS → Shop / Webbshop**, choose **Create 9 product drafts (missing records)** / **Skapa 9 produktutkast (saknade poster)** and confirm while signed in as the verified Google owner. This is the only write trigger: merging/building does not seed Firebase automatically. The coding session cannot perform the authenticated Firebase import. Existing `shopProducts` rules from the webshop release are required; there is no new schema or additional rule deployment for this importer.

Includes the owner's supplied English listing copy, descriptions, SKUs, proposed EUR prices and SEO fields for:
- Performance T-Shirt (`CAL-TS-001`, €29.90)
- Insulated Water Bottle (`CAL-WB-001`, €24.90)
- Premium Exercise Mat (`CAL-MT-001`, €39.90)
- Training Towel (`CAL-TW-001`, €14.90)
- Resistance Loop Band (`CAL-RB-001`, €12.90)
- Drawstring Gym Bag (`CAL-GB-001`, €19.90)
- 30-Day Workout Journal (`CAL-JR-001`, €14.90)
- iPhone 17 case (`CAL-PC-IP17`, €24.90)
- Samsung Galaxy S26 case (`CAL-PC-S26`, €24.90)

All imported records are **draft**, inventory **0**, with **empty checkout, delivery time and purchase terms**. Fulfillment defaults to stock as an unconfirmed administrative placeholder, not a claim that a supplier or POD setup is active. Select the actual stock/POD model when confirmed. Proposed variants/dimensions/materials/capacity, protective/compatibility claims, planned URLs and CTA copy remain text in the draft description with prominent concept/unverified notices, not new executable routes or variant inventory. EUR prices are proposals; tax/VAT, margins and shipping are not confirmed. No ratings or supplier credentials are invented. No bundle offers, carts, merchant feeds, structured offers, homepage merchandising or new payment/POD integration is activated by this import.

Four user-supplied concept images are matched to bottle, mat, towel and gym bag, optimized as local WebP assets in `public/shop-concepts`. Their alt text identifies them as concept illustrations. They are deployment-bundled **public static assets**, not new Firebase Storage uploads/gallery records; draft database permissions do not make these static files secret. Other five products have no placeholder/mismatched image: upload the remaining images later using the product CMS. Originals are not overwritten.

Stable IDs derive from the proposed slugs. Before import, the owner-only service reads current products and skips known IDs or case-insensitive SKUs, including edited/published/archived products. Each missing stable ID is created in a revision-1 transaction that never overwrites an existing document. Repeated/partial imports are safe for those IDs; existing SKUs are checked from the initial snapshot (not a global cross-ID uniqueness constraint against concurrent arbitrary product creation). Failures explicitly say some records may have been created; refresh and retry rather than assuming all-or-nothing. There is no automatic backfill of edited records or duplicate-SKU replacement. Import is disabled while a product draft/upload/save is pending; product switching is blocked while importing.

After import, open each draft, review all supplier/specification/fit/tax claims, add confirmed images, lead time, seller/return/shipping terms and checkout URL, then publish deliberately. The public storefront never lists these unreviewed drafts. There is no checkout or paid order to test until the external provider is configured. Tests cover all nine SKUs/prices, exact four image assignments, WebP availability, draft/stock/checkout gates, idempotence, edited-SKU preservation, partial failure recovery and UI confirmation/error feedback. Live Firebase import and real owner editing remain unverified until owner acceptance.

## Shared website menu and shop access diagnostics

The shop now renders inside the same App shell as the main website, reusing **Header**, footer, locale/theme controls, real account dialog and existing owner-only CMS gate. No separate shop login, duplicated stored roles or admin bypass. On shop pages, Schedule/Timer/Exercises/Blog/Membership and wordmark anchors point back to `/#…` rather than nonexistent sections in the shop; Open App goes to `/?mode=app`. Shop links keep the existing `/?page=shop` route. Product deep links remain intact. Main-page behavior/anchors remain unchanged. Opening the CMS while on the shop uses the same authenticated owner state and editor panels as the homepage.

Public catalog has Retry loading shop and safe known error-code messages without exposing raw auth/object data. CMS product list and draft import classify permission-denied/unauthenticated/connectivity failures and retain partial-import/retry/no-overwrite warnings. Refresh product list is explicit. These diagnostics **do not inspect or deploy live Firebase rules** and do not assert that every failure is an undeployed ruleset.

If public shop reads and owner import both fail, check the actual error code. For **permission-denied**, review/publish the latest complete repository `firestore.rules` in Firebase **project calathltx → Firestore (default) → Rules**. It must include `match /shopProducts/{productId}` and the existing product validators, with published-only public reads and verified Google owner-only writes. Back up live rules first and preserve legitimate unrelated edits. Use Publish in Firebase or the existing owner command `firebase deploy --project calathltx --only firestore:rules`. Vercel deployment does not publish these rules, and Storage rules do not authorize catalog metadata. There is no new rules change in this menu/diagnostics update; the webshop rules from PR #22 must be activated. Retrying cannot grant permission.

After rules activation: refresh CMS products, import missing drafts as the verified owner, then verify the list. **Imported drafts deliberately remain absent from the public store**; the public shop should show its empty state until reviewed products are explicitly published. No need to publish unverified concepts merely to remove an error. A read denied error is not the same as an empty published collection.

Tests compare shared navigation and cross-page anchors, exercise mobile-menu close/account/theme/app actions, render the actual shop route inside App with the real header/footer, and check safe permission diagnostics. Real owner product writes/import remain unverified without Firebase owner access; no backend policy is weakened.

## Save and publish products

The primary editor action is now **Save & publish / Spara och publicera**. Clicking it (or default form submit) explicitly saves status `published`, regardless of the selected previous draft status. Required publishing fields (title, description, image, positive price, delivery/production time and terms) are still validated; incomplete owner merchandise drafts are not silently sold. Success is reported only after the revision-checked Firestore transaction acknowledges the published product. **Save draft / Spara utkast** remains a separate secondary action; if Archive is selected, **Save archived** persists archival without publication. No mass publishing of existing draft records occurs on deployment. A zero-stock or checkout-disabled published product is visible but still cannot be purchased. Manual stock, supplier verification and external payment/POD limitations remain unchanged.
