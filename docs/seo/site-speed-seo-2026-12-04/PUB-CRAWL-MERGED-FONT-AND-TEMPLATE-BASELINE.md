# Merged Pub Crawl font decision and About Us native baseline

9 December 2026. The private merged-font candidate is **rejected and unshipped** under the existing blocking/work non-regression gates. The About Us work is a read-only native baseline and diagnosis. No application, staging publication, purge, account or production change occurs; Pub Crawl remains first for implementation. The existing CSS trial remains unaccepted and PR204/source closure remains separate.

## Font feasibility and scoped browser proof

The candidate uses the repository's exact licensed Montserrat version9 source. Its 234-codepoint core combines the existing 232-character Latin coverage and two Polish-subset characters. Both existing preloads remain, including unchanged Oswald. The exact original Polish face, extended face and external font fallback URLs remain in the document. Only two Latin data-URI occurrences and one Unicode-range declaration change; a complete inverse restores each original document and every body byte remains exact.

The 35,816-byte font replaces successful-path loads of 37,956 + 3,720 bytes, a 5,860-byte decoded font-body reduction. Two deterministic builds match SHA256 `432ab07ee9954702a88651e536536f7418de71435b3176807e2f8abd31038094`. All2,106 decomposed outline/advance comparisons across nine variable weights match. Actual blank-Chrome shaping passes6,048 checks across eight current CSS weights, current product/country strings and boundary pairs; the raster pair is exact. This does not claim every future language/feature combination is tested.

Four actual HTTP2 product views pass1,356 geometry and162,720 computed-style comparisons, two pixel-exact screenshot pairs, all246 country options, stored attribution/default-consent/actual Google-entry checks, gallery last/back and calendar Escape. Actual font-body responses verify one merged core with no old Latin fallback or Polish-subset request. The complete unchanged629,579-byte SDK uses the same native205,917-byte Gzip representation. No all-provider/no-JavaScript/native/returning acceptance is inferred from this screen.

## Twelve unique planned timing visits

The original measured baseline is retained, followed by the remaining eleven visits. The observer initially tried to hash Lighthouse's shortened100-character font URLs and read restored-page font bodies; those operations cannot establish timed font identity. The original failed report/row/errors/validities remain unchanged. Its complete saved trace independently binds every full font data URI, HTTP200 response and decoded finish length to the measured navigation/frame. Five damaged URL/body/frame/status/length witnesses are rejected. Only the observer is repaired; the baseline is not rerun. The first pair's fetch-time gap is 294.945 seconds; all benchmark values and timestamps remain in the raw evidence.

The corrected comparison independently recomputes112 raw metric/median values and verifies every timed font using its full trace, rather than a shortened URL or restored-page response. All twelve raw reports/traces and slower samples remain:

| Median | Existing fonts | Merged core |
| --- | ---: | ---: |
| Mobile score | 83 | 83 |
| Mobile LCP | 1,873.195 ms | 1,894.790 ms |
| Mobile FCP | 1,518.126 ms | 1,528.356 ms |
| Mobile TBT | 630.152 ms | 636.907 ms |
| Mobile CLS | 0 | 0 |
| Mobile transfer | 460,492 B | 458,210 B |
| Mobile fixed0..5s task excess | 697.958 ms | 704.997 ms |
| Mobile fixed0..5s busy time | 1,954.498 ms | 1,905.283 ms |
| Desktop score | 100 | 100 |
| Desktop LCP | 442.454 ms | 471.634 ms |
| Desktop TBT | 4.679 ms | 0 ms |
| Desktop CLS | 0 | 0 |
| Desktop transfer | 571,818 B | 569,569 B |

Transfer saving is2,282 mobile /2,249 desktop bytes. Mobile blocking increases6.755ms and fixed-window task excess increases7.039ms, failing their non-regression gates despite lower total busy time. These small differences do not establish a causal overall regression or improvement. The same disclosed local quality-5 Brotli document representation is used in both modes; its encoding quality is not certified as Cloudflare's. No native/source adoption follows this failed private candidate.

## About Us: new native template baseline

The existing canonical public-page runner makes twelve fresh native staging visits: three About Us/homepage pairs on each device, with fresh browsers and the existing simulated-throttle configuration. This differs from the private font study's actual-throttle method, so the two timing sets must not be directly compared. All twelve native execution guards pass, all documents are warmed HITs, full Google SDK bodies are observed, required assets render, page/worker traffic remains filtered and no write is forwarded. The normal independent verifier recomputes112 values. This is a baseline, not a website delivery or complete route acceptance.

| Median | About Us mobile | About Us desktop |
| --- | ---: | ---: |
| Score | 96 | 92 |
| LCP | 1,259.070 ms | 860.212 ms |
| TBT | 214.500 ms | 7.500 ms |
| CLS | 0.017236577 | 0.165680045 |
| Lighthouse transfer | 1,385,231 B | 2,668,131 B |

Mobile misses the200ms blocking aim. Desktop fails the0.1 CLS limit and homepage-relative score check. All three desktop samples have the same0.165680045 CLS: Lighthouse identifies the About Us H1 and associates the shift with web-font loading. The cited local font is a14,400-byte Noto Serif asset, SHA256 `4c0cbe3eec50d260754d681c17ee2af49a43d7fd93ce42877f665fcb1a889b87`; a social font is also listed. These are diagnostic associations, not a complete causal proof. Confirm the rendering path before adding a hint or changing fallback metrics; preserve the approved settled typography/layout.

The image audit identifies existing1,600px photos displayed around246–250px wide. Two examples transfer468,960 and409,214bytes respectively. Correct column-aware responsive sizing is a concrete next opportunity, while preserving original images/lightbox destinations. Audit savings remain estimates, and Lighthouse total transfer may include below-fold assets; these numbers are not a pure first-viewport transfer claim. No broader-page implementation is started in this read-only batch.

## Evidence and retained scope

Private root: `C:/Users/pjcam/.codex/tmp/ktk-google-loader-isolation-20261209`.

- `merged-montserrat-feasibility-v194/REPORT.json`, `merged-montserrat-shaping-v197/REPORT.json`, `MERGED-MONTSERRAT-BROWSER-INDEPENDENT-v200.json` and the input inverse under `initial-presentation-native-v17/merged-montserrat-inputs-v198/` bind font/source/shape/browser evidence. The first import-path refusal and later denied-socket observer failure are retained; neither is a completed font comparison. A read-only process check after that failure found no matching recent owned headless browser. The corrected shaping run and all completed product runs close their owned browsers/servers explicitly.
- `MERGED-MONTSERRAT-OBSERVER-REPAIR-v204.json`, original failed `initial-presentation-native-v17/merged-montserrat-labs-v202/`, remaining-visit `merged-montserrat-labs-v205/`, independent `MERGED-MONTSERRAT-LABS-INDEPENDENT-v206.json` and `MERGED-MONTSERRAT-CLOSED-DECISION-v208.json` retain all original samples and the repaired observation scope.
- `about-us-native-baseline-v207/CURRENT-LABS.json`, `ABOUT-US-NATIVE-BASELINE-INDEPENDENT-v209.json` and `ABOUT-US-TEMPLATE-DIAGNOSTIC-v210.json` bind the new native baseline and every raw report/trace/document/request log. Its source commit is `f423da7c`; application bytes are unchanged in this batch.

Both roadmaps retain revision239 /158 verified staging deliveries /12 production releases /173 records /programme45. Full-route acceptance remains0/143,115 queued/28 partial. The existing reviewed combined HTML v23 remains unchanged until the next verified-delivery update. Preserve production, commerce/booking/pricing/forms, functional consent/Ads attribution, accounts, D08, medical hold, discarded owner checks, original worktrees and every retained recovery member. Lab results do not prove field INP, rankings, conversions or universal scores.
