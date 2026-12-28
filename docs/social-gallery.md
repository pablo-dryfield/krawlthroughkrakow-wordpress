# OmniLodge-backed gallery

The isolated `ktk-social-gallery.php` MU plugin adds the live feed only to the exact production/staging `/gallery/` route. Unknown markup and missing dependencies retain the original page. Existing headings, photographs, navigation, metadata, commerce and forms are preserved. Gallery files are independent of the homepage and storefront bundles.

The browser reads `https://omni-lodge.com/api/public/social-feeds/krawl-through-krakow` with omitted credentials. The feed must be published and its exact website origin enabled in OmniLodge. Tokens are never present in website files, HTML or browser API responses. OmniLodge controls eligible items, page size, ordering, captions/dates, columns, shape and click actions. Revision-bound pagination handles provider updates with a refresh prompt rather than mixing revisions.

Before loading the feed or provider media, the gallery checks the existing Experience choice. The contextual button enables only Experience while preserving measurement, marketing, US choices and GPC through the existing consent API. Withdrawal aborts pending requests, removes media/iframes, stops video playback and restores the original first-party photographs. No change is made to the consent implementation or its independent choices.

Photos can open an accessible modal. Reels use the configured Instagram link, click-to-play video or official embed. No video autoplays or downloads merely to show a thumbnail. The current feed uses Instagram links for Reels. Media failures retain an Instagram destination. All captions and alternative text use text properties, and external media/post hosts are constrained. A temporary API outage retains native photos and a retry control.

## Verification

- `php tools/test-social-gallery.php`
- `python -m unittest tools.tests.test_social_gallery_release`
- `node tools/test-social-gallery-browser.mjs <fresh-private-evidence-directory>`

The browser harness uses synthetic media and the real consent runtime at 320/390/768/1440, plus video/embed cases. It verifies no pre-consent feed/media requests, independent purposes, plain-text captions, modal/keyboard behavior, withdrawal and fallback. It does not assert real customer tracking, payment behavior, public publication or provider availability.

## Publication

`tools/publish-social-gallery.ps1` loads the existing DPAPI-encrypted FTPS credential only into the child process. The publisher limits its payload to three owned files, backs up exact prior bytes, verifies staging before production, compares protected application/WordPress state and removes expiring authenticated probes. Only the Gallery page's native cache is refreshed. Failure restores only the known component bytes; unknown concurrent edits refuse rollback. Preserve reports and backups outside version control.

Example: `./tools/publish-social-gallery.ps1 --environment staging --publish --report <private-report-path>`, then the production dry run and production publish. Independently verify normal public URLs, content, responsive media and caches after publication. This does not submit Meta App Review.
