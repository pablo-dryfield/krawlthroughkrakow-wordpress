> **Later update, 3 December:** The owner has now uploaded all five photos. All 24 offers have images; targeted native/edge cache corrections and normal-page SEO readback pass. The earlier pending-photo notes below are historical. See [verified owner-upload acceptance](UPLOADED-PHOTOS-VERIFIED.md). PR163 and its main checks are also complete.

# Search Console follow-up and offer-media review — 3 December 2026

The owner authorizes the recommended monitoring and offer-enrichment follow-up. The preceding discovery/redirect delivery is already closed by merged PR162 / main330caf4 and all four required PR/main checks. Its deployment, purge and sitemap submission are not repeated.

## Verified monitoring

- The live read-only baseline captures six URL inspections, all preferred sitemap resources/children, independent current/previous 28-day search aggregates and seven public HEAD controls. Configuration checks pass. See [sanitized baseline](baseline.md).
- Google has processed the three preferred sitemap files with zero errors/warnings. The new XML routes return XML/200, Home/Jobs targets return200, and the two owner-confirmed legacy routes return their correct301 destinations.
- The latest returned final traffic date is **1 December**, before today's delivery. 4 November–1 December:873 clicks, 47,642 impressions, 1.83% CTR, 9.73 average position. Previous 28 days: 972 clicks, 44,791 impressions, 2.17% CTR, 9.24 position. These are observational rolling periods, not gains attributed to this release.
- Two one-time Windows tasks are registered for **10 and 17 December 2026 at 09:00 Europe/Warsaw** (08:00 UTC), under the existing interactive user at least privilege. No wake, elevated run, password storage, messages, indexing requests or settings changes. A harmless scheduled integrity/output self-check completes with result 0, then only its own task is unregistered; its receipt remains.
- Each task verifies the frozen collector/runner hashes, uses the existing live Google connection through the verified read-only connector, and retains unique sanitized JSON/HTML captures. Maximum runtime 10 minutes; no automatic retry after a failed capture. See [verified schedule](monitoring-schedule.md).
- The computer must be on, signed in and online. StartWhenAvailable permits a delayed run, recorded with its actual capture time and original scheduled time. Future runs are **not yet verified**, and no alert/inbox receipt is claimed.

Private installed runner/captures: `C:/Users/pjcam/.ktk/search-console-monitor-20261203/`. The private runner reads the existing DPAPI-independent OmniLodge Google connection in memory; no token, ciphertext, encryption key or connector credential is included in this repository. Do not copy its runtime configuration into GitHub secrets or account settings.

The maintained [collector](../../../tools/search-console-followup.cjs) allows only sitemap GETs, Search Analytics queries, six fixed URL inspections and fixed public HEAD controls. Pacific dates avoid the previous Warsaw-midnight reporting error. Aggregate queries have no query/page dimension and are not sums of truncated rows. Missing data stays missing; deprecated sitemap indexed counters are not treated as Page indexing totals. Tracking/referrer URLs are excluded from inspection evidence. The offline contracts cover dates, mutation refusal, true aggregate requests, empty data, sanitation, escaped HTML and capture overwrite refusal.

The API does not expose full account-wide Pages totals, Manual Actions/Security issues, Crawl stats Host status or field Core Web Vitals. The automated follow-up does not replace those native reports. Google reporting lag, recrawling, seasonality and overlapping rolling periods prevent a causal SEO claim. [Official reporting contract](https://developers.google.com/webmaster-tools/v1/searchanalytics/query).

## Offer photos and reviews

The public catalogue still contains 24 offers and five without images. Two existing KTK marketing images are verified byte-for-byte against their current public URL and their exact activity heading on the Stag/Hen pages:

| Offer | Existing source | Current disposition |
| --- | --- | --- |
| 44 Polish Vodka Tasting|Tasting glasses being filled; Stag/Hen Vodka Tasting gallery|Prepared only; not saved to the product.|
| 36 Strip Club|Empty pink/purple club interior; Stag Strip Club gallery|Prepared only; not saved to the product.|
| 42 Airport Transfer|The available Hummer gallery represents a different package.|Owner confirms no suitable source currently available.|
| 45 Beauty & the Beast Stag|No established matching image.|Owner confirms no suitable source currently available.|
| 39 Kidnapping Stag Prank|No established matching image.|Owner confirms no suitable source currently available.|

See [candidate URLs, alt text and exact hashes](photo-candidates.md). The two candidate images are already visually inspected. They are preparation, not a certified current supplier/package audit. No generic event image or Hummer photo is assigned to another offer.

After the owner opens OmniLodge Products, Computer Use can read the correct authenticated URL and product IDs. Input nevertheless fails with `coordinate input geometry is unavailable`; the documented raise/reselection recovery fails with `no cached app state is available for Chrome`. No edit dialog, upload or Save is reached, and no product/account write occurs. Both media updates remain pending working UI access. The shared OmniLodge product catalogue feeds staging and production; these are not staging-isolated product variables.

Live schema-only reads confirm `reviews` and `review_archive` have no product/booking relation. The old Vodka Tasting response sheet's header describes bookings, not review submissions; no customer rows are read. The owner confirms product-specific review sources are currently unavailable. No aggregate rating or product association is invented, and no customer contact/import/solicitation occurs. Google requires item-specific visible reviews and prohibits aggregating ratings from other websites: [review guidelines](https://developers.google.com/search/docs/appearance/structured-data/review-snippet).

The combined private report retains every preceding chapter exactly and adds the monitoring/candidate section. Working evidence and report: `C:/Users/pjcam/.codex/tmp/ktk-offer-enrichment-20261203/`.

Both roadmaps record this recurring-work checkpoint without increasing website delivery/release counts or changing the 40 original ticket states/criteria or eight historical completed batches. Production/D08, live commerce/forms/consent behavior, retained recovery data and owner-discarded checks remain protected. No hosting write, cache purge, real form submission, email, order or provider-setting change occurs. Source tests/normal PR checks close only this maintained collector and documentation; they cannot complete the blocked media updates or future monitoring dates.
