# NYE loading performance — in progress, 3 December 2026

The active goal compares the NYE event page with the current homepage in repeated, interleaved mobile and desktop laboratory runs. The approved NYE copy, design, photo framing, event lifecycle, booking/payment/order behavior, forms and functional consent remain protected. The owner additionally requests that the homepage NYE hero link open the product top without `#book`; other booking links retain their destinations.

Fresh production baselines contain three runs per page/device, all samples retained. Mobile median NYE LCP is 5,681 ms versus Home 2,428 ms; desktop NYE 1,364 ms versus Home 811 ms. Mobile transfer is 992,381 versus 518,709 bytes. These are isolated first-visit Lighthouse 13.6.0 / Chrome 158 results with collection and writes blocked, not public PSI scores or field p75 results. Local CPU variability and every slower run remain in the private evidence.

The first candidate removes high priority from two below-fold photos, gives all five photo nodes responsive AVIF/WebP sources with original JPEG fallbacks, and reduces the existing fireworks background at unchanged dimensions/framing. Twenty-two deterministic image derivatives are source-bound. The generated NYE CSS identity and its two font-helper mappings change together; font binaries and shared runtime/consent/commerce code remain exact.

Before staging: the complete 116-page build and 2,320 verification checks, 1,830 PHP renderer checks, focused image/font/event contracts, 22 actual browser image decodes, a complete body inverse, and 2,828 layout checks across 28 before/candidate JavaScript/no-JavaScript views pass. The layout views cover 320–1440 px, 17 headings, nine sections and all five photo nodes. Initial fixture favicon/origin observers and rejected encoding/performance trials remain recorded; they are not accepted speed gains.

Acceptance was frozen before implementation: median NYE LCP within the larger of 200 ms or 10% of Home, TBT within 50 ms, CLS at most 0.1 without regression, and performance score no more than three points below Home. Raw metrics take priority. No universal Lighthouse score, field INP, ranking, conversion or whole-plan completion is promised.

Staging installation, real cached-page verification, fresh paired performance acceptance and normal source release are pending. Both roadmaps remain revision188 with 112 verified staging deliveries, nine production releases and 124 records until a verified delivery. Production/D08, original ticket/batch criteria, retained recovery data, consumed sends and closed decisions remain protected.

Private evidence: `C:/Users/pjcam/.codex/tmp/ktk-nye-performance-20261203/`, including frozen acceptance, native baseline samples/traces, encoding trials, exact source manifests and local checks. The finalized combined before/after report will receive the accepted NYE chapter without altering earlier evidence.
