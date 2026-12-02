# Mobile hero performance - 2 December 2026

The locally verified candidate keeps the approved homepage artwork, copy and geometry while serving appropriately sized transparent AVIF on mobile. Original SVGs remain the declarative fallback for unsupported formats, desktop and high-resolution/zoom displays. Existing eager/lazy and fetch-priority choices remain. A 1,736-byte critical icon face serves 14 existing homepage glyphs; the complete original 409-character font, WOFF and TTF fallbacks remain unchanged. No JavaScript, tracking, consent, attribution, booking, form or content behaviour changes.

## Controlled local results

Three alternating frozen HTTP/2 pairs use Lighthouse 13.6, the standard mobile simulation (150ms RTT, 1638.4kbps, 4x CPU), cold browser contexts and a local proxy that never forwards collection or writes. Median LCP is 3.900 to 2.405 seconds; the final samples are 2.362, 2.405 and 2.433 seconds. Median transfer is 665300 to 503296 bytes (24.4% less). Median blocking is 511.0 to 330.9ms, with machine benchmarks and every sample retained. This is a controlled comparison, not a PageSpeed.com run or a real-user/field measurement. The earlier HTTP/1.1 experiments are kept separately; the native site uses HTTP/2 and HTTP/3. No cohorts are silently pooled.

Measured layout cost remains: the final paired style/layout median is 903ms versus 879ms, while style recalculation is lower and image decoding is higher. Do not claim that every rendering metric improved. Repeated main-font preloading worsens LCP; embedding the same font delays first paint without improving LCP. Both are rejected. The earlier generic content-visibility and runtime-removal trials remain rejected. Current Google/Meta, GPP, consent, provider settings and the native gateway remain intact. No account change or vendor-code deletion is inferred from a byte-saving target.

## Preservation and verification

The canonical 116-page/2320-check build, 53 focused Node contracts, homepage PHP integration, 1827 renderer checks and 94 isolated form checks pass. No form/email/order is created. Eighty browser views compare default NYE, Halloween, expired NYE and unsupported AVIF at phone/tablet/desktop sizes, multiple densities, high zoom and without JavaScript. Wording, region geometry and overflow match. Desktop and unsupported-format captures retain the original pixels. Twelve functional views preserve progressive menus, keyboard open/close, booking focus/positions, headings and destinations; four axe WCAG A/AA views have no violations before or after.

The critical font preserves every selected outline, advance, hint and vertical metric. All 409 original glyphs render pixel-identically at 1x and 2x, including a deliberately missing critical file. The first font encoding moved some glyphs and was rejected before deployment; its bytes and timing remain private evidence. The first observer incorrectly assumed separate AVIF extent boxes and used an invalid PHP test stub; those observer fixes required no application change. The optional v2 raster experiment failed before writing an image. The original source, all intermediate/slower timing samples, failed observers and private evidence remain retained.

Only two of 2533 existing application files change: hero.php and parity-runtime.css. The remaining 2531 are byte-exact. Seven AVIFs and one critical font are added, for 2541 application files. Explicit source inverses reproduce the original hero PHP and every other stylesheet byte; the original full font face and artwork are retained. Reproduction and immutable source/asset identities are described in [the delivery recipe](../../../tools/hero-image-delivery.md).

## Release state

This checkpoint is LOCAL ONLY. Staging installation, native normal-cache measurements, independent final state/backup/helper checks, the combined HTML report update, both roadmap updates and one consolidated PR with required PR/main CI remain. Both roadmaps remain revision169 with 103 verified staging website deliveries. Production, D08, active OmniLodge commerce, inactive Ecwid and retained historical data, forms, agreed consent/tracking/attribution, provider/account settings and closed decisions remain protected. No field-LCP, ranking, conversion or D01 completion is claimed.

Private evidence: C:/Users/pjcam/.codex/tmp/ktk-hero-performance-20261202/. Sanitized values: [VERIFICATION.json](VERIFICATION.json). The combined report will retain all earlier production, GSC, GA4, Ahrefs, PageSpeed, CrUX and delivery chapters.
