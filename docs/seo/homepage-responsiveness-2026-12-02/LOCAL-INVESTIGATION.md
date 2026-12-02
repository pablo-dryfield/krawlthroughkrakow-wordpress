# Homepage responsiveness investigation

2 December 2026. Local candidate based on main `bfc94c4`; hosting acceptance is pending. Production remains unchanged. This batch preserves visible wording, HTML/CSS/images, booking destinations, forms, functional consent, provider/account settings, D08, retained recovery data and discarded decisions.

The candidate retains the same progressive navigation and floating booking positions while reducing repeated work. Phone navigation always uses its complete overflow list, so it no longer resets the desktop layout to measure that unchanged partition. Phone/reduced-motion image effects already have a fixed visible state and no longer walk offset parents or update on every scroll. Desktop motion is remeasured when reduced-motion preferences change. The fixed booking tab caches its natural and compact geometry until a viewport, hero-size or font-readiness change; scroll updates reuse it and avoid redundant inline-style writes.

The three changed application files are homepage `parity.js`, its generated early-navigation helper, and content `runtime.js`. The latter changes only the shared navigation block. Source inverses verify all other homepage/content runtime and the complete Google head before early-navigation generation. All 2,526 other application files remain exact.

## Local results

Three alternating instrumented scroll pairs use 180 scroll steps per run. Median script execution is 49.991 to 30.586 ms (38.8% less), layout passes 23 to 19, and style recalculations 12 to 8. Mobile motion-offset reads fall from 1,170–1,248 to zero; navigation geometry reads from one to zero; floating-button rectangle reads from 540–543 to 362–365. These are isolated lab sequences, not real-phone INP. The first exploratory scroll pair ran while a canonical build was finishing; it is retained separately from these three pairs. The last pair overlaps the beginning of a functional check; all raw samples remain.

Three interleaved frozen-document startup controls retain all machine benchmarks. Current baseline to candidate medians: LCP 6.046 to 6.085 seconds (slightly worse), blocking time 335.9 to 309 ms, transfer 668,952 to 669,438 bytes (+486 B), and CLS 0 to 0.00470. Benchmark medians differ (1,830 to 1,921.5), with individual values down to 1,102.5 in the older control. These measurements do not certify a universal loading-time improvement. The first pair overlaps the tail of a waiting no-JavaScript observer. The historical 448 to 703 ms native blocking regression is not consistently reproduced; its earlier evidence is retained.

A no-runtime diagnostic does not improve blocking (237 ms versus exploratory current baseline 221–234 ms). A no-Google diagnostic reaches 0 ms blocking, but is diagnostic only: Google loading, consent and attribution are retained. The generic below-fold `content-visibility` trial worsens blocking; skipping mobile motion measurements alongside it gives no useful startup benefit. Neither CSS trial is adopted.

## Verification and qualifications

The canonical homepage and all 116 content pages rebuild; 20 focused Node contracts, homepage PHP integration and 1,827 content-renderer checks pass. Browser comparisons cover 26 ordinary views, two responsive-transition sequences and 110 paired scroll states, including 320×211 and 390×422 short viewports. Another 14 views check content navigation and both directions of reduced-motion changes (18 paired motion states). No wording, design, booking or form submission is changed.

The first transition observer sampled a transient footer height after only two frames; settled font/render comparisons are exact. A no-JavaScript observer then waited on a disabled page's animation-frame callback; only that task-owned observer was stopped, and the remaining synchronous no-JavaScript checks pass. These failures remain in private evidence.

The initial immediate grant/withdraw test sampled Meta's `_fbp` cookie at different SDK-completion points. Focused repeats reproduce the late cookie in both the current baseline and candidate; after actual SDK readiness, their withdrawal states match. Consent/provider source is byte-exact and is not changed to hide that existing asynchronous behaviour. The initial result and focused probe remain retained. All nine settled consent/attribution comparisons pass with zero forwarded browser events. Six additional emulated visual-viewport views compare 48 paired pinch/scroll states exactly; this is not physical-phone or native desktop-zoom certification. Hosting acceptance is pending.

The private evidence folder is `C:/Users/pjcam/.codex/tmp/ktk-speed-round4-20261202/`. The combined private HTML report will retain all earlier production, Search Console, GA4, Ahrefs, PageSpeed/CrUX and staging chapters. This is not a D01, field, ranking or conversion completion claim.

References: [layout calculation](https://web.dev/articles/avoid-large-complex-layouts-and-layout-thrashing), [long tasks](https://web.dev/articles/optimize-long-tasks), [third-party loading](https://web.dev/articles/efficiently-load-third-party-javascript).
