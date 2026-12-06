# API startup and NYE product discovery

This is diagnostic work, not a new website delivery. Both roadmaps remain revision 215: 135 verified staging deliveries, 11 production releases and 149 records. Fully accepted routes remain 0/143. Pub Crawl's strict relative mobile LCP gap, slower visit and cold-response work remain open.

PR183 merged `13465be63a0ae847ff781b16cf6cdd44e98a8140`. All four normal PR checks in 47617496185 and all four main checks in 47619617744 pass. Independent audits bind the exact tree `d894557798d7473cd47b606b485621b8507ebfcb`, all 1,402 discovered cases, 135 source hashes, disjoint/exhaustive 701-case groups and the full local production HTTP/rollback protocol once. Application files remain exact to installed staging candidate `756d0903`; no hosting action or purge closes source.

## The uncached API delay is now measured

Three authenticated nonce-gated staging reads retain the real WordPress, Wordfence, authentication, controller, HTTP and JSON pipeline. They return identical 5,890-byte public data.

| Read | Client response headers | PHP before serving | Matching OmniLodge HTTP call |
| --- | ---: | ---: | ---: |
| 1 | 1.422 s | 1.302 s | 652.8 ms |
| 2 | 0.843 s | 0.605 s | None observed |
| 3 | 0.705 s | 0.598 s | None observed |

The PHP numbers are cumulative wall intervals. Plugin intervals can include intervening core work; they do not prove exclusive CPU causality. Client/server residuals combine network, connection, queuing and response phases. No matching upstream call does not independently identify which cache or filter supplied a response. These fresh anonymous requests do not measure cookie-specific authentication cost.

A separate one-read probe reports PHP 8.3.37/LiteSpeed, no loaded Zend OPcache extension, unavailable OPcache directives/script-cache API and 60 queries before serving. Its external-object-cache value is `null`, not a certified false. OPcache is a concrete hosting opportunity; enabling it has not been tested or attempted. First establish a separate staging configuration and exact rollback. Do not switch PHP versions, install an extension, alter shared hosting/account settings or affect production under this diagnostic. The two inspected Chrome windows contain no cPanel tab, so actual control-panel scope remains unverified. This technical investigation does not reopen discarded hosting-contract or ownership checks.

[PHP's OPcache manual](https://www.php.net/manual/en/book.opcache.php) explains bytecode caching. Its [script-cache check](https://www.php.net/manual/en/function.opcache-is-script-cached.php) covers in-memory caching only; the captured unavailable values are not a measured causal improvement.

Both probes and their temporary paths are removed. Fresh before/after comparisons preserve application/production files, selected settings, identity, API/key/receiver/cache identities and all eight receipt hashes. No existing application file, explicit database value or provider/account setting is changed. No purge, order, message or conversion is sent. The initial local LF/CRLF hash refusal occurred before hosting connection; a fresh 21-case fixture tests the exact raw bytes. Original failed/dated observations remain private evidence.

## Rejected client studies remain unshipped

Two current-client country-dropdown prototypes each pass 100 paired interaction checks. Native option-node reuse makes typing slower in two of three pairs. Escaped native option HTML adds bytes and increases median blocking. Neither is adopted. All raw samples and initial capture/operator errors remain; no better-score repeat or source/hosting change follows. Three native CPU profiles and an exact private source map are diagnostic only. They do not reproduce or explain the earlier 88-score visit, and do not support blaming duplicate Google downloads.

## NYE product discovery

Run 47621770907 verifies 12 loads/112 raw and median values, complete native clients, initialized Google SDK, all document HITs and no forwarded writes. Mobile medians are 86, LCP 3.637 s, TBT 219 ms, CLS 0 and 2,048,208 bytes. Matched Home is 96, LCP 2.415 s, TBT 185 ms and 519,674 bytes. Desktop NYE is 99/LCP 0.970 s/TBT 2.5 ms. Retain the first slow NYE visit: 47/LCP 5.810 s/TBT 2,383 ms; Home also has a 55/LCP 4.714 s/TBT 2,097 ms visit and varying runner benchmarks.

This is discovery, not an accepted causal before/after. Separate bounded read-only staging observers overlap this run. A fresh quiet baseline must precede an actual candidate release. Fourteen native-observed existing NYE images total 1,454,874 original bytes. Large originals are fetched for small thumbnails; existing jQuery/font dependencies also remain. Current photos, copy, group times, prices, booking rules and SEO semantics are not revised by this analysis.

Private evidence is under `C:/Users/pjcam/.codex/tmp/ktk-site-speed-seo-20261204/resume-20261205`: `MODAL-SOURCE-CLOSURE.json`, `API-BOOTSTRAP-DIAGNOSTICS-CLOSED.json`, `API-COLD-PROFILE-ANALYSIS.json`, `PRIVATE-COUNTRY-STUDIES-CLOSED.json` and `NYE-PRODUCT-DISCOVERY-INDEPENDENT.json`. The updated combined report is `C:/Users/pjcam/.codex/tmp/ktk-site-speed-seo-20261204/report-api-bootstrap-nye-discovery-final.html`; its complete prior report and CSP remain byte-exact by inversion. The new section is visually verified at 390/1440 with no external requests.
