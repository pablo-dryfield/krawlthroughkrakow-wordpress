# Pub Crawl hero encoder refinement — local candidate

Status: local candidate verified; guarded staging delivery remains. This is not a staging delivery, route acceptance or new timing result. Both roadmaps remain revision204:125 staging deliveries, ten production releases and138 records. The combined report remains the verified delivery125 report.

The proposed change retains the exact original first photo, framing, dimensions, Lanczos resizing,4:4:4 colour sampling and all original/prior files. A slower AVIF encoder preset permits smaller choices without lowering global RGB PSNR against the exact original resize. These are lossy images; the metric does not establish pixel identity or universal visual quality. Two full-frame side-by-side sheets were inspected; actual compiled phone/desktop and recovery checks remain required.

| Width | Current bytes | Candidate bytes | Reduction |
| --- | ---: | ---: | ---: |
|360|10,234|8,918|12.9%|
|720|28,713|27,797|3.2%|
|1080|68,323|61,054|10.6%|
|1440|95,981|90,481|5.7%|

A browser normally selects one source. The15,001-byte reduction across all four files is not a page-load saving; the usual720px mobile choice saves916 bytes. The encoding toolchain remains Pillow12.3.0/libavif1.4.2, single-threaded; only this first photo uses speed2 and reviewed quality50/55/62/62. The other20 AVIF choices, thumbnails, original JPEG/WebP fallbacks, styles, application behaviour and protected boundaries remain.

## Completed private startup experiments

None of these experiments is installed or claimed as a website improvement:

- Preact11.3.0 compatibility build reduced locally Brotli-compressed client size by42,980 bytes and passed186 checks/14 layout/keyboard/no-JS views plus16 full-provider consent/event states. The reference cart fixture passed20 checks; the prototype completed14 and then failed the desktop stale-Undo warning at the original30-second deadline. Later desktop cases are incomplete. This observation does not establish lost selections, but required behaviour parity is absent. The candidate is rejected. Six private4x-CPU samples show lower median sampled app CPU260.027→212.530ms but worse overall observed long-task blocking575→688ms; these are not Lighthouse/field INP acceptance.
- The existing React renderer with synchronous parsed country-option markup retained all246 observed choices and passed186 checks/14 paired views. Six private profiles show sampled app medians267.994→249.119ms, but overall blocking644→670ms; all three blocking pairs worsen. It is not promoted, and no full cart/security/native timing acceptance is claimed.
- Conservative Terser5.51.4 recompression saved only2,538 Brotli bytes at three passes. It remains a private size study without semantic or timing acceptance; the current compiler remains.
- Six fresh counterbalanced actual-DevTools mobile samples tested holding the same Google SDK request until the first AVIF response or150ms. Independent90-check verification accounts for all six current451,887-byte JavaScript200/MIME responses, AVIF200 responses, SDK initialization, HIT documents and zero forwarded writes. Control versus held medians: LCP2,527.485→2,512.690ms, blocking802.386→849.331ms, score77→76, CLS0→0. The14.795ms LCP difference is small, blocking/third-pair LCP worsen, and all slower samples/benchmarks remain. No loader, gateway or account change is justified. These DevTools-throttled diagnostics remain separate from the simulated CI cohorts.

Private evidence: `PUBCRAWL-STARTUP-EXPERIMENTS-REVIEW.json`, `PUBCRAWL-GOOGLE-HOLD150-INDEPENDENT.json`, the raw prototype directories and `pubcrawl-avif-efficiency-prototype/REPORT.json` under `C:/Users/pjcam/.codex/tmp/ktk-site-speed-seo-20261204`. Initial private source-match/observer preparation failures remain. Raw provider captions inherited earlier hosted-client wording; the independent review pins the actual current captured HTML/local script substitutions and preserves all raw rows. No experimental framework/font/option/minifier payload is included in this candidate.

## Preceding source checks and remaining verification

Delivery125's exact source9b94925362a02ba979498502adcf7e07bb2823f0/tree8321f3ad7b1fe6033137bf15f125d5be3420e5d9 passes all four normal jobs in [run47510990604](https://github.com/pablo-dryfield/krawlthroughkrakow-wordpress/actions/runs/47510990604). The independent audit discovers/accounts for1,396 cases,133 source hashes and two disjoint698-case groups, including the complete production HTTP/rollback protocol at its supported scope. It does not certify this new candidate. PR174 remains open; main CI follows only after eventual merge.

The candidate passes18 complete-source/PHP projection checks,188 frontend cases,12 existing Python image/dependency/recovery cases,85 performance/51 initial-style/42 consent-font/14 actual consent pipeline checks, a2,779-path complete second default image-generation/client rebuild,351 compiled browser checks/26 views and16 full-provider states. Every main JSX/CSS/font/booking/consent/attribution/event byte is exact; only four compiled image path literals change. Four actual phone/desktop gallery crops were inspected. The measured geometry delta is0.

The first browser report retains comparison-only errors: undefined gallery values were passed to a string normalizer, and one rolling old-HTML/new-client first-thumbnail chose the unchanged160px source instead of the prior cached360px AVIF. The independent correction reuses all26 completed rows without another browser load or source/deadline/tolerance change. Only390px/DPR1/old-config first-thumbnail currentSrc permits the exact old/new360 AVIF or unchanged160 thumbnail; all other srcsets/sources/text/styles/forms/geometry remain strict. The raw report and both source choices remain. An npm reporter flag warning did not filter the suite; all188 cases ran successfully.

Guarded staging transaction and native HTTP/visual/lab/final-state verification remain. No deployment, purge, new delivery count, fresh whole-page speed claim or production change is made by this note. Stay on Pub Crawl; fully accepted0/143. Production, protected commerce/forms/functional consent/attribution, real-message/order boundaries,D08, original criteria/batches, recovery data and owner-discarded decisions remain protected. Smart Tiered Cache stays off/unapproved.
