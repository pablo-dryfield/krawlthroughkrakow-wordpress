# KTK: every non-blog page, production versus staging

Open **[report.html](report.html)** in Chrome or Edge. It is a self-contained offline report with every screenshot embedded. Use the page selector, change-type filter, search, expandable findings and image enlargement. The [ZIP](non-blog-comparison.zip) contains the same report, this scope note, the [evidence summary](evidence-summary.json) and [complete route CSV](page-inventory.csv).

The report is approximately 111.7 MB because it contains 344 original screenshots for the full site scope. Images are loaded locally as sections enter view; no internet is needed to view them. Internet is only needed when following live production/staging links. The generated HTML/ZIP are retained locally rather than committed as oversized Git blobs; their exact hashes and smaller verification/index records are committed on the existing review branch.

## Coverage

All 78 public routes from the fresh production Page/Project APIs, all current public sitemap feeds, the 24-product public catalogue and bounded internal-link discovery are accounted for: 20 main content pages, 24 custom product pages, the custom catalogue, 27 legacy-store surfaces and six non-blog aliases. Production and staging catalogues match at capture. The already-reviewed homepage and all 97 reverted blog article/listing/archive/alias routes are excluded. The non-blog nightlife hub remains included. Slash, anchor and query variants are grouped with their page; drafts, private records and arbitrary session/query states are not claimed as independently inventoried public pages.

There are 345 assessed change groups, including 98 changed/added prose slots, 1,964 marked screenshot panels and 344 distinct embedded originals: 288 base desktop/phone captures, 48 real open-FAQ states and eight shared menu/no-JavaScript/short-screen states. Every finding includes its reason, pros, trade-offs, impact of keeping production, assessment, marked before/after evidence and source context. Exact wording, all paragraphs/headings in changed slots, full rendered-text differences, heading/link/image/head ledgers and full-page originals make the grouping inspectable. Metadata-only findings clearly use screenshots as context, not visual proof.

## Important distinctions

- Facts/offer rules, optional brand wording, functional fixes and environment-specific differences are separated. Retaining good semantic/SEO structure does not require every cautious sentence or removal of a price cue.
- The captured public Pub Crawl base price is still 120 PLN; hiding it on How to Join is discussed as a presentation/maintenance choice. The captured old 89 zł FAQ CTA and unconfirmed package promises are different kinds of issue.
- Current unchanged wording is reported as unchanged, including the observed NYE/Other Tours/directory/Gallery material. Earlier deployment history is not substituted for a visible difference today.
- Six aliases have real HTTP status/Location evidence and destination screenshots explicitly labelled context. The obsolete Bottomless Brunch link is a production404 and a staging redirect to its mapped current product.
- Code-owned page structure, phone reading, native fallbacks, labels/status handling, direct links and initial public storefront HTML are evaluated separately from tone and visual preference. Local source references are embedded and bound to commit `78c2dbfedfa31836750d3d835678fc7802686eb1`; no link points to an unpublished GitHub object.

## Read-only and capture boundaries

No production/staging application, account/consent setting, form routing, order, payment, message, cache configuration or recovery data is changed. No helper, FTP/SSH connection, deployment, purge, source push, PR or CI dispatch is used. Ordinary public GETs can naturally warm existing caches; no explicit cache operation is performed. All 2,480 tracked application files remain exact.

Fresh disposable browser contexts use GET/HEAD-only guards, reject optional consent when the normal control is offered, and block telemetry/non-read requests and external media frames in both environments. A blank provider frame is therefore a capture condition, not proof of a permanently broken live service. These screenshots do not establish fully granted provider behavior, delivery receipt, spoken screen-reader output or conversion/field-speed results.

The custom storefront is observed in its initial unfilled state, without selecting a date or creating a cart. Legacy Ecwid surfaces are observed as server-rendered/no-JavaScript views, with purchasing scripts disabled. Cart/checkout/success, private recovery/account states and real enquiry outcomes are explicitly accounted for as protected workflows, without inventing transaction data or reusing consumed send approvals. Production/D08 and the owner’s closed/discarded decisions remain protected.

## Verification

The finished report passes 125 browser checks at 1440/768/390px: all 78 route filters, search/category combinations, expansion/collapse, real local JPEG decoding, marked-image enlargement/Escape, phone evidence, index links, responsive fit, zero uncaught errors and zero external asset requests. Source/coverage integrity passes 3,002 checks: every changed prose slot covered once, all marks bounded to their original screenshots, all 344 original image hashes, 70 Git-bound source files, 25 matching public staging CSS/JS sources and all 2,480 unchanged application files.

The first scripting-disabled legacy capture was interrupted when its in-page timer wait did not finish. Its successor uses the controlling process as its clock. The first FAQ observer blocked the existing local Meta helper and produced four observer-induced errors; the accepted successor retains that helper and blocks only collection destinations, passing all 48 open states with zero browser errors. Original attempts/parse/preparation failures remain retained privately; no website fix or recapture to hide a website change is claimed.

This is a comparison artifact, not a new website delivery or whole-plan completion. Both operational roadmaps retain revision 158 and 93 verified staging website deliveries / 97 records. Current opening/availability of every venue, legal compliance, external-provider receipt and transaction outcomes are not newly certified by restoring or comparing text.

Private captures, raw first-party responses, source analysis, provenance and complete QA remain under `C:/Users/pjcam/.codex/tmp/ktk-nonblog-comparison-20261129/`. The shareable package contains public presentation evidence and source excerpts, with no credentials, authenticated session or submitted customer data.
