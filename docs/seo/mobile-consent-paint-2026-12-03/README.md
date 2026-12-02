# Mobile cookie-notice stability and font delivery

The owner authorises correcting the notice's layout shifts, addressing blocking CSS/font loading and repeating mobile testing. The existing scoped production promotion follows staging verification. This batch starts at main `99e81e4`; prior releases and purges stay closed.

The supplied PageSpeed capture reports mobile performance 82, LCP 2.873 s, CLS 0.231286 and TBT 165 ms. Desktop performance is 100; its layout-shift diagnostic explicitly identifies the Montserrat font in the cookie text. The origin-wide historical field assessment passes, which does not certify the current individual homepage.

A controlled 3.5-second late-font test reproduces consent movement at 320, 360, 390 and 412 pixels. At 390 pixels, total CLS falls from 0.192659 to 0.003627 with a consent-only optional Montserrat family. The existing font URL is reused. Slow first visits keep their readable fallback font for that visit; warm/fast visits can use Montserrat. The reviewed notice, choices, colours, controls and consent engine remain unchanged. Other website fonts retain their existing behaviour.

The homepage embeds the exact complete six-face resilience stylesheet in its previous cascade position, avoiding a separate blocking request. All weights, glyph coverage and challenge-resistant embedded fonts remain. A bounded source check retains the original stylesheet link for absent or unsafe inline input. This trades a larger compressed HTML document for removing a blocking request; native measurements determine acceptance.

Eleven isolated local response-overlay views cover narrow phones, landscape, tablet, desktop, delayed/blocked fonts and no JavaScript. Fresh denial, custom save, accept, returning decisions and withdrawal are checked without forwarding any write, receipt, message, order or provider event. These controlled overlays establish behaviour, not native performance. Six PHP cases check exact font preservation and link fallback. Existing consent and production-variant contracts pass.

Only the homepage controller, consent CSS and CSS manifest change among 2,589 application files; 2,586 others remain exact. The canonical homepage template and an offline regression test/CI invocation also change. No account, provider, Cloudflare configuration, legal wording, commerce behaviour, forms, D08, retained data or closed owner decisions change. Staging publication, normal cached/native verification, production promotion, the combined report and consolidated source closure are pending at this checkpoint. No new delivery or roadmap revision is counted yet.

Private evidence: `C:/Users/pjcam/.codex/tmp/ktk-mobile-consent-paint-20261203/`, including immutable original PSI JSON, `FONT-PROTOTYPE.json`, `LOCAL-REVIEW.json` and `LOCAL-SCOPE.json`. Failed observers and requests remain retained.
