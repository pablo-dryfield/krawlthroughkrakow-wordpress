# Navigation and loading improvements verified on staging

**2 December2026 — delivery100, roadmap revision166.** The seven-file application candidate is `86599d722452a4b9c4b352d741476588c6e81e08`, based on main `037ac10`. Production remains unchanged. [Verification summary](VERIFICATION.json). The ignored local `report.html` extends the complete earlier production/Search Console/GA4/Ahrefs/PageSpeed report with this staging chapter and marked screenshots. Commerce/Ecwid, real forms/messages/orders, consent decisions, provider/account settings, D08, retained recovery data and discarded decisions remain protected.

The menu correction centres the existing top-level chevron line box within its padded link. Nested submenu arrows, link dimensions, progressive navigation, mobile menus and floating booking layout retain their current behaviour.

The four requested investigations are:

1. **Google loading:** the publicly served GTM-PHXGRZ container remains version 41 with three active tags: the AW-956184209 Google tag, its default conversion linker, and the `orderComplete` conversion mapping. A staging-only pilot reuses the already installed Google tag and maps the same conversion destination, order ID, value and PLN currency. Unknown bootstrap snippets and production sites are unchanged. Existing direct-library error/timeout fallback, configuration commands, consent defaults/updates, Meta and no-JavaScript markup remain. Container/account configuration is not edited. Future GTM changes require another audit before this pilot is promoted. The current native frozen script costs about157KB compressed; equivalence checks run with all collection terminated locally.
2. **Hero artwork:** both statues are visible in the first390×844 mobile viewport; the seasonal statue begins around570px. Delaying it would leave visible artwork missing, so the nearby-loading prototype is rejected. Further lossless SVG cleanup/path passes save only14 compressed bytes in total, with an alternative pass making the regular file larger. Existing vectors, eager/high-priority main-image discovery and native secondary lazy loading remain. Earlier raster/precision trade-offs retain their original evidence; no new image derivative is accepted.
3. **Fonts:** a deterministic7,188-byte Montserrat9 Polish subset handles16 current Polish characters, while all original five script subsets and full Latin-ext fallback remain. It replaces the66,372-byte Latin-ext request on the homepage probe. All144 decomposed glyph-outline and advance comparisons across weights100–900 are exact. Italics, display/icon fonts and the Halloween typography exception remain.
4. **Critical CSS:** the current mobile audit estimates0ms LCP/FCP savings from blocking resources. A corrected full-base-CSS inline probe has no observed timing gain and slightly increases transfer; an earlier invalid relative-font-URL probe is excluded. No asynchronous stylesheet split or unsafe unused-CSS deletion is accepted. Current selective CSS pruning and failure/no-JavaScript styles remain.

The full homepage/116-page rebuilds,1,827 PHP renderer checks, homepage integration and30 focused source contracts pass. Paired layout/navigation checks cover44 local views; six further views use native staged documents and pinned assets. Nine isolated tracking/consent/click-ID states and144 exact font comparisons pass. Five existing and two new application files preserve2,522 original tracked application files. Independent final readback verifies all seven files,2,446 protected hosting files,114 selected option/281 post components,three retained consent receipts,the production cohort and the retained14-member archive. All temporary helpers are removed.

## Native mobile results

Three cold-browser samples per page/phase, with collection and writes blocked. These are chronological machine labs, not field INP or ranking/conversion results. Home's later machine benchmark is slower: median2172→1878. The complete native samples, including worse ones, remain in the verification summary.

| Page / median | Before | After |
|---|---:|---:|
| Home transfer | 901,959 B | 684,560 B (**24.1% less**) |
| Home LCP | 3.426 s | 3.102 s |
| Home blocking time | 447.6 ms | 702.8 ms (**worse**) |
| Home Lighthouse performance score | 76 | 73 (**worse**) |
| How to Join transfer | 573,736 B | 416,323 B (**27.4% less**) |
| How to Join LCP | 1.248 s | 1.231 s |
| How to Join blocking time | 306 ms | 259 ms |
| How to Join Lighthouse performance score | 93 | 95 |

Separate interleaved Home controls keep the new font/CSS identical and vary only Google loading. Container→bridge medians are LCP6.795→6.130s, transfer825,715→668,950B and blocking304.5→331ms. One container sample is faster; all three pairs and benchmarks remain. This supports a download/LCP benefit, not a blocking-time gain. Homepage blocking remains a concern, and the wider D01 criterion stays unchanged. Future GTM account changes require re-audit and a corresponding code update before promoting this staging pilot; removing the container does not retain automatic adoption of future account edits.

The initial frozen proxy disabled font caching and could fetch the shared font twice, exposing a rejected0.1337 layout-shift sample. The actual font response has `max-age=31536000`. With that lifetime restored in the isolated model, all three corrected Join samples stay at or below0.00057 CLS; the three actual native staged samples are below0.002. The original failure and its model qualification remain.

## Cache verification and retained observations

HTTP acceptance covers118 routes,828 successful document responses,354 warmed HITs and eight exact asset reads. The first observer decoded the Unicode notice with Windows CP1252; every saved warmed body is separately verified against its exact UTF-8 notice/clients. A command-line DNS failure interrupts the sweep; isolated Chrome resumes only318 missing responses. Two first-warm requests overlapped their normal request and reported MISS; only those two are rechecked sequentially, with HITs and the original raw responses retained. No reupload or repeat purge occurs. Original failures are retained, rather than relabelled as successful measurements.

One native cache refresh covers117 content/alias directories plus four root index HTML files. Three edge requests cover103 precise staging prefixes(including three exact CSS paths)and16 home/device objects. Store, production, global and SVG-rule purges are excluded. The initial preflight found one new consent receipt since the previous release; both older records were exact. The new three-row baseline is hashed in full and stays exact throughout publication, cache refresh and final readback. The original preparation refusal, earlier compiled-font observer and hidden-toggle observer failures retain their scope; the corrected checks pass.

Both roadmaps are revision166:100 staging website deliveries,two historical production releases and105records. All40 original ticket states/criteria and eight historical batches remain unchanged. The source release uses one consolidated PR and its actual required checks; source closure does not repeat staging publication. [Earlier local checkpoint](LOCAL-INVESTIGATION.md). Private raw captures,request ledgers,DNS qualifications and originals remain under `C:/Users/pjcam/.codex/tmp/ktk-speed-round3-20261201/`.

References: [Google tag setup](https://developers.google.com/tag-platform/gtagjs), [Google Ads conversion setup](https://support.google.com/google-ads/answer/7548399), [conversion parameters](https://developers.google.com/tag-platform/devguides/conversions), and [LCP optimization](https://web.dev/articles/optimize-lcp).
