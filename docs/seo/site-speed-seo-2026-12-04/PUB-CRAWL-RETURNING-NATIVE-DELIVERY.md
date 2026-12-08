# Pub Crawl returning native-cache staging component — 8 December 2026

Staging component **157** verifies the returning-cache and precise native-optimizer work from application commit `86c0fa3d8f63aebdf9ece8f8db60a397e6fffedc`. **Pub Crawl remains unfinished.** Production, frontend application bytes, booking/pricing/forms, functional consent and Ads attribution remain protected. Normal final-source PR/main checks are still required.

## Installed behavior

Recognized anonymous returning/campaign requests reuse the existing ordinary public native index while preserving private/no-store browser/CDN responses, request globals and an explicit refusal to generate public cache after a private miss. Unknown cookies, authentication, Origin, nonces, malformed/private/conditional/range requests retain their original fallback. Cookie values grant no consent. The original native device classifier, cache paths, lifetime and signed product-update refresh authority remain.

An additional staging-only request helper changes the request-time DelayJS/concatenation options only for the strictly validated code-owned public Pub Crawl page. Stored settings remain. Its final buffer callback removes only the pinned optional native JSON/detector pair after native processing; all native Context/options/factories and completed hints/lazy-render styles stay enabled. Unknown or changed dependencies, malformed/ambiguous buffers, private/foreign requests and failed responses retain their original output.

Four maintained application files differ from `origin/main`:

| File in `staging/wp-content/mu-plugins/` | SHA-256 |
| --- | --- |
| `ktk-staging-campaign-cache-context.php` | `2d43b96505d9660a6ba50e4ca98ef400f20adeda9ef377940e0dc9ebc1ece257` |
| `ktk-staging-campaign-cache.php` | `e9eabb5f447adcffc1603ff56631a144874a511d61d74b1f16858d01e9e8e342` |
| `ktk-staging-product-cover-preload.php` | `764315142c6718c04624275ece56a29ab32d9be805bff2d7c526d024b6b06807` |
| `ktk-staging-pub-native-optimizers.php` | `a526cfdbfb3f5cef7cb8e68e92dd909766a66b111d10be39ec643377239c2e08` |

The original 2,772 native configuration bytes remain exact; current configuration is `ee1bd89d3ff56588b28d1331e1a81186d6d445649527c014bd4c15eb79a27b94`. The unchanged product entry is `storefront-product-0ccfe37919b0ea63.js`; the booking engine is `storefront-booking-804b0f08ab6690ef.js`. Classic fallback, CSS/fonts/media, business callbacks and visible copy stay exact. These staging-only helpers remain excluded from production compilation.

## Measured result and open gates

Four chronological 12-visit cohorts retain all **48 native visits** and **448 independently recomputed metric/median values**, complete Google SDK bytes, machine benchmarks, slower samples and same-cohort Home controls. Each restores the same necessary-only choice into a fresh browser, uses the exact synthetic campaign URL and reviewed Lighthouse settings, and filters page/worker traffic through shutdown.

| Cohort | Mobile score | LCP | TBT | CLS | Bytes | Desktop score |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Original before | 90 | 1.684504 s | 331 ms | 0 | 485,032 | 98 |
| Three-file returning-cache trial | 91 | 2.912796 s | 255.3365 ms | 0 | 494,509 | 100 |
| Two-option native trial `85e99824` | 88 | 2.459969 s | 191.040 ms | 0 | 500,531 | 99 |
| Precise final `a526cfdb` | 91 | 2.047426 s | 310 ms | 0 | 475,539 | 100 |

The latest transfer is 4.99% lower than the preceding trial, but blocking is 118.960 ms worse. Final LCP is 362.922 ms slower than the original before cohort, whose blocking is 21 ms higher. Home/CPU/provider variation and chronological sampling prevent a source-only causal timing claim. Desktop final median LCP is 0.658452 s, TBT 12.5 ms and CLS 0; its preceding median TBT was 1 ms. The current mobile scores 92/85/91, LCP 3.0002965/1.671716/2.047426 s and TBT 175.5/560.3285/310 ms remain, including the slowest samples.

Seven of eight same-cohort Home-relative checks pass. Mobile LCP misses the Home-plus-200-ms limit by 218.159 ms. Two of four absolute mobile aims pass: LCP and CLS. TBT 310 ms misses 200 ms; score 91 misses 95. Actual trace paint times remain separate from simulated Lighthouse metrics. **No gate is waived, and no full-route, field INP, ranking, conversion or universal-score acceptance is claimed.**

## Verification

- The final precise candidate passes 62 actual captured WordPress/native pipeline cases. Native contexts/factories remain enabled; complete 333,405-byte input and completed 336,372-byte desktop style output have exact inverses. Maintained focused suites account for 56 cases, with 52 executions/four explicit Windows symlink skips; lint, source bindings, production exclusion and repository policy pass. Full supported-platform Linux coverage remains required.
- Six actual cold GETs/seven FTP rosters and 14 independent raw/gzip body witnesses prove private misses generate nothing, public visits regenerate four native indexes, and private warm reads preserve their exact hashes/sizes/mtimes. Shared files contain no synthetic attribution/cookie values. The separate 34-case actual-native local protocol blocks later cache-generation overrides. Original lifetime configuration and the installed signed refresh receiver match their original source; no new timed expiry wait, real product/admin edit or external update event is claimed.
- All three image/font hints, 19 IMG/SOURCE tags, eight owned script blocks and every native STYLE block match the preceding trial: ten mobile/eleven desktop. Only mobile's 836-byte detector markup disappears; desktop already had no detector. The rejected broader `99cd584c` candidate removed desktop's lazy-render STYLE; it is superseded before any browser/speed cohort.
- Actual installed verification passes 28 isolated views: eight browser, four no-JavaScript and sixteen full frozen-provider views across eight states including withdrawal/saved reloads. Independent audit covers 3,284 geometry values, 11,807 styles, 1,968 country options, eight calendar interactions and 80 attribution fields. Twenty provider document reads and six local pixel events remain separate. Four screenshot pairs are byte-identical. Earlier ten stored-key views and twenty wholly fake booking views remain separate unchanged-client evidence. Every page/worker receipt, collection, message and order stays local or blocked through shutdown.
- Twenty HTTP GET/HEAD pairs and eighteen complete SEO/H1/schema pairs match the preceding cohort. One distinct final eight-object Pub-only staging edge purge is acknowledged. Sixteen normal alias/canonical GETs, 24 actual requests including redirects, retain current resources/SEO on default desktop, Android and iPad; all eight second reads are HITs. All nine Cloudflare rules remain exact at version 31. No Home, API, asset, global or production purge occurs in that operation.
- Final installed witness accounts for 2,871 staging files, 2,850 production files, nine earlier receipt rows, selected database/API/key/receiver identities and native configuration. The precise one-file `99`→`a526` installation retains its eleven-member original/candidate archive; its native refresh retains four index bodies plus metadata. Earlier three-file, `85` and rejected `99` operations, signed native metadata, originals and recovery archives remain. Temporary helpers are absent. No account/provider or production change occurs.

The clean observer's first two-request refusal assumed the WordPress `X-Robots-Tag` survived every native cache read. Both preceding and current early-cache bodies already lacked it; exact HTML robots metadata remains `noindex, nofollow`. The corrected observer permits only absence or that exact original header, still requiring unchanged noindex HTML and complete SEO. [Google documents both page-level controls](https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag). No website/indexing change or successful purge replay occurs. The original fixture URL-escaping false negative, broader STYLE regression and aggregate auditor's prefix-separator/row-shape refusals remain retained; none changes a performance threshold or relabels a failed cohort.

## Programme and evidence

Both roadmaps advance to revision **238**: **157 staging deliveries, 12 production releases, 172 records and programme 44**. Full-route acceptance stays **0/143**, with **115 individually queued/28 partial** documents across 155 URLs and 24 products. The combined standalone report retains every previous report byte, all 48 recent samples, 16 medians, 12 gate outcomes and eight before/after screenshots; its current chapter is rendered and visually inspected at 390/1440 px. The initial readability draft and its captures remain retained.

Continue Pub Crawl blocking/score and the relative mobile LCP gap before NYE and remaining pages. Normal consolidated PR/main source closure is [independently verified](PUB-CRAWL-NATIVE-SOURCE-CLOSURE.md), including complete isolated production HTTP/rollback on Linux. Production, protected commerce/forms/functional consent/Ads attribution, accounts, original workstream criteria, D08, medical hold, owner-discarded checks, dirty/original worktrees and every retained recovery archive remain protected.

Private evidence: `C:/Users/pjcam/.codex/tmp/ktk-pub-crawl-returning-20261208/PUB-BEACON-DELIVERY-INDEPENDENT-v1.json` binds all source reports and four cohorts. Current combined report: `C:/Users/pjcam/.codex/tmp/ktk-site-speed-seo-20261204/report-pub-crawl-native-returning-v13b.html`. Earlier local/preparation documents retain their dated scope. Source closure follows separately without another hosting upload or purge.
