# Tracking startup and consent follow-up — 2 December 2026

Status: local candidate under verification. No delivery is counted until staging, normal-cache and independent state checks pass. Both roadmaps remain revision167 for now.

The owner authorised the persistent follow-up goal: audit Google's gateway, health request and fallback, fix the Meta SDK initialization/withdrawal race, implement feasible performance improvements locally and on staging, compare startup and interactions, obtain a physical-phone review, update the combined HTML report and roadmaps, and close one consolidated PR with CI. Production, zone-wide provider/account settings, commerce/Ecwid, real forms/messages/orders, retained recovery data, D08 and closed decisions stay protected.

## Findings and candidate

- The authenticated, read-only Cloudflare configuration has gateway `/9z78`, measurement ID `AW-956184209`, and enabled=true. Native HTML still injects it at the start of the head. No provider setting is changed. Cloudflare documents zone-wide injection and no independent subdomain switch; origin WordPress output cannot move an injection that Cloudflare adds afterwards. Further gateway scheduling needs a supported provider architecture outside this release's account-setting boundary.
- The `gtg_health=1` response is 216 decoded bytes. It is not a second full Google library and is retained.
- A controlled 2.8-second gateway response causes the old two-second timer to download both full libraries: 395,431 compressed script bytes. A five-second grace uses one, 202,158 bytes, with the same queued consent/configuration and one denied-mode Ads page-view request. This is a conditional library-transfer saving, not a whole-page or universal speed claim.
- The direct fallback can otherwise suppress itself when Google's first-party marker still names the failed gateway. Recovery now clears only this page's matching ID, preserving every other ID. Explicit/previously recorded same-origin errors recover promptly where supported; an unreported stall or missing registration retains a five-second fallback. Older browsers without resource responseStatus use that bounded timer. A very late gateway can still require both downloads; that trade-off is retained honestly.
- Meta's pending queue previously put withdrawal behind initialization/PageView. While the SDK is pending, the latest effective consent command now precedes those unchanged commands. It removes only superseded consent commands, preserving non-consent identity, order and payload. The loaded SDK receives its ordinary consent API calls. The known standalone and grouped storefront initializer bodies stay exact. Existing cookies are not retroactively erased; this prevents late initialization after withdrawal.

The first Meta prototype put revoke then grant at the queue front. Real-SDK tests rejected it because a revoke pauses replay before the queued grant. The corrected single-latest-decision prototype passes normal grant/regrant as well as withdrawal. Initial headless-UA tests also could not certify tracking fires: Meta's bot filtering suppressed them. The qualified matrix uses a normal browser UA, requires the actual PageView, and still terminates every event locally. Initial Google observer/time-out failures and the failed recovery controls remain retained evidence.

## Local evidence so far

Private evidence: `C:/Users/pjcam/.codex/tmp/ktk-tracking-startup-20261202/`.

- `META-MATRIX-v3.json`: 52 browser scenarios, standalone/grouped, current frozen Meta SDK and configuration. Normal/saved grant and regrant each produce one PageView with the same ID/page. Withdrawal during SDK download prevents the late cookie and PageView. Denied calls, measurement-only, GPC, US opt-out, helper withdrawal and SDK failure retain their boundaries.
- `GOOGLE-STARTUP-v3.json`: 16 original/candidate cases: normal, 2.8-second/6.2-second gateway, early/late error, stall, empty library and absent gateway. The candidate initializes in all eight, preserves queued consent/configuration and one `G100` page view. The original direct recovery controls fail to initialize; those failures are not hidden.
- `SCOPE-PROOF.json`: four application files only. Both tested prototypes minify exactly to the actual candidate. All other application files, visible wording, CSS, images, forms, booking payloads, consent UI/defaults/notice and receipt client/schema remain exact.
- `CHECKS.json`: pinned bundle/manifest, 57 Node contracts, 36 PHP transforms, 30 receipt checks, 105 storefront ordering checks, canonical 116-page build, homepage integration, 1,827 content-renderer checks and 94 code-owned form checks pass. All collection, SMTP/Gmail, explicit form and order traffic is local or blocked.

`META-MOBILE-MATRIX.json` adds twenty normal mobile-UA scenarios with the complete, freshly fetched configuration. Its normal/saved/re-grant PageViews match, and withdrawal prevents the late cookie/event in both initializer shapes. The mobile SDK requests an additional `im=1` configuration URL. Six initial marketing startup samples and the first trusted-input set lacked that response; they remain as excluded explorations. The corrected sets require no missing SDK resources. A subsequent read-only refresh finds only an added disabled Shopify diagnostic flag in the earlier desktop configuration; both current configuration responses match. A sampled provider `SmartSetup` error report contains invalid account-provided CSS selectors. Its blocked telemetry remains recorded separately from missing static dependencies; PageView tests pass. No provider/account correction is authorised or made.

## Controlled comparisons

`METRICS.json` retains all samples and machine benchmark indices. Twelve fresh-visitor samples and six complete marketing-state samples alternate original/candidate order, with fresh browsers and fixed native documents/static resources. Lighthouse's saved-choice profile uses its warmup and measurement navigations; it is not compared directly with the fresh-choice profile. All collections terminate locally.

| Median of three samples | Original LCP | Candidate LCP | Original TBT | Candidate TBT |
| --- | ---: | ---: | ---: | ---: |
| Home, fresh choice | 6.038 s | 6.046 s | 246 ms | 251 ms |
| How to Join, fresh choice | 1.810 s | 1.813 s | 243.1 ms | 229.0 ms |
| Home, saved marketing | 6.031 s | 6.019 s | 495.5 ms | 512.5 ms |

Normal startup is essentially unchanged. The third complete marketing candidate overlaps an unexpectedly broad read-only source search; its slower sample and lower machine benchmark remain included. The new safeguards add approximately 525 compressed bytes in the fresh controls. This does not certify a universal loading improvement.

`INTERACTIONS-v2.json` contains three alternating pairs using trusted input, a mobile viewport and four-times CPU slowdown. The SDK response is deliberately held until after withdrawing marketing consent. Meta script transfer falls from 344,463 to 117,921 compressed bytes, decoded scripts from 1,210,394 to 444,437 bytes, and median script execution from 679.445 to 369.586 ms. These are conditional avoided-initialization savings. The median largest observed event duration stays 176 ms in both versions; it is not field or physical-phone INP. Menu, dialog closure, latest denied choice, button labels and nine mobile navigation options pass. Complete provider dependencies are verified, and every event is terminated locally.

A new stage-only transaction, normal-cache verification, physical-phone review, report/roadmap delivery entry and consolidated PR/CI closure are pending. The HTTP inventory includes the original 124 CMP routes plus the approved homepage alias, 125 total. A laboratory result does not certify physical-phone INP, rankings, conversions, legal compliance or D01 completion.

Primary references: [Meta consent API](https://developers.facebook.com/documentation/meta-pixel/implementation/gdpr), [Cloudflare gateway scope](https://developers.cloudflare.com/google-tag-gateway/). Marker behaviour is an inference from the inspected current SDK, confirmed by the retained controlled recovery tests; it is not a new account configuration.
