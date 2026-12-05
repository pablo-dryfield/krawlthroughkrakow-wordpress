# Pub Crawl first-photo encoding candidate

Status: local only. Accepted staging remains delivery 122 / roadmap revision 201; no new native timing or route acceptance is claimed.

Four optional AVIF choices for the first photo are re-encoded directly from the exact original JPEG. The 360px and 720px versions use quality 55; 1080px and full-size versions use quality 65. Framing and dimensions remain. The original JPEGs, all four earlier AVIF files, every other photo and all thumbnail files remain unchanged.

| Width | Accepted AVIF | Candidate AVIF | Reduction |
| --- | ---: | ---: | ---: |
| 360 | 18,913 B | 10,234 B | 45.9% |
| 720 | 53,386 B | 28,713 B | 46.2% |
| 1080 | 93,159 B | 68,323 B | 26.7% |
| 1440 | 112,829 B | 95,981 B | 14.9% |

These are lossy alternatives. Actual phone and desktop crops were inspected; no pixel-identity claim is made. The 720px quality prototype first verified the exact accepted encoder output from its original intermediate JPEG, then tested direct original-photo resizes. Its first mistaken identical-input assumption refused before writing files. Initial 900px-height captures were obscured by the existing consent panel; unobscured 1600px-height captures support the quality review. In the complete device matrix, the retained desktop PNGs are the later no-JavaScript captures because the original capture name was reused; dynamic desktop behavior is independently covered in the matrix.

The compiled JavaScript differs only in four image-path literals. Eighteen whole-source checks permit five existing application paths and eight additions (four mirrored image pairs); the optional PHP helper changes only its four paths/hashes and manifest fingerprint, while the public renderer changes only the helper fingerprint. All rendering, styles, forms, booking, checkout, consent, attribution, event logic, original sources and all other images remain exact. The generator permits a one-time update only of three explicitly pinned previous metadata files; changed unknown inputs refuse before any file write. A complete repeated generation and production build reproduces all 2,771 application paths.

All frontend contracts, eight real PHP AVIF/thumbnail integrity and recovery tests, 85 performance checks, 51 style checks, 42 consent-font boundaries and fourteen actual consent-pipeline cases pass. The actual compiled browser matrix captures 26 views, including multiple densities, no JavaScript, unsupported AVIF, failed-first-AVIF JPEG recovery, disabled modern images and rolling old HTML/current JS. Independent comparison passes 351 checks with zero geometry delta. The first comparison observer mishandled absent gallery fields and empty no-JavaScript thumbnail arrays; its failed report remains. A first-thumbnail cache choice differs under rolling old HTML (old 360px AVIF versus the known 160px first-photo thumbnail). Only that exact same-photo source choice and the four declared AVIF substitutions are normalized. Text, links, styles, forms, all other photo choices and geometry remain strict. The valid comparison proof was written before a final stdout-only optional-field error; its summary was corrected without a browser reload or report overwrite.

The previous delivery's source `dec7c51` passes all four normal PR checks in [47498421271](https://github.com/pablo-dryfield/krawlthroughkrakow-wordpress/actions/runs/47498421271). Independent audit accounts for all 1,396 cases, 133 source hashes, two disjoint 698-case groups, 21 Linux platform skips and exact tree `b311d35422d8a317df29243e63ad3c12095c628f`. This new image candidate still requires its own normal source workflow. The earlier invalid remote asset cohort remains a separate unresolved intermittent-delivery observation; no security/account change or repeated purge was used to recover it.

Native staging publication, exact file/state/recovery/cache witnesses, actual HTTP/MIME/render/provider checks and repeated matched native measurements remain. Expected scope is nine hosting targets (four new image files and five existing dependencies), retaining all original files. No API payload, cache rule, production, real-message/order, D08, retained recovery or owner-discarded change is authorized by this candidate.

Private evidence under `C:/Users/pjcam/.codex/tmp/ktk-site-speed-seo-20261204`: `pubcrawl-first-photo-local/SOURCE-AND-FIXTURES.json`, `pubcrawl-first-photo-local/browser/REPORT-CORRECTED.json` and original failed observer report, four PNGs alongside them, `PRODUCT-FIRST-PHOTO-BUILD-REPRODUCIBLE.json`, `pubcrawl-hero-quality-prototype/REPORT.json`, its qualified browser captures and `PUBCRAWL-THUMBNAILS-SOURCE-CI-INDEPENDENT.json`.
