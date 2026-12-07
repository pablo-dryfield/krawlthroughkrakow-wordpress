# Local Pub Crawl initial view candidate — 7 December 2026

This is source work on `codex/product-startup-performance-20261207`, based on `5bb3b2fde800cccf5984ce4c8d8e7b8040e9c225`. It is not a staging delivery, production release or route acceptance. Both roadmaps remain revision 228 / 148 verified staging deliveries / 11 production releases / 162 records / programme 35 / fully accepted 0 of 143.

PR192 source closure is complete: merge `5bb3b2fde800cccf5984ce4c8d8e7b8040e9c225`, tree `7a5a9985382882e53fd76398b326b45ed31e864a`, with all four PR47730758990/main47733009286 checks and both independent 1,415-case / 137-source audits passing. This source checkpoint requires no replay of delivery148's upload, refresh or purge.

## Resulting design

The shared `ProductView.jsx` retains the existing product presentation. Its server fragments are generated from the same React tree as data-only PHP, including dynamic text, price display, galleries, meeting information and cancellation-policy presentation. Fixtures prove that changed public data is rendered dynamically; this is not a frozen product snapshot.

The first eligible anonymous staging Pub Crawl view can hydrate those existing nodes. It retains the current public **Bookings / Contact us** option until a fresh metadata response enables the original configurator. Product-view and booking-builder journey effects also wait for that response. Existing request, replay, success/failure, configurator and business-callback source remains exact under the complete inverse to original frontend hash `8389503c95c5ab831d27868e367ecb6c8dd6b2e729cf56951293cdec7cfe0b36`. The normal source inverse still reconstructs every earlier protected PHP hash.

Initial headings match the current native public H2 structure. The normal confirmed client structure remains. A single existing garbled, aria-hidden map-arrow character is corrected to U+2197, matching native public HTML; destinations and descriptive wording remain.

Eligibility is confined to the exact staging environment, Pub Crawl path and anonymous GET/HEAD requests. Production, other routes, queries, cookies, authentication, nonce, Origin, logged-in/admin and unrecognised data retain the original renderer. Unknown/storage-denied client states retain usable public contact content. The helper, generated data, manifests, compiled assets, resolver and media dependencies are bound by hashes. Missing or altered optional PHP is rejected before execution. Private header value `"0"` is also rejected.

The three existing client-bound native-loading/theme/NYE-head guards are rebound to the new reviewed client; their exact original source is recovered by the inverse. No old guard is removed or made permissive.

## Verified locally

- Canonical frontend/catalogue/product generation and both generator `--check` operations pass. CSS and all font/image binaries remain exact.
- The frontend suite passes 238 tests. The new cross-language/source/dependency suite passes 25 cases, with additional request/data-boundary assertions. Six dynamic data shapes produce exact PHP/shared-React HTML, including changed price, Unicode/escaped text, a new/reordered photo, absent optional sections and empty config.
- Twelve owned-browser views at 390/1440px cover normal JS, no-JS, held metadata and API outage. Successful hydration preserves original main/image node identities. Existing copy/metadata/schema and the no-JS contact layout pass the original one-CSS-pixel tolerance, with only the exact confirmed glyph correction projected in JS copy comparison. All collection/message/order writes remain blocked; the real Google static SDK and worker HTTP are filtered.
- Existing catalogue dependency/font/native-media contracts pass. The initially stale client-version assertion and source inverse are updated with exact new bindings while every historical full-source hash remains.
- Sixteen additional browser boundary views pass: storage denial, existing cookies, invalid bootstrap, direct book hash, stale-to-fresh price, retry, Store/product SPA navigation, gallery selection and native keyboard date opening/Escape. Fresh metadata remains the gate for booking fields. The original storage-denied application exception remains in both versions, with the public contact fallback usable.
- The actual PHP template is executed with its cached public snapshot. It emits one hydrated root/bootstrap and a no-JavaScript contact path. Cookie/Origin/nonce contexts retain the original renderer with no metadata request or cache mutation. The complete production compiler runs the actual outer caller/template and confirms that this staging pilot remains disabled after environment and hash specialization.
- Five changed/new PHP runtime files pass syntax checks. No hosting or provider/account action occurs.

Native Windows cannot create the exact-content symlink fixture. That boundary remains required on supported Linux CI; it is not claimed as exercised locally.

## Evidence and retained observations

Private evidence is under `C:/Users/pjcam/.codex/tmp/ktk-site-speed-seo-20261204/resume-20261205/product-initial-data-study-20261207`.

The earlier predictive experiment retains 224 independently audited uncompressed values and 224 independently audited compressed two-phase values. Its fast-response mobile medians were LCP4.650252→2.753215s and blocking477→410.5ms; delayed mobile LCP worsened38.060ms and blocking52ms. Desktop medians improved. These are an earlier private hypothesis, not native results for this source candidate. No single compressed24-visit execution completed: all18 visits from three complete strata and all6 visits from the repeated desktop-held stratum are identified separately. Failed/partial transport observations remain.

The first deeper browser pass retained failures from a blocked document fragment, exact normal-space versus NBSP price formatting, an expected trailing slash that the existing SPA does not add, and sending Escape before the actual date-picker effect attached its handler. Diagnostics identified each in the unchanged control as well. The final observer waits for actual handler registration before native keyboard input, normalizes only the documented slash/space representations, and retains all sixteen cases. No application or protected booking change was required. An earlier commentary incorrectly described Escape as unsupported; source and actual browser checks confirm its existing support.

The first source browser pass retained a native/React map-arrow encoding mismatch and a premature outage readback. The corrected pass fixes the one glyph and waits for the committed visible handoff; no geometry tolerance, native font, motion, clock or protected behavior is relaxed. The first dependency-copy fixture omitted AVIF paths stored relative to `assets/`; the copy inventory is corrected and its positive control now passes before every negative case.

Read-only current URL witnesses retain accepted staging client `e6db36e1570e`, production product client `e06f5609470c`, consent bootstrap and warmed public HTML. This new local client is `d91dfcc288598b6d9bef80600a7ea472d385f3cd4524b9ccc292b3910e8eb0e2` / 280106 decoded bytes; the stylesheet stays `8ba96a4e70fe4d62b73cc40cb48144bf7a611c4bc47f3f7c576cae3105859eef` / 87008 bytes.

## Source-candidate timing decision: not ready to ship

The complete source-candidate diagnostic finishes all 24 balanced, fresh-browser visits in one execution. It uses the actual PHP template subtree, the compiled d91dfcc28859 client, exact original styles/media, real compressed HTTPS/HTTP2 and actual Google static SDK. Only the owned browser maps the hostname to its loopback fixture; OS trust, DNS and hosting remain unchanged. Public metadata is pinned locally with fast and one-second-held responses. An independent audit recomputes all 224 raw metric/median values and verifies worker filtering and complete transport closure.

| Device / metadata | Control LCP | Candidate LCP | Control TBT | Candidate TBT | Score |
| --- | ---: | ---: | ---: | ---: | --- |
| Mobile / fast | 3.678946 s | 2.813293 s | 370 ms | 397 ms | 79 to 85 |
| Mobile / delayed | 2.770169 s | 3.678128 s | 402 ms | 350 ms | 88 to 81 |
| Desktop / fast | 1.123711 s | 0.834910 s | 4 ms | 4 ms | 98 to 99 |
| Desktop / delayed | 0.832810 s | 0.717824 s | 1 ms | 1.5 ms | 99 to 100 |

Every visit retains CLS zero. These are private diagnostic timings, not native hosting or field results. Mobile LCP and blocking improve in different strata, while slower/worse samples remain. The candidate is **not ready for staging publication** on this evidence. The branch and all source/evidence remain for further improvement; passing functional contracts does not override the timing gaps. The next performance step must address the remaining main-thread/download cost or rendering schedule, rather than call these mixed medians a completed route.

Nineteen parser/template cases execute the captured native WordPress tag processor and named-entity/token sources with exact hashes. Actual template/head and outer-consent paths preserve the dynamic product subtree, bootstrap, one main/H1 and original private fallback. WordPress hooks/cache are isolated stubs; full native WordPress/cache delivery is still separate. The first parser observer assumed DIV attribute order and stopped locally; its exact-ID lookahead fixes only that observer.

All sixteen complete-provider states now pass, including grant, delayed-SDK withdrawal, analytics-only, GPC, US opt-out and saved choices. Effective preferences, cookie names, exact local Meta PageView payloads and Google consent commands match. Every collection/receipt/message/order/conversion write stays local or blocked, including owned service-worker HTTP. The initial copied provider observer expected the Store's saved-cookie REST behavior. The original Pub Crawl source instead has its already reviewed, explicit known-cookie alias exception with credentials omitted; the corrected product observer preserves that exact exception. No request or cache policy changes.

Fresh read-only public witnesses keep staging Pub Crawl on e6db36e1570e and production on e06f5609470c, without the new hydration marker. Production Home also returns a normal HIT. Those three public witnesses do not claim a fresh full file/database parity audit.

Private current evidence: source-product-boundaries-browser-v4/REPORT.json (16 views), source-template-parser-v2/REPORT.json (19 cases / seven native sources), source-provider-v2/REPORT.json (16 states), source-compressed-labs-v1/CURRENT-LABS.json and INDEPENDENT-AUDIT.json (24 visits / 224 values), local-source-contracts-v2/REPORT.json (25 new source cases, four production-variant cases and both canonical generators), and FRESH-PUBLIC-STATE-POST-SOURCE-CHECKS.json. All earlier partial/failed observers remain.

## Follow-up startup studies: no runtime adoption

The exact profile build reproduces d91dfcc28859 / 280106 bytes and the original stylesheet. The largest unminified module contributions include main 95431 bytes, full phone metadata 84490 bytes and ProductConfigurator 48392 bytes. These rendered module lengths are not compressed transfer sizes.

A native-JSON-parsing representation keeps the complete 245-country metadata exactly equal. Sixteen private browser views preserve all 246 selector choices and the five international-number examples as well as storage/cookie/hash/stale/retry/SPA/gallery/date controls. Its 24-visit comparison and independent224-value audit complete. Both mobile strata retain exactly the same median blocking and scores; LCP slightly worsens, while the compiled client grows to287284 bytes. This representation is not adopted.

A separate vendor-method projection preserves the original constructor/parser/rules and passes11808 adapter comparisons across3936 country/input cases. It saves only5416 decoded bytes (about1.08KB gzip) and introduces vendor coupling. It is not adopted. The full original package and all experiments remain; no country, rule or live API is replaced.

A larger private-commerce prototype moves48409 exact original source bytes into one factory, with40 original closure dependencies supplied explicitly. Its public entry is267405 bytes and the on-demand private chunk24893 bytes. Private CSS pruning removes159 rules that require private classes absent from the185-class public inventory, saving19188 decoded inline CSS bytes. The browser comparison passes12 public JS/no-JS/held/outage views. Six additional cases cover cold/warm empty Cart at390/1440px and bounded chunk/stylesheet failures, with64 original one-pixel geometry checks. Failures recover through a pinned anonymous native Cart document and the original full client, including successful full-stylesheet loading. This is local recovery evidence; a deployed dispatcher does not yet exist. Nonempty pricing/payment/provider acceptance was not completed for this unadopted prototype.

The full repeated private comparison retains these medians:

| Device / metadata | Control LCP | Prototype LCP | Control TBT | Prototype TBT | Score |
| --- | ---: | ---: | ---: | ---: | --- |
| Mobile / fast | 3.642458 s | 3.672265 s | 382 ms | 453 ms | 80 to78 |
| Mobile / delayed | 3.644188 s | 3.682760 s | 326.5 ms | 333 ms | 82 to81 |
| Desktop / fast | 0.848115 s | 0.812726 s | 5.5 ms | 7.5 ms | 99 to100 |
| Desktop / delayed | 1.110662 s | 0.847869 s | 6 ms | 3.5 ms | 98 to99 |

All24 CLS values remain zero. An independent224-value audit confirms the raw reports and medians. The smaller payload does not justify the worse mobile results and added private loading/fallback complexity. The private-commerce-only split is not adopted. Its first partial run stopped on an unknown direct Google diagnostic pixel and remains separate; no samples were cherry-picked into the complete repeated run.

The current static Google SDK read confirms endpoint61 maps to /td, matching the previously known first-party diagnostic. A narrowly denied image classification for the exact HTTPS www.googletagmanager.com/td endpoint now distinguishes it from a missing dependency. It still cannot leave the test browser. Neighboring paths/hosts/ports, scripts/fonts/documents, dynamic requests and every write retain their earlier denial. All22 lab-policy contracts pass. Local commit4a8d5583 contains only those two lab policy/test files; no source push, PR, website upload, purge or production action occurs.

Current Cloudflare documentation still describes Google tag gateway as zone-wide and says Configuration Rules cannot independently disable injection on a subdomain. No new staging-only injection control was established and no zone setting changed. [Cloudflare Google tag gateway documentation](https://developers.cloudflare.com/google-tag-gateway/). This account boundary remains separate from the independent booking-code work.

Current private evidence includes source-bundle-profile-v1/REPORT.json, source-metadata-parse-v2/REPORT.json, metadata-parse-browser-v2/REPORT.json, metadata-parse-labs-v1/INDEPENDENT-AUDIT-AND-DECISION.json, source-phone-projection-v1/DECISION.json, source-private-commerce-split-v4/REPORT.json, private-commerce-css-v1/REPORT.json, private-commerce-public-browser-v1/REPORT.json, private-commerce-cart-browser-v3/REPORT.json, private-commerce-split-labs-v2/INDEPENDENT-AUDIT-AND-DECISION.json and GOOGLE-TD-SDK-READ.json. All failed/partial builders and observers remain. The first Cart reload model retained the product config.path and was corrected using the captured native Cart response; the final failure test also requires its full original stylesheet to load. No website behavior was changed to satisfy those observers.

The next source investigation is a more substantial separation of public presentation/startup from the booking and phone-number code, preserving initial attribution and all original field/pricing callbacks. This is a direction for further implementation, not a delivery or proof of a performance gain. The source hydration candidate remains local and not ready to ship. Both roadmaps and the combined delivered report remain unchanged.

## Native-module booking-engine prototype: still private

The next private build keeps the complete original phone metadata/rules and booking configurator, but moves them behind a native module import. The initial static module graph has neither the phone library nor ProductConfigurator. The public entry falls from280106 to136262 decoded bytes (51.35%); the on-demand booking chunk is147794 bytes, so total JavaScript rises to284056 bytes. This is a startup separation, not a total download reduction. Existing CSS/fonts/photos remain exact. The complete main-source inverse and original field/pricing/cart/checkout/attribution functions remain; only the configurator's formatter import changes to the identical shared locale source.

Twelve public JS/no-JS/fast/held/outage views pass. Sixteen deeper boundary views retain saved-cookie/denied-storage/invalid-bootstrap/hash/stale/retry/SPA/gallery/date behavior, all246 country choices and60 international-number comparisons. Eight further cases at390/1440px cover held/failed module loading, a genuine reload retry and preserved saved contact data. Stored-state startup waits for the full engine before constructing the original App; failed imports do not silently clear the saved contact. These are isolated functional proofs; nonempty cart/pricing/confirmation and complete-provider acceptance remain before any adoption.

The full24-visit compressed/HTTP2 diagnostic and independent224-value recomputation finish:

| Device / metadata | Control LCP | Prototype LCP | Control TBT | Prototype TBT | Score |
| --- | ---: | ---: | ---: | ---: | --- |
| Mobile / fast | 2.929847 s | 3.485975 s | 382 ms | 366 ms | 86 to82 |
| Mobile / delayed | 3.691619 s | 3.637518 s | 394 ms | 292 ms | 79 to83 |
| Desktop / fast | 0.861246 s | 0.722197 s | 4 ms | 5 ms | 99 to100 |
| Desktop / delayed | 0.831787 s | 0.732293 s | 4.5 ms | 6.5 ms | 99 to100 |

All24 CLS values remain zero. Both mobile blocking medians improve, but fast-metadata mobile LCP worsens0.556 seconds and desktop blocking rises slightly. The prototype is not adopted or ready to publish on this evidence. The raw traces retain the same original hero image as final LCP element; the separate direct-browser CPU/network-throttling comparison also finishes all12 visits and112 independently audited values, with the negative result below. No partial samples are promoted into acceptance.

The first private build inverses used a repeated import suffix and lacked the bridge's default export; those failed builders remain. The first browser model combined a query-versioned entry with its unversioned self-import from the chunk, creating two module identities and a Preact hook error. The corrected private model uses one entry URL; a deployable content-addressed module/guard/fallback pipeline is still required. No runtime source adopts that URL or build strategy. The first pointer recovery observer was obstructed by the existing consent banner in three views; native keyboard activation proves actual reload recovery in all eight final cases, while the obstruction remains recorded. Pointer recovery after a real isolated consent choice is still separate.

Evidence: source-booking-engine-split-v4/REPORT.json, booking-engine-public-browser-v2/REPORT.json, booking-engine-boundaries-browser-v2/REPORT.json, booking-engine-lifecycle-browser-v2/REPORT.json and booking-engine-split-labs-v1/INDEPENDENT-AUDIT.json. All earlier partial/failed observers remain. Source client d91dfcc28859, roadmaps228/148staging/11production/162records/full0of143 and the delivered HTML report remain unchanged. No hosting, purge, account, push, PR or production action occurs.

## Direct throttling rejects the eager engine split; proximity prototype remains private

The direct browser CPU/network-throttled mobile comparison retains the same original default mobile profile, actual Google SDK and read-only filtered transport. It is separate from simulated Lighthouse timings:

| Metadata | Control LCP | Eager split LCP | Control TBT | Eager split TBT | Score |
| --- | ---: | ---: | ---: | ---: | --- |
| Fast | 2.613198 s | 3.072338 s | 773.897 ms | 771.014 ms | 76 to74 |
| One-second delay | 2.786105 s | 2.841020 s | 905.444 ms | 766.034 ms | 75 to76 |

All12 CLS values remain zero. Independent recomputation verifies112 raw/median values and all exact module response hashes. Mobile paint worsens in both strata, with almost no fast-metadata blocking gain. The eager split is rejected for delivery; its complete evidence stays in booking-engine-actual-throttle-labs-v1/INDEPENDENT-AUDIT.json. No current source or deployed website adopts it.

A further private proximity prototype keeps the booking chunk unloaded until its actual booking section approaches the viewport, with focus/pointer intent for existing direct booking anchors. Saved-cookie/query/hash/private/stored-contact/cart paths still await the original full engine before App construction. The original full metadata, callbacks, country choices and form definitions remain. The entry is137013 bytes, the unchanged engine147794 and total284807; CSS/fonts/photos remain exact.

Its first fallback-negative test exposed a real private prototype bug: an unscoped document lookup could observe the temporary public section, which was then removed during the original fallback handoff. The corrected bridge observes only #ktk-storefront-root #build-your-booking. The failed15-view report remains; the corrected complete16-view boundary report passes, including invalid bootstrap, all246 country choices and60 phone examples. Twelve public views and eight module/stored-contact/reload cases also pass. Source evidence: source-booking-intent-split-v2/REPORT.json and booking-intent-{public,boundaries,lifecycle}-browser-v2/REPORT.json. These are private builds, not runtime adoption.

The repeated12-visit direct-throttled mobile comparison now completes, with all112 raw/median values independently recomputed:

| Metadata | Control LCP | Proximity LCP | Control TBT | Proximity TBT | Score | Median transfer |
| --- | ---: | ---: | ---: | ---: | --- | --- |
| Fast | 3.193315 s | 3.053484 s | 765.793 ms | 552.433 ms | 74 to79 | 597266 to560453 B |
| One-second delay | 2.904041 s | 3.035583 s | 762.019 ms | 519.113 ms | 75 to81 | 597247 to560453 B |

All12 CLS values remain zero. Mobile blocking falls27.86% and31.88%, with about6.16% less median initial transfer in both strata. Fast LCP improves0.140s; delayed LCP worsens0.132s. Machine benchmarks and individual slower samples remain. This is a promising private candidate for guarded source integration, not universal timing or native/field acceptance; the original mobile LCP/blocking aims still fail.

Two additional actual IntersectionObserver cases prove mobile starts with no engine request or booking fields, then finishes loading the original form while its section remains below the viewport. Desktop's initially visible section loads normally. Four early-Cart source/prototype views pass at390/1440px: the mobile candidate enters the unchanged empty Cart before loading the booking engine, preserves empty cart/contact storage and makes no quote/checkout attempt. Combined with the preceding suites,42 isolated browser views pass. The inherited lifecycle scope prose is broader than that suite's actual plans: those eight cases are prototype-only delay/failure/reload/storage checks, not independent control or provider equivalence. The paired public/boundary/early-Cart suites provide their separately stated comparisons.

Evidence: booking-intent-actual-throttle-labs-v1/INDEPENDENT-AUDIT.json, booking-intent-proximity-browser-v1/REPORT.json and booking-intent-early-cart-browser-v1/REPORT.json. All raw traces/transports and earlier failures remain. Further new-variant desktop/timed user-intent/nonempty-private/provider, pointer recovery after an isolated consent choice, content-addressed module/guard/fallback and native acceptance remain before any deployment decision. A separate public double-animation-frame builder is prepared but not executed or adopted; no timing claim is made for it. Both roadmaps and delivered HTML remain unchanged.

## Guarded source module integration: local, not a delivery

The proximity design is now a reproducible optional source build. The classic main stays byte-exact to the preceding source candidate and the default classic client remains d91dfcc28859/280106 bytes. Four separate booking bridge/engine/locale/choice modules support only the alternative build. A pinned whole-main transformation has a complete byte inverse; the earlier full original-business-source proof still passes. The generated locale/date/country bodies are the original source. Both compiled programs match the measured proximity prototype byte-for-byte after reversing only their two module filenames.

The versioned entry is storefront-product-17d5be7f457f09ad.js,137029 bytes/SHA2566c730038bcebd5b7bd13528968e657b214dc9f527a6c75365e5075e9ddbb5b95. Its engine is storefront-booking-32d076d9ae07eff8.js,147819 bytes/SHA256448434a2afa0a4fdd6be7f79d5fde1533c6600fc8c98c3eb170e2b58f3afcd17. The complete Preact notice remains at the entry start and contributes to the graph hash. The initial renderChunk notice experiment failed its complete-notice assertion before writing application assets; the final build retains the original complete post-minification notice and binds it into the hash.

The manifest and optional helper bind both modules, the original classic client/CSS and all original renderer/media inputs. Anonymous exact staging Pub Crawl GET/HEAD is the only server opt-in; cookies/private headers/query/admin/foreign/production/other products and unsupported core keep the classic script. Missing, changed or linked dependencies fail closed. Native WordPress tagging preserves nonce/other attributes and one query-free entry/self-import identity. Existing inline configuration, CSS/fonts/photos, forms, prices, backend APIs, consent and original business callbacks remain. Source build/check integration is registered in the existing normal workflow; no hosting switch, option or account write is introduced.

Current local verification passes238 frontend tests, all28 workflow PHP/paired-Node integration commands, four compiled production-variant tests and both canonical/check generators, including the new optional-module build. The fully transformed production caller retains the classic script even with a capable parser. The new source/module contracts cover13 cases; the Windows symlink creation limitation remains explicit for Linux CI. Exact whole-class/source inverses retain the preceding and original renderers.

Sixteen further real parser/caller cases load ten hash-verified native WordPress tag/entity/Unicode/KSES sources. Three additional core files were captured through the existing bounded read-only FTPS connection; no hosting upload, remote PHP execution or cache operation occurs. The first two partial parser harnesses exposed missing Unicode/KSES fixture dependencies; both remain and the final pass executes the actual captured functions rather than a permissive substitute. Hooks/cache/URL helpers remain local stubs, so full native WordPress/cache acceptance is separate.

The compiled source/browser cohort passes66 views:12 public JS/no-JS/fast/held/outage,16 boundary/country/phone, eight engine/stored-contact lifecycle, two actual proximity, four early empty-Cart,16 full provider/consent, four pointer retry after a genuine isolated Reject choice and four stored nonempty-cart initialization views. Effective purposes/cookies/Google commands and exact local Meta PageView payloads match the accepted control, including withdrawal during pending SDK load. Every collection/receipt/message/order/conversion write remains local or blocked. Pointer retry no longer relies solely on keyboard activation. Stored cart identity/date/participants and the original add-on limit remain, with contact incomplete and Stripe prefetch locally stubbed; this is not server quote/payment/confirmation acceptance.

The first stored-cart fixtures seeded localStorage on every frame, allowing the Google helper iframes to reseed the intentionally over-limit test cart. A later source-only wait did not resolve that fixture error. The final fixture seeds only the top document and records both child frames as unseeded; the original and new clients then preserve the same cart and apply the existing999-to2 add-on clamp. All failed observations remain; no application change was made for this correction.

Fresh origin/main remains5bb3b2fd. Normal public HTTP witnesses retain staging e6db36e1570e and production e06f5609470c, without the new product hydration marker; Home/consent return normal HITs. These are three public witnesses, not a fresh full installed-state parity audit. All prior accepted source/worktrees/recovery archives stay retained. The source branch remains local, with no push/PR/hosting upload/refresh/purge. Both roadmaps remain228/148staging/11production/162records/full0of143 and the delivered combined HTML stays exact.

Current evidence: source-module-native-parser-v3/REPORT.json, source-module-offline-v1/REPORT.json, source-module-{public,boundaries,lifecycle,proximity,early-cart}-browser-v1/REPORT.json, source-module-provider-v1/REPORT.json, source-module-pointer-recovery-v1/REPORT.json, source-module-stored-cart-v3/REPORT.json, SOURCE-MODULE-PROGRAM-COMPARISON-v1.json and source-module-public-read-v1/REPORT.json. Private mobile timings remain predictive, with the worse delayed LCP retained; they are not reused as hosted/field acceptance. Further desktop/timed intent and remaining private protocol gates, bounded native preparation/transaction, hosted reads/provider/layout comparisons and matched native timings still precede any delivery claim or roadmap/report update.

## Still required before delivery

1. The source-built storage/private/hash/stale/retry/SPA and booking-control browser checks now pass. Repeat the relevant checks against actual hosted output after a verified transaction.
2. Local actual-template/native-parser and compiled-production checks now pass. Full native WordPress/cache output, remaining integration scopes and normal supported-platform CI remain.
3. The local complete-provider comparison and new matched source timings now finish. Improve the mixed mobile result before considering a native staging transaction; repeat hosted provider and matched native acceptance afterwards.
4. Only then prepare a bounded backed-up staging transaction, scoped refresh/purge and independent hosted readback. Update both roadmaps and the combined report only after verified delivery, then close the normal consolidated PR/main workflow.

Store JSON remains source-disabled/no-store. Omni backend proposal `f331d9a63ab1bd395ef2583bf20f103883e0e6a7` is local only, pending its separate shared-production-backend release exception; no approval is inferred. Production, booking/checkout/pricing/forms/functional consent/Ads attribution, accounts, D08, retained recovery and discarded decisions remain protected. The full public-route goal remains active.


## Integrated-source desktop and private protocol gates - 7 December 2026

The integrated hashed module now passes twelve balanced actual-DevTools-throttled desktop visits, with immediate and one-second-held public metadata. Every visit retains the complete Google static SDK, pinned source/PHP inputs, real compressed loopback HTTP/2, filtered workers and zero forwarded writes. All twelve scores are100 and CLS0. Fast control/candidate median LCP is395.648/422.413ms and TBT2.657/9.214ms; delayed LCP390.797/386.695ms and TBT0/7.728ms. Total reported transfer rises662920/674399B fast and671924/674399B delayed. These small regressions remain, rather than a universal desktop-speedup claim. All112 raw metrics/medians are independently recomputed. Lighthouse's two navigations/full screenshot can request or reuse the proximity engine; actual module request records and exact digests remain. The initial local audit wrongly required a fresh engine fetch for both navigations; the corrected audit retains the original byte/response requirements without inventing that fetch requirement. This is diagnostic source evidence, not native hosting or field acceptance.

Twelve additional private protocol views compare actual classic/module programs using the original business callbacks, reserved invalid contact details, a synthetic order/token and fully local fake responses. Successful quote/checkout/confirmation preserves the same stable serialization and clears purchase storage; quote409, checkout503 and confirmation403 retain selections. Mismatched and expired confirmation sessions make no confirmation request. No Google/Meta/Stripe code or actual server quote/payment/order/email/receipt/conversion is forwarded. Only the local, unconsumed synthetic dataLayer queue is compared. This is not actual server/provider/payment acceptance. The initial observers retained CSS-uppercase text and a wrong pub-crawl initial route in the private-success fixture; the final observer reads textContent and uses the actual route-specific config.path. No application fix or protected-behavior change was needed.

Two controlled intent views use4x CPU and a fixed500ms local module-response delay. On the390px case, the full form becomes ready825.4ms after scrolling begins, while its top remains1510.156px below a900px viewport. It first enters the viewport at2641.5ms with its fields already ready. The explicit recipe is100px steps every200ms from900px before visibility; browser scheduling stretches the actual intervals. Desktop loads its nearby form. This does not certify arbitrary instant jumps, real network throughput, field INP or hosted behavior. Together with the preceding66 views there are80 passing source/browser views, with the original unsupported scopes retained.

Evidence: source-module-desktop-actual-v1/CURRENT-LABS.json and INDEPENDENT-AUDIT.json; source-module-private-protocol-v4/REPORT.json; source-module-timed-intent-v1/REPORT.json. All failed observers remain. Application runtime bytes stay exactly those in local5d5e8adc; the next immutable source closure will include this documentation. Native state/backup preparation, matched before/after hosting tests and staging transaction remain. Both roadmaps and delivered combined HTML stay unchanged; no source push, PR, hosting write, cache refresh/purge or production action occurs in these gates.


## Native attempt and corrected full-fragment caller

The first attempt was rejected and fully restored. Read [the native rollback and corrected-source record](PRODUCT-STARTUP-NATIVE-ROLLBACK.md) before any new transaction. Both roadmaps and delivered report remain unchanged; the whole goal is active. The corrected single-external-tag filter is local only and needs a fresh immutable transaction plus actual native acceptance.
