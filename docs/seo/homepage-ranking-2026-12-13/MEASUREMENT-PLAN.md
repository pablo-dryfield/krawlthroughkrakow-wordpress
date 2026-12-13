# Homepage ranking and click observation

Production launch: **13 December 2026, 15:29:15 Warsaw** (14:29:15 UTC), independently verified at15:35:13. See the [production receipt](PRODUCTION-DELIVERY.md) for source and payload hashes. Staging remains noindex; only the separately verified production launch starts this observation window.

## Fixed baseline

- Primary historical comparison: 23–29 November versus 5–11 December 2026, each containing every weekday once.
- Retain the 19–29 November versus 1–11 December sensitivity comparison and every returned query/country/device row.
- Latest finalized date at collection: 11 December. Exclude 12–13 December from final-period claims.
- The homepage is indexed with matching declared/Google canonical. URL inspection's latest recorded crawl was 4 December 2026; it does not prove that Google has processed later changes.

## Post-launch observation

The same-day pre-launch Search Console export was captured at12:51 UTC, before publishing. Retain all original exports and the latest-finalized-date qualification from that capture; it is not post-launch evidence. Source commit is `cdf6104b2febbd386d7dc13a953fb0a921dac40c`; exact metadata/link payload identities and launch time are in the production receipt. Record any subsequent material change and refresh complete finalized comparable periods at each review.

Review complete finalized seven-day windows weekly. Compare at four weeks and six weeks after launch using equal-duration windows with the same weekday composition where possible. The four-week date is **10 January 2027** and the six-week date is **24 January 2027**; use only the complete finalized dates available when each review is performed. This document creates no new scheduled task or indexing request; the existing read-only Search Console monitoring remains separate.

Track these main commercial queries individually: `krakow pub crawl`, `pub crawl krakow`, `krakow bar crawl`, `bar crawl krakow`, and branded `krawl through krakow`. Keep broad nightlife queries separate from booking intent. Report all observed countries; show Poland/UK and mobile/desktop separately when sample sizes support it, while retaining small/unmatched cohorts.

For each window retain homepage aggregate clicks, impressions, CTR and impression-weighted average position; query and page breakdowns; matched query/country/device estimates with coverage; newly observed and lost cohorts; and the latest recorded crawl/canonical. Use unsegmented homepage API totals for overall traffic, not the sum of privacy-limited query rows. Different pages can have impressions in the same search; do not call their summed share a unique-user share.

Existing Ads/booking attribution remains unchanged. Organic bookings may be summarized only where the current data supports that attribution; do not equate all bookings with organic search conversions or alter tracking to make this comparison.

## Decision rule

Look for sustained improvements in the commercial-query cohorts and organic clicks across multiple complete weeks, with no indexing/canonical regression. More impressions alone, one good day, a Lighthouse score or a custom matched subset is insufficient. Report mixed or negative results honestly. Avoid changing the title repeatedly during the observation window.

This is an observational business assessment, not an experiment proving causation. Account for search demand, geography, device mix, holiday seasonality, competitors and other releases. Four to six weeks is a planned review interval, not a promise of results or Google's processing deadline. If the sample remains small, state that instead of manufacturing statistical confidence.

Definitions and limits: [Google Search Console metrics](https://support.google.com/webmasters/answer/7042828?hl=en), [Search Analytics API](https://developers.google.com/webmaster-tools/v1/searchanalytics/query).
