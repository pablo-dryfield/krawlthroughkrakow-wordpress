# Pub Crawl optional AVIF candidate

Status: locally implemented and verified; staging still has delivery 118. Both roadmaps remain revision 197, with no new delivery or route acceptance. Source/CI closure, actual WordPress output, native MIME/cache checks and matched timing measurements remain required.

Six reviewed JPEG photos gain four AVIF alternatives each: the three existing downscale widths and the original full width. Every alternative is smaller than its exact source at the same dimensions. The two existing WebP photos remain unchanged because another conversion brings little or no benefit. All original JPEG/WebP URLs and responsive candidates remain as fallbacks. At the mobile hero's 720px size, the reviewed exploratory encoding is about 22% smaller. This is an image-resource comparison, not a measured whole-page speed gain.

The source recipe pins Pillow 12.3.0/libavif 1.4.2, quality 75, speed 6, 4:4:4 subsampling and one encoder thread. Two complete encodes must match before writing. The committed binaries and their frontend/public copies are byte-identical; original sources are bound to the existing SHA256 ledger. Reproduce locally with:

```powershell
python tools/prepare-product-avif.py --originals <directory-of-the-reviewed-originals>
```

The generated helper verifies its manifest and all 24 files before enabling any picture. The existing public-content renderer pins that helper's hash. Missing/changed dependencies and production, utility, admin or signed-in contexts retain the original output. The optional page configuration enables the same frontend picture only after that server check. Older cached pages without the flag keep their exact original image behavior. The frontend also recovers to the original image if an optional AVIF request fails.

The [standard picture format fallback](https://web.dev/learn/design/picture-element) retains an original img element with its original attributes and dimensions. A contents-only wrapper and the stage's four original image declarations preserve the existing layout. CSS, fonts, text, prices, availability, validation, cart/checkout, API routing, consent, attribution and event definitions remain unchanged. No additional script request, provider or browser-storage integration is added.

Local verification passes:

- 356 checks across 22 real compiled browser views: phone/tablet/desktop, two higher pixel densities, no JavaScript, unsupported format, failed-image recovery and old cached configuration. Keyboard gallery selection covers all eight original photos; date controls remain usable. Normal AVIF views request no duplicate original JPEG.
- Four Python dependency/source tests, including production/private exclusions and atomic fallback for missing/changed helper, manifest or final image. Three new frontend source/URL tests and the complete 149 frontend cases pass.
- The existing 22 catalogue/font source-binding cases, 77 public-content checks, 361 missing-product checks, 51 product-style boundaries and 85 performance contracts pass.
- A repeated complete build reproduces all 2,711 application/source paths exactly. Nine source/inverse checks restrict existing changes to the two image elements/import, optional configuration and public picture helper; the catalogue manifest changes only its compiled JS checksum. Whole original CSS remains SHA256 `8ba96a4e70fe4d62b73cc40cb48144bf7a611c4bc47f3f7c576cae3105859eef`.

All six 720px original/AVIF pairs and enlarged detail crops were rendered and inspected. The current source uses fixed single-thread encoder output; the native browser matrix verifies the actual committed files. Lossy encoding is not described as pixel-identical. Dimensions, crop, visible branding and original fallbacks remain.

The first failed-image observer called decode on an image that the error handler was replacing. A focused check proves successful JPEG recovery for all eight keyboard selections; the full matrix waits for that actual healthy replacement within its unchanged 15-second bound. The failed observation remains. No application fix or broader geometry tolerance was used to pass it.

Private evidence under `C:/Users/pjcam/.codex/tmp/ktk-site-speed-seo-20261204`: `pubcrawl-gallery-codec-exploration/`, `product-avif-local/FIXTURE.json`, `product-avif-local/browser-v2/REPORT.json`, `product-avif-local/browser-v2-broken/REPORT.json`, `PRODUCT-AVIF-SOURCE-SCOPE.json`, `PRODUCT-AVIF-BUILD-REPRODUCIBLE.json`. The compiled candidate is SHA256 `0ad47680eb5aca7039f064ddb7567029fbec0194e1df6a136b367e8bd31fd49a`. No hosting, purge, account, production, real-message/order or protected-state mutation has occurred for this candidate.
