Status: [Staging trial and rollback delivery127](AVIF-HINT-TRIAL-DELIVERY.md) is verified; hint rejected. The following candidate/prepared-rollback notes retain their earlier capture-time scopes.

# Measured AVIF hint trial rejected; staging rollback prepared

Local/CI cohorts each pass12 native loads/112 independent values. CI mobile91/LCP2.755s/TBT255ms versus preceding95/2.727s/129.8ms on a faster benchmark; local81/3.774s/351ms versus80/3.815s/349.8ms. Desktop CI remains100 but local becomes99/.869s/7ms versus100/.815s/1ms. All samples/benchmarks remain; no reproducible overall gain. Native image discovery is already early; the new hint provides only small timing differences. Remove the two additions and restore all2779 application paths exactly to e706/installed998a. Rejected trial tests remain in commit68f8a003 and private evidence, while active CI/pipeline tests return to the accepted baseline. No loader, dependency, design or business change. Bounded fresh staging rollback/readback/cache/function verification remains; counters stay205/126 until complete.

## Original candidate and pre-deployment proof

# Pub Crawl responsive AVIF hint candidate

This staging-only candidate adds one early responsive image hint for the exact first AVIF source already displayed on Pub Crawl. The link uses the gallery's guarded `srcset`/`sizes`, `type=image/avif` and no fallback `href`. It appears after charset, before product font preloads. Production, queries, admin/logged-in contexts, other products and failed optional dependency checks retain their current metadata. The previous JPEG-hint rejection remains recorded; this is a separate AVIF-specific experiment.

Only two existing PHP application files change: one new public-content method and one guarded metadata call. Whole-file inverse checks preserve all prior code outside those additions. Client JavaScript, assets, CSS, typography, imagery, pricing, booking/checkout, forms, functional consent and attribution remain exact. No provider, cache-rule or account change is part of this candidate.

The private prototype passes 35 direct PHP checks, 17 paired metadata contexts, 17 actual renderer/outer-consent checks, three damaged dependencies, 437 browser checks across 26 paired views and 16 full-provider states. Geometry delta is zero; supported views share one full image request between hint and gallery, and unsupported AVIF makes no AVIF request. The synthetic document is uncompressed; these are functionality checks, not native timing acceptance.

Committed regression coverage exercises the actual metadata hook, missing parser, precise responsive attributes and real outer consent pipeline without real requests or writes. Initial test-fixture failures (missing catalogue class and a PHP global query-name collision) were corrected in the fixtures; application behavior was unchanged. An implementation guard refused a whitespace mismatch before any source write; a later workflow-indent guard stopped after copying the already validated application/test changes. The workflow was patched explicitly; no hosting operation occurred.

Next: bounded two-file staging transaction with originals retained, four existing Pub Crawl native cache indexes and eight exact HTML/device objects refreshed once. No asset/API/global/production purge. Verify native HTML/SEO/functionality, then matched Home/Pub Crawl mobile and desktop cohorts. Retain or revert based on measured results; no score or timing improvement is assumed.

Both roadmaps remain revision205, 126 verified staging deliveries, ten production releases and 139 records; fully accepted routes remain 0/143. Normal source CI47516272283 for preceding e706e638 passes all four normal jobs, independently accounting for 1,396 cases and 133 source hashes; its 2,779-path application subtree equals installed998a1a31. PR174 remains open. Production, real-message/order boundaries, D08, retained recovery data, original criteria/batches and owner-discarded decisions remain protected. Smart Tiered Cache stays off/unapproved.

Private evidence: `C:/Users/pjcam/.codex/tmp/ktk-site-speed-seo-20261204/pubcrawl-avif-preload-prototype/PROTOTYPE-CLOSED.json` and `PUBCRAWL-ENCODER-REFINEMENT-SOURCE-CLOSURE.json`.
