# Returning visitors retain the optimized Pub Crawl presentation

Verified staging component, 8 December 2026. **Pub Crawl remains unfinished.** This delivery improves recognized anonymous returning/campaign visits while preserving the original private/unknown fallback, booking intent, pricing, forms, functional consent and Ads attribution. Production is unchanged. Consolidated PR/main source closure is [verified](PUB-CRAWL-RETURNING-VISITORS-SOURCE-CLOSURE.md).

## Behavior and exact application

The old optional client discards the initial server-rendered product when cookies are present, loading the booking engine and rebuilding the page. Some ordinary cached documents already contain the public product for cookie/Origin requests; tracked cookie-bearing origin requests used the classic fallback. These are distinct existing cache and origin behaviors.

The new bounded PHP/browser adapter recognizes only the reviewed anonymous cookie names and valid public campaign parameters. It preserves Cookie/GET globals, never treats cookie values as consent, and keeps origin no-cache behavior. It retains the complete product presentation and defers the booking engine outside the original viewport demand boundary. All five original local booking keys and the actual session confirmation key remain eager. Unknown/authenticated/private contexts preserve their original fallback. The native cache classifier is unchanged apart from exact source rebinding; this is not blanket cookie/Origin cache eligibility or refusal.

Application source is `ded21b424b773fe9a59d409d0617331de5bd5049`. The later test-only runner commit is `1b94ab1b6048b509c6c073201fba596d889caa11`; its staging subtree is exact to the application commit.

- Entry: `storefront-product-0ccfe37919b0ea63.js`, 140,109 bytes, SHA-256 `297b0c4402ef2f7538be5698aaa9e02d7c0b464465044e351d4dd5c3caa66c37`. It is 1,660 bytes larger than the previous entry.
- Booking engine: `storefront-booking-804b0f08ab6690ef.js`, 147,819 bytes, SHA-256 `dc59bf60c86548e8d820b3b16a379638e0df4be69d20aeabd7783e21767722ce`. Its entire body reverses exactly after only the entry filename is restored.
- Eight active files are replaced; one PHP helper and four immutable JavaScript files are added. The four JS files include the retained intermediate pair as well as the final pair. Original classic client, CSS, fonts, media, business callbacks and earlier assets remain.
- Native configuration retains its original 2,772-byte prefix and changes one context source pin. Its final SHA-256 is `6a682624dcbb265c0ce35dfc3910f18ab9e848c7b60b8847219640e697b7c99d`. Four native original/candidate/signed-metadata members remain outside public_html.

## Actual measured results

Three interleaved homepage/Pub Crawl pairs per device use the same reviewed Lighthouse settings and network guards. Returning before/after restores the same two necessary-only cookies with an empty asset cache. Fresh after uses the unchanged maintained runner with no saved choice. Each native run observes the full Google SDK and retains its response size/hash proof, benchmarks, every sample and slower results. Frozen provider tests retain their full SDK bodies separately. All 36 visits and 336 independently recomputed metric/median values pass execution validity.

| Cohort | Mobile score | LCP | Blocking | CLS | Desktop score | Desktop LCP |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Returning before | 74 | 3.482 s | 593 ms | 0 | 98 | 1.136 s |
| Returning after | 87 | 3.315 s | 322 ms | 0 | 100 | 0.776 s |
| Fresh after | 94 | 2.332 s | 245 ms | 0 | 100 | 0.780 s |

Returning mobile median transfer moves 531,929 to 494,486 bytes. Mobile FCP worsens from 1.592 to 1.655 seconds. Desktop blocking worsens from zero to 10.5 ms. Homepage controls and CPU indices also change: the full timing delta is not certified as caused by this patch. The fresh cohort is not a replacement matched fresh before/after comparison. Lab blocking is not field INP; no ranking, conversion or universal score gain is claimed.

Fresh mobile meets the 2.5-second LCP and 0.1 CLS aims, but misses 200 ms blocking and score 95. Returning mobile still misses LCP, blocking and score aims. **Full route acceptance stays false; the programme remains zero fully accepted of 143 public documents, with 28 partial and 115 awaiting their individual pass.** Continue Pub Crawl before NYE and remaining pages.

## Verification and retained observations

The private compiled source proof covers 74 browser/provider/fake-booking views, including the actual session-only confirmation regression. The native WordPress pipeline and additional cached-context proof retain their original scope. Installed verification binds complete actual before/after GET documents to the exact compiled assets:

- 24 browser views: 8,328 geometry and 31,230 style comparisons, gallery controls, calendar Escape handling, all 246 country options, and expected retained/eager behavior. Sixteen completed views are reused; eight interrupted views finish after correcting the old cached-client startup expectation. All original failures remain. Existing approved consent-font reuse is compared with the approved fresh presentation.
- Four no-JavaScript views: 516 geometry and 1,935 style comparisons.
- Sixteen full frozen-provider views: exact purposes, cookies, commands and local PageView payloads, including saved reloads, withdrawal, analytics-only, GPC and US opt-out. Eight controls and then six completed candidate views are reused; only the two remaining saved reload cases are repeated with exact ordered native document hashes. Earlier private-probe cover assumptions and failed observers remain. Every collection/receipt/write is blocked or local through browser shutdown.
- Nineteen native HTTP/JSON comparisons preserve metadata, schema, headings and forms. Original image/ALT prefixes remain exact; newly server-rendered decorative gallery thumbnails equal the approved fresh page. The 5,890-byte public metadata body remains exact.
- The earlier 20 wholly fake booking views, 36 fake operations and fourteen tracked quote/checkout payloads remain bound to the installed compiled bodies and all ten attribution fields. No real message, booking, order, receipt or conversion is sent.

Normal local Node checks cover 114 test files with 746 passes and one supported Windows skip; all 244 storefront units and the dependency audit pass. Twenty-nine isolated PHP integration scripts, eight changed-file PHP syntax checks and the unchanged 116-page/2,320-check verifier pass. The original full 1,473-case local run completes with one count-cap fixture failure and explicit platform skips. Its test-only deterministic cooperative clock repair passes that case plus ten runtime-budget cases, preserving all identities and the other 141 source hashes. The application still has the same 55-second budget and 256-file cap. A new complete local run is not claimed. Normal full Linux PR/main CI, including the full production HTTP/rollback protocol skipped locally on NTFS, remains mandatory.

## Hosting, caches and recovery

Fresh backup, dependency install, active install, targeted eight-script opcode invalidation, guarded native configuration replacement and independent witness pass. Final readback verifies all 2,870 captured staging files, 2,850 captured production files, nine earlier consent receipts and selected state. All thirteen target bodies are read back; the other 2,857 captured staging files remain exact. The original native prefix, four retained server members, reopened live originals/candidates archive and five-member original-index archive verify. Known helpers and upload temporaries are absent. Retained recovery data is not cleaned up.

One native refresh removes only the four existing Pub Crawl index variants. One accepted edge request targets the original eight slash/device objects. The HTTP observer then finds old HITs for the separate synthetic `Origin: https://example.invalid` key. Three additional objects clear only that observed Origin key on the same staging URL; the original successful purge is not replayed. The complete fifteen-request HTTP follow-up passes, alongside four tracked origin requests. All nine Cloudflare rules remain exact. No API/assets/Home/global/production purge, cache rule, DNS, account or provider change occurs.

Cloudflare documents that [its default key includes Origin](https://developers.cloudflare.com/cache/how-to/cache-keys/) and that [single-file API purges need the matching header values](https://developers.cloudflare.com/cache/how-to/purge-cache/purge-by-single-file/). The original stopped HTTP census, all headers/body probes and both genuine purge receipts remain.

The combined private report retains every byte of the earlier report and adds all 36 visits, medians, tradeoffs, gaps and actual installed screenshots. See `C:/Users/pjcam/.codex/tmp/ktk-site-speed-seo-20261204/report-pub-crawl-returning-visitors-v7.html`. Private raw evidence is under `C:/Users/pjcam/.codex/tmp/ktk-pub-crawl-returning-20261208`.

Production, original workstream criteria, D08, medical hold, owner-discarded checks, original worktrees and retained recovery data remain protected. Source workflow closure is separate from this verified staging component.
