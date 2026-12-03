# Automatic product cache refresh — 3 December 2026

The owner requests recommendation #1: automatically refresh public storefront content after OmniLodge product changes. This follows the completed five-photo cache correction; none of those completed purges is replayed.

## Implementation checkpoint

A standalone signed WordPress receiver is paired with an OmniLodge background synchronizer and durable two-target queue. It refreshes public catalogue/product transients, narrowly enumerated WP Rocket catalogue index files and changed product directories, followed by canonical/www Cloudflare product prefixes and exact catalogue/device URL objects. HTML, Product schema and social previews then render from the same current public product source. No frontend JavaScript or page-request background network call is added.

Separate staging/production signing keys, timestamp-bound HMAC, generation replay protection, pending old/new paths, fenced queue leases, durable phase cursors, bounded requests/backoff and admin-only status/retry protect the integration. Inventory counts do not trigger editorial cache changes. The first enabled delivery clears the currently public catalogue/products once; subsequent public revisions clear the changed subset.

Both enable switches default false. New secrets use the existing OmniLodge password-confirmed Control Panel; WordPress seals its environment-specific key with its own authentication salt. The dedicated Cloudflare account token has only Cache Purge permission on the KTK zone; DNS, rules and other account operations are unavailable to it. Its value was encrypted before returning from the API and is DPAPI-sealed locally. No credential appears in source or this document.

Local verification: 41 focused backend tests, five real PostgreSQL scenarios in a fresh disposable loopback database, backend typecheck and 49 Windows PHP checks pass. The full backend run preceding the final fencing/rollback additions passed 392 suites / 4,091 tests with one existing skip. Final source CI must cover the final tree. Windows cannot create the real symlink fixture; Linux CI is required to exercise that boundary. The original database binding failure and its correction remain in the private evidence; no live business database was touched.

This checkpoint does **not** claim activated synchronization, live cache delivery or a new staging/production website delivery. Hosted file/key installation, signed preview, normal cached acceptance, password-confirmed runtime secrets, activation and source/release closure remain to be verified. Both roadmaps keep their current verified totals until those deliveries pass.

## Preserved boundaries

Product content/prices/configuration, booking/payment/order behavior, stock writes, forms/email, consent, content pages, D08, retained recovery data and owner-closed photo/account/contract decisions remain protected. The previous five-photo operation remains complete. No new customer message, email, order or advertising event is authorized or sent.

## Operations

OmniLodge documentation: `docs/storefront-cache-refresh.md` on the corresponding backend branch. Disable the relevant target to stop new claims; preserve both sides' delivery state during rollback. The database migration refuses destructive rollback after rows exist. Native WP Rocket upgrades must be source-reviewed before the pinned function can run again. A response lost after a purge can cause that idempotent cache operation to be retried; exactly-once remote execution is not claimed.

Private receipts and DPAPI-protected setup material: `C:/Users/pjcam/.codex/tmp/ktk-automatic-product-cache-20261203/`. They are not repository files and contain no plaintext secret files.
