# Store cookie-panel font candidate

This local candidate reuses Store's already preloaded Montserrat file for its cookie panel, saving a second 36,584-byte font response. A separate CSS family retains the original optional loading, 100-900 weights, Unicode range and Arial fallback. One existing storefront class changes; shared consent assets, preferences, events and provider behavior stay unchanged. Only the exact anonymous staging Store GET/HEAD context is eligible. Production, product pages, query/cookie/auth requests and unknown dependencies retain their existing output.

The fresh twelve-visit Store/Home baseline reports these Store medians:

| Device | Performance | LCP | TBT | CLS | Reported transfer |
| --- | ---: | ---: | ---: | ---: | ---: |
| Mobile | 94 | 1.480 s | 277.5 ms | 0 | 906,582 B |
| Desktop | 100 | 0.386 s | 2 ms | 0 | 1,781,056 B |

All six Store visits separately loaded the 37,956-byte body font and the 36,584-byte consent font. These are baseline observations, not the candidate's results. Mobile blocking and the 95-point aim remain unmet; no route is newly accepted.

Private source-font comparison verifies all 232 codepoints, outlines/advances at seven weights and vertical metrics (1,633 checks). Eight cold mobile/desktop JS/no-JS views pass 3,472 content, static-root, consent-style and one-pixel geometry checks. All four candidate views request only the existing body font. Four font-outage views pass 2,712 checks with readable, usable fallback and zero CLS.

The warm-cache comparison retains a real font-availability difference: the original optional face can remain in Arial while the earlier shared face displays the intended Montserrat. The mobile notice is 22.390625 CSS pixels taller, with corresponding link/button wrapping; both versions have zero startup CLS. This is not exact native geometry. A separate explicitly labelled intended-font reference uses early hints for each respective original font: all 2,712 checks pass and four cropped banner/dialog screenshots have zero changed pixels. That reference is not native timing evidence and its extra hint is not shipped. The font policy remains optional; no late swap is introduced.

The same-family prototype still requested both fonts under JavaScript and is not adopted. The first distinct-family observer compared different pointer-hover states; its original failure remains, and the final control moves the pointer outside both panels. A source-negative test originally treated harmless manifest whitespace as invalid; the corrected case changes the actual manifest version. No application exception or geometry tolerance was relaxed.

All 26 normal PHP/paired-Node integration commands, canonical build, source mutation/fallback tests and four production-variant cases pass. The original storefront class has an exact inverse after removing only the new method/caller; all other application paths stay exact. A real renderer/outer-consent test proves a CSS-only inverse, including unknown-provider recovery.

Staging publication, native cache/readback, complete-provider checks and repeated native after measurements are still required. Both roadmaps remain revision 226: 146 staging deliveries, 11 production releases, 160 records and 0/143 fully accepted routes. No deployment, purge, account or production change is claimed here.

PR190 is closed at merge `6139951bbf1c71185566dde182d7aa1eee47279c`, exact tree `843fc56e4cb6ea7223e9cca83c1a6c5ebaed4c62`. All four PR/main checks and independent 1,415-case/137-source audits pass, including the complete offline production HTTP/rollback protocol once each. All 3,051 accepted staging application source paths and thirteen archived runtime/Home witnesses match. Source closure required no hosting replay.

Private evidence: `C:/Users/pjcam/.codex/tmp/ktk-site-speed-seo-20261204/resume-20261205/product-font-payload-study-20261206` and `PR190-SOURCE-CLOSURE.json` in its parent. All unsuccessful/slower observations, prior backups and protected/discarded decisions remain.
