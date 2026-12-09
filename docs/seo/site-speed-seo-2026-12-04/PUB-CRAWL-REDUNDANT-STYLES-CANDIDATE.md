# Current Pub Crawl redundant-style candidate — 9 December 2026

Status: implemented and verified locally; not hosted or accepted as a delivery. Production remains unchanged. This replaces the earlier uninstalled consent-CSS/font-preload experiment in the same staging-only component. The earlier source, failed native trial, recovery archives and study results remain in Git/private evidence. No extra consent inline block or font hint is added by this candidate.

The current WordPress 7.2 origin carrier contains three redundant style tags: `wp-block-library-inline-css`, `global-styles-inline-css` and `divi-dynamic-critical-inline-css`. Removing only these exact complete tags saves 38,068 uncompressed bytes. The earlier comparison to a retained WordPress 7.1.5 document had a different net whole-document delta; it is not the tag-removal byte count.

The staging-only component reuses the existing source-bound public Pub Crawl scope, font/consent guards and outer buffer. All three tag hashes must match exactly once before any removal. Missing, changed, duplicated or partial markup retains the whole original response. Cookie/auth/Origin/private/other-route requests, unknown response policies, recovery mode, changed dependencies and non-200 responses retain their existing handling. No generic selector purge, setting, script callback, cache authority, account or production change is introduced.

## Browser and source evidence

- Eight current-carrier browser views preserve ten attribution fields, 246 country options, gallery/calendar interaction, original main/image retention and direct `#book` behavior. All 2,904 geometry and 359,370 style comparisons pass, including the non-custom computed properties of all visible body elements. Four screenshot pairs are pixel-identical. Some final thumbnail `currentSrc` choices differ; those original observations remain and are not described as source-tag changes.
- Sixteen full frozen-provider views retain fresh/granted/withdrawn/analytics/GPC/US-opt-out/saved decisions and local PageViews. Four no-JavaScript views pass 508 geometry and 1,397 style checks. All page/worker collections, receipts and writes remain local or blocked; no real messages, orders or conversion events are sent.
- The maintained six-case offline suite passes with actual font/consent producers, outer buffer order, HEAD/public attribution, real loopback response-policy headers, dependency failures and atomic unknown/duplicate/partial-tag refusal. Two core CSS witness hashes are rebound only in an inverse-checked fixture copy; the existing renderer produces the exact actual Divi tag. Application code has no test bypass. An initial fixture accidentally duplicated that real Divi tag and correctly refused removal; the fixture was corrected without weakening the application guard.
- Separate PHP projection using both complete actual WordPress 7.2 documents, unmodified actual tag hashes and only the established fixture scope binding produces the exact two measured candidates. No paid vendor source is added to the repository.

## Complete private matched timing study

Twelve alternating actual-throttle visits compare the exact current origin carrier to the same response with only the three tags removed. Both modes use the same complete 599,543-byte frozen direct Google SDK, modules, media, fonts and product data. Documents use the same precomputed quality-5 Brotli transport over owned HTTP/2. Cloudflare's actual compression quality is not established by this private study. These actual-throttle scores are separate from the current native simulated first-visit mobile 98 / desktop 100 baseline.

| Device / mode | Score | LCP ms | TBT ms | CLS | Transfer bytes |
| --- | ---: | ---: | ---: | ---: | ---: |
| Mobile / before | 79 | 2,001.015 | 874.538 | 0 | 446,204 |
| Mobile / candidate | 79 | 1,926.197 | 886.275 | 0 | 439,358 |
| Desktop / before | 100 | 386.016 | 10.685 | 0 | 567,591 |
| Desktop / candidate | 100 | 403.075 | 1.454 | 0 | 560,765 |

All 112 raw/median values are independently recomputed. The new payload study's limits were recorded before timing: mobile LCP regression at most 50 ms, mobile TBT at most 25 ms, score at most one point lower, CLS at most 0.01 higher, at least 1 KiB less transfer and compressed document size, and desktop LCP regression at most 50 ms. All seven preliminary limits pass. Original full-route acceptance criteria remain unchanged.

Mobile median LCP improves 74.818 ms while TBT worsens 11.737 ms. Fixed navigation-relative 0–5-second task excess also worsens, 990.584 to 1,003.751 ms. Desktop LCP worsens 17.059 ms while its blocking falls. Payload reduction is reproducible; an overall CPU/responsiveness gain is not certified. Every slower pair and CPU benchmark remains. Independent same-quality compressed document savings are 6,813 / 6,817 bytes; observed total transfer savings are 6,846 / 6,826 bytes and are not attributed wholly to document compression.

The first baseline stopped on an observer that watched only first-party Google paths. This actual origin carrier has no Cloudflare-injected gateway tag and correctly uses the existing direct fallback. Its immutable raw report/trace and exact local response ledger prove the complete direct SDK. The first baseline is never repeated; only eleven unfinished visits resume with the corrected endpoint observer. The 158.839-second first-pair repair gap and original empty first-party observer arrays remain. No request IDs are manufactured and no loader/fixture/website behavior changes during recovery.

## Remaining release work

The component remains absent from hosting. Fresh source/hosting/state preflight, retained exact originals, guarded addition, actual WordPress/native-cache generation/private reuse, normal-URL SEO/consent checks, native matched before/after and current returning-visitor performance acceptance remain. Normal final-source Linux PR/main CI is required; PR204's earlier `15d245a4` run does not cover this later candidate.

Both roadmaps remain revision 239: 158 staging deliveries, 12 production releases, 173 records and programme 45. Full-route acceptance stays 0/143, with 115 queued and 28 partial. The combined report v16 retains the verified compatibility delivery and current native baseline; this private candidate does not increment a delivery or close any route. Production-specific version mappings/parity, D08, the medical hold, discarded owner checks, original worktrees and every retained recovery archive keep their scope.

Private evidence: `ktk-google-loader-isolation-20261209/initial-presentation-native-v17/wp72-css-inputs-v66`, `wp72-css-browser-v66`, `WP72-CSS-PIXELS-v66.json`, `wp72-css-provider-v67`, `wp72-css-nojs-v67`, `WP72-CSS-COMPRESSION-v67.json`, `wp72-css-labs-v68` (original failed observer), `wp72-css-labs-v69`, `WP72-CSS-LABS-INDEPENDENT-v70.json` and `WP72-CSS-PHP-PROJECTION-v71.json`. Earlier preparer failures and original artifacts remain separate from successful browser/timing evidence.
