# Automatic product cache refresh — 3 December 2026

The owner requests recommendation #1: automatically refresh public storefront content after OmniLodge product changes. This follows the completed five-photo cache correction; none of those completed purges is replayed.

## Implementation checkpoint

A standalone signed WordPress receiver is paired with an OmniLodge background synchronizer and durable two-target queue. It refreshes public catalogue/product transients, narrowly enumerated WP Rocket catalogue index files and changed product directories, followed by canonical/www Cloudflare product prefixes and exact catalogue/device URL objects. HTML, Product schema and social previews then render from the same current public product source. No frontend JavaScript or page-request background network call is added.

Separate staging/production signing keys, timestamp-bound HMAC, generation replay protection, pending old/new paths, fenced queue leases, durable phase cursors, bounded requests/backoff and admin-only status/retry protect the integration. Inventory counts do not trigger editorial cache changes. The first enabled delivery clears the currently public catalogue/products once; subsequent public revisions clear the changed subset.

Both enable switches default false. New secrets use the existing OmniLodge password-confirmed Control Panel; WordPress seals its environment-specific key with its own authentication salt. The dedicated Cloudflare account token has only Cache Purge permission on the KTK zone; DNS, rules and other account operations are unavailable to it. Its value was encrypted before returning from the API and is DPAPI-sealed locally. No credential appears in source or this document.

Local verification: 41 focused backend tests, five real PostgreSQL scenarios in a fresh disposable loopback database, backend typecheck and 49 Windows PHP checks pass. The final complete backend run passes 392 suites / 4,092 tests with one existing skip. Windows cannot create the real symlink fixture; Linux CI is required to exercise that boundary. The original database binding failure and its correction remain in the private evidence; no live business database was touched.

Both sites now contain the exact `cd370a9` receiver and independently sealed signing keys. Staging preserves the other 2,512 captured files; production preserves the other 2,510. Selected state and prior consent-receipt hashes remain exact. Ten real HTTP checks verify valid/repeated read-only previews for all 24 products and reject unsigned, expired and wrong-environment keys. The native source/filesystem preview passes without a cache purge or generation-state write. Fourteen expiring read-only/setup helpers are removed, and two reopened original-absence/candidate archives remain in private evidence.

Backend [PR289](https://github.com/pablo-dryfield/omni-lodge/pull/289) binds `e2c925c1f4d162595d12150e4d52664fdf7f72d0`; final required checks, immutable release and managed deployment remain in progress at this checkpoint. The two targets remain disabled. The three dedicated runtime secrets must be saved using the existing password-confirmed OmniLodge Control Panel before staging-first activation and normal cache acceptance.

This checkpoint does **not** claim activated synchronization, live cache delivery or a new verified staging/production delivery. Both roadmaps record revision186 / 123 records, with the original 111 staging deliveries / eight production releases unchanged; the new integration record is explicitly in progress. Original ticket criteria, historical batches and closed decisions remain exact.

## Preserved boundaries

Product content/prices/configuration, booking/payment/order behavior, stock writes, forms/email, consent, content pages, D08, retained recovery data and owner-closed photo/account/contract decisions remain protected. The previous five-photo operation remains complete. No new customer message, email, order or advertising event is authorized or sent.

## Operations

OmniLodge documentation: `docs/storefront-cache-refresh.md` on the corresponding backend branch. Disable the relevant target to stop new claims; preserve both sides' delivery state during rollback. The database migration refuses destructive rollback after rows exist. Native WP Rocket upgrades must be source-reviewed before the pinned function can run again. A response lost after a purge can cause that idempotent cache operation to be retried; exactly-once remote execution is not claimed.

Private receipts and DPAPI-protected setup material: `C:/Users/pjcam/.codex/tmp/ktk-automatic-product-cache-20261203/`. They are not repository files and contain no plaintext secret files.

## Validation follow-up

Website PR165 merged before its complete offline job finished. That job subsequently found a historical editorial hash guard incompatible with the independently approved PR164 attribution addition: the expected prefix digest remained `d2472796...`, while the new source produced `00acc56f...`. The dedicated receiver/real Linux symlink step passed; this was a separate pre-existing guard over `runtime.js`. The redundant main run on the known-failing tree was cancelled, and both histories remain retained. No full website source acceptance is claimed for that tree.

The follow-up retains the original expected digest. It inverts only PR164's exact `ad_id` key-list addition and its exact new-landing reset block before checking the historical boundary. New negative cases reject changed/missing/duplicate additions and keep unrelated runtime drift visible. Application code remains byte-exact to merged `a5d4563`; only this test and the present evidence change. The remaining 26 Node contract files pass all 145 checks, and the standalone isolated attribution simulation passes 16 checks with zero real mutations. An earlier invocation incorrectly treated manual browser harnesses as Node unit tests; those configuration/selector failures remain separate and are not represented as application passes. Final corrected PR/main CI is still required. No receiver installation, signing-key setup, cache purge or completed prior operation is replayed.
