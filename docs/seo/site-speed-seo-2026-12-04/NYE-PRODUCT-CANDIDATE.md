# NYE product candidate — preparation only

Branch `codex/staging-api-bootstrap-20261205` starts at main `13465be6` in the retained product-speed worktree. The accepted staging application remains `756d0903` with client `8e711f625d6a`. No new candidate is installed, uploaded, purged, accepted or counted here.

The current 14 NYE photos are captured from their exact public URLs. Byte counts match the native discovery report; hashes, formats, display dimensions and originals are retained privately. The first capture stopped because Pillow's static JPEG object lacks `n_frames`; the corrected continuation reuses the already downloaded bytes and API, preserves failed evidence and fetches only missing originals.

The local sizing/encoding prototype produces 128 derivatives. It applies orientation-normalized resizing without crop or upscale, preserves available ICC/remaining EXIF metadata and keeps all originals. A 35 dB decoded RGB PSNR floor is retained. WebP uses lossless encoding when its lossy chroma limit cannot meet the floor; original-format derivatives larger than the full original are omitted. The initial quality refusal remains. All 14 reference/AVIF thumbnail pairs and the 720-pixel cover pair have been visually inspected; content and composition remain. The 240-pixel AVIF set totals 170,684 bytes; the 720-pixel cover is 68,421 bytes. These are asset statistics, not page-speed results. Some full-width AVIF alternatives exceed the original file size and must not be blindly preferred for every role.

Implementation still required:

- Add one optional, source-bound media registry and shared browser resolver so the initial HTML and interactive gallery choose matching candidates. Retain original URLs and safe failure fallback; do not make a per-product JavaScript data bundle or change photo order, copy, booking or attribution.
- Reuse reviewed font/empty-integration improvements only where current NYE dependencies prove equivalent. Preserve unknown contexts and original fallbacks. Do not extend media/iframe filtering without checking NYE's actual content.
- Verify local source inverses, candidate sizes/quality, ordinary and no-JavaScript layouts, all gallery selections/failures, keyboard/contact/date/add-on/attribution behavior and full provider states with all external writes blocked.
- Prepare a bounded backed-up staging transaction, fresh full state/file/receipt witnesses and only necessary existing staging invalidations. Keep production, Wordfence, legitimate cookies, expiry, provider/accounts, forms, functional consent, D08, retained recovery and discarded decisions intact.
- Run a fresh quiet matched baseline and after cohort with the original criteria and all slow/failing samples retained. Update both roadmaps and the combined report only after verified delivery, then close one consolidated normal PR/main workflow.

The Pub Crawl cold-response/strict relative/slow-visit gaps stay open. OPcache activation needs actual environment scope and rollback review; it is not an implemented candidate. No production or shared hosting/account change is inferred from this preparation.

Private preparation: `resume-20261205/nye-product-study/CAPTURE-V2.json`, `VARIANTS-V2.json`, `VARIANT-QUALITY-ANNOTATION.json` and `quality-review/`. The public discovery and limits are in [the API/NYE diagnostic](API-BOOTSTRAP-AND-NYE-DISCOVERY.md). Both roadmaps remain revision 215, with no new delivery count or route acceptance.
