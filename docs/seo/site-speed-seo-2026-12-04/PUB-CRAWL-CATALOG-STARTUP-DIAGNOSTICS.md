# Pub Crawl catalog startup and navigation studies

8 December 2026. Neither private candidate is installed or accepted as a delivery. Both preserve the original Catalog/Card function bodies with a complete original optional-main inverse. Classic bundle, CSS/fonts/public body, all other booking/pricing callbacks, consent, attribution and protected native/account boundaries remain. The source branch stays local for a consolidated future batch.

## Candidate and trade-off

The deployed optional entry is 140,109 decoded / 46,236 local Gzip bytes. V1 demand-loads catalog-only presentation and image metadata, reducing its entry to 113,676 / 37,383 bytes. It passes the preset initial-load gate but adds a serial module-then-data request when first opening the catalog. Eight actual-throttle click visits (two alternating pairs per device) independently establish median mobile readiness 1,402.5 to 2,026.25 ms: +623.75 ms, above the preset 250 ms allowance. Desktop adds 53.7 ms, within its 100 ms allowance. V1 remains unshipped despite initial-load gains.

V2 starts the original catalog data read concurrently with its module after route mount. It consumes that response once, links the original AbortSignal, handles early rejection, preserves fresh retry/later-mount reads and cancels on unmount. It keeps both original function bodies unchanged. Entry `storefront-product-3177fd87c2088e0c.js` is 113,969 decoded / 37,484 local Gzip bytes: 18.6569% / 18.9290% less initial JavaScript. First mobile catalog readiness is 1,221.45 to 1,438.75 ms (+217.3 ms); desktop is 111.45 to 142.05 ms (+30.6 ms). Both pass the unchanged navigation allowances. Actual H2 ResourceTiming proves overlapping module/data intervals in all four candidate visits. These are separate matched cohorts, not a universal cross-cohort timing gain. A first catalog click still adds a file request, and the total download after visiting both routes is slightly larger.

## Complete initial-load medians

| Variant | Device / mode | Score | LCP ms | FCP ms | TBT ms | CLS | Page bytes | Machine index |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| V1 route split | mobile-baseline | 75 | 2563.198 | 1814.158 | 933.350 | 0 | 536546 | 1840 |
| V1 route split | mobile-catalog-split | 77 | 2457.952 | 1849.729 | 872.537 | 0 | 527671 | 1777 |
| V1 route split | desktop-baseline | 99 | 819.712 | 736.454 | 66.005 | 0 | 644230 | 1657.5 |
| V1 route split | desktop-catalog-split | 100 | 611.305 | 611.305 | 12.699 | 0 | 635353 | 1663.5 |
| V2 parallel data | mobile-baseline | 69 | 2755.634 | 1856.104 | 1389.866 | 0 | 536546 | 1604 |
| V2 parallel data | mobile-catalog-split | 71 | 2541.318 | 1939.598 | 1415.806 | 0 | 527816 | 1657.5 |
| V2 parallel data | desktop-baseline | 100 | 568.928 | 568.928 | 20.113 | 0 | 644209 | 1635.5 |
| V2 parallel data | desktop-catalog-split | 100 | 609.500 | 609.500 | 24.570 | 0 | 635454 | 1838 |

Each version retains all twelve alternating visits and 112 independently recomputed metric/median values. V1 mobile LCP improves 105.246 ms and blocking 60.813 ms; its initial gate passes, but the navigation gate above fails. V2 mobile LCP improves 214.316 ms and score 69 to 71, while blocking rises 25.940 ms and first paint worsens 83.494 ms. Its preset no-blocking-regression condition fails, so it remains unshipped. Desktop V2 score stays 100 while LCP rises 40.572 ms and blocking 4.457 ms. Every slower pair and benchmark index remains. Private actual-throttling scores are not comparable with the earlier native simulated lab scores; no field/ranking/conversion or route acceptance is claimed.

## Functional and network proofs

V1 passes four default product, eighteen navigation/recovery, twenty wholly fake business and sixteen frozen-provider views (58). V2 passes four default, twenty-two navigation, twenty fake business and sixteen provider views (62), each with an independent audit. All 24 offers, original catalog links/images/headings and styles match. V2 navigation recomputes 15,220 geometry and 30,440 style/membership values. Four held-data back/forward cases capture actual browser net::ERR_ABORTED, verify no unhandled runtime error, and render all 24 offers after a fresh read on return. Failed module loading falls back through the existing full-page retry path.

The fake business comparisons check totals/add-ons, quote/checkout/confirmation failures, private mismatch/expiry safeguards, all ten tracking values and string ad_id. Their 36 simulated POSTs per comparison use owned responses; actual backend/order/payment/message/receipt writes remain zero. These forced private confirmation fixtures do not authorize any native private-route change. Provider comparisons keep eight original privacy/race/saved states and exact local PageView payloads; every real collection/receipt/write stays blocked through owned browser shutdown. They retain the fresh complete 628,728-byte Google SDK `1bddbc26...` consistently in both modes and the earlier frozen Meta snapshot, without claiming latest-provider/native acceptance.

The initial navigation observer's case-sensitive check refused uppercase displayed loading text before completing its suite. The corrected observer keeps the same runtime and completes all cases. Preparer/inverse/metadata refusals occurred before browser launch and remain retained. The older raw business scope and an inherited V2 audit note contain stale classic/client labels. Exact runtime script URLs and observer recipes prove current optional module `297b0c44...` versus V1 `21dcc3d9...` / V2 `3597c320...`; raw V2 scope is already corrected. The private metadata supplement identifies the stale inherited note without changing rows or repeating a browser measurement. No business failure or guard is waived.

Ten additional opt-in H2 protocol cases pin the complete 36,971-byte public catalog response (7,380 Gzip bytes), default-disable it, and reject method/cookie/auth/query/production/authority violations. The original source-invertible worker/SDK/closure proofs remain required. Navigation-only artifacts retain the tested worker guard but do not independently include a complete worker trace; provider and timing proofs retain theirs.

## Trace diagnosis and next prepared hypothesis

Read-only analysis of the retained twelve V2 reports and two third-pair traces shows mobile module discovery a median 1.367 s after the Google SDK in the baseline and 1.895 s later in the candidate. The module already has High request priority; SDK priority is Low. Reported SDK bootup medians are about 951–978 ms versus 67–71 ms for the entry, and style/layout work is substantial. Nested trace events overlap, so these buckets do not establish a causal decomposition of the 26 ms blocking regression.

`catalog-module-preload-inputs-v3/PREPARED.json` prepares a new low-priority modulepreload immediately after the existing high-priority cover hint. Its complete 241-byte head insertion has an exact inverse. V2 module bytes, original script tag/config/nonce/defer, full body/CSS/fonts/media, consent, tracking and fallback remain exact. It is unmeasured. Next prove one actual entry download and unchanged startup/provider states, then run a fresh matched comparison of this genuinely changed head strategy. Do not repeat unchanged V2 to seek a favorable score or weaken its failed gate.

The canonical build/compiler/manifest caller still requires the installed two-module graph. Any successful private three-module strategy needs canonical source integration, a guarded manifest/caller change (without weakening unknown/private/production fallback), full source/function checks, fresh staging/production inspection, bounded native transaction/retention/cleanup, normal-cache tests, repeated native labs and normal PR/main closure before delivery.

## Report and unchanged programme scope

Private `report-pub-crawl-catalog-studies-v10.html` SHA256 `4fef81acf18121d9d5fcb268bba5d2c8c30eaef823afd83088d7704bb643b8c6` preserves every v9 byte and adds all 24 initial-load and 16 click samples, their medians and every qualification. Actual 390/1440 top/raw screenshots have been inspected; all 58 new table rows, horizontal reach to the last column, 42 prior returning rows and two prior returning images verify. No public traffic occurs during report rendering.

Both roadmaps remain revision 237: 156 verified staging deliveries, 12 production releases, 171 records and programme 43. Full-route acceptance remains 0/143, with 115 individually queued and 28 partial. Private studies do not increment delivery or route-completion counts. Pub Crawl remains first, then NYE and all remaining public pages. Original criteria, production/functionality/account boundaries, D08, medical hold, discarded decisions and recovery data remain protected. This work performs no hosting upload, native refresh, edge purge, account or production write.

Private evidence under `ktk-pub-crawl-returning-20261208`: `CATALOG-ROUTE-LABS-INDEPENDENT-v1.json`, `CATALOG-PARALLEL-LABS-INDEPENDENT-v2.json`, `INDEPENDENT-CATALOG-INTERACTION-v1.json`, `INDEPENDENT-CATALOG-PARALLEL-INTERACTION-v2.json`, `INDEPENDENT-CATALOG-PARALLEL-ABORT-v2.json`, `CATALOG-PARALLEL-BOOKING-METADATA-CORRECTION-v2.json`, `CATALOG-PARALLEL-CRITICAL-TASKS-v2.json` and `REPORT-VISUAL-ACCEPTANCE-v10.json`.
