# Booking receipts, recommendations and recovery links

The paid receipt shows a scannable barcode for each confirmed booking and the assigned meeting instructions and photo when available. Recommendations can vary with guest count and exclude activities already booked. A discount may cover the whole store or selected activities. The receipt still works when recommendations are unavailable.

The email choice covers recommendations for one booking. It is separate from permission to measure clicks. Navigation and recommendation events respect the Measurement choice. A recovery link carries the reminder type separately from the original acquisition campaign.

## Website verification

| Environment | Verified | Files delivered | New files included | Files checked | HTTP checks | Replay scenarios |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Staging | 2026-12-21 | 30 | 5 | 2,899 | 4,032 | 15 |
| Production | 2026-12-21 | 23 | 5 | 2,872 | 4,032 | 15 |

**Staging** · Source `6923ae16`. The independent readback matched the planned files and all 2,869 untouched originals. The selected database and receiver state, 10 earlier consent receipts and all 2,867 files in the other website environment matched their baselines. Four recovery archives passed integrity checks across 347 entries, including 286 original cache indexes. The edge refresh covered 2,288 exact cache objects in 25 accepted requests.

Across 2 HTTP passes, all 142 public pages retained the checked titles, canonical and robots values, heading and form counts. The legacy Store redirect stayed in place. The final pass returned 142 cache hits on those pages. The 4 checked JavaScript files matched their expected hashes. The browser replay used public HTML and scripts fetched after installation and decoded 7 barcode screenshots. A separate hosted navigation check passed 12 browser scenarios.

**Production** · Source `6923ae16`. The independent readback matched the planned files and all 2,849 untouched originals. The selected database and receiver state, 2,578 earlier consent receipts and all 2,899 files in the other website environment matched their baselines. Two recovery archives passed integrity checks across 102 entries, including 58 original cache indexes. The edge refresh covered 2,264 exact cache objects in 24 accepted requests.

Across 2 HTTP passes, all 142 public pages retained the checked titles, canonical and robots values, heading and form counts. The legacy Store redirect stayed in place. The final pass returned 142 cache hits on those pages. The 2 checked JavaScript files matched their expected hashes. The browser replay used public HTML and scripts fetched after installation and decoded 7 barcode screenshots. A separate hosted navigation check passed 12 browser scenarios.

## Checks that needed a second look

The first staging update exposed a stale consent script checksum. The homepage used its fallback styles until two generated files were refreshed. All other manifest inputs, fonts and styles stayed identical. Six clean homepage reads across desktop, phone and tablet verified the restored inline styles, minified assets and updated notice. The production loader is separate and stayed unchanged.

Cloudflare declined the ninth staging request with HTTP 429. The next run resumed at that request with slower pacing. The counts above include successful requests only. On staging, one Windows browser class disappeared from the Store page. Both versions still rendered 24 activities. The comparison accepted only that exact class difference on the Store and kept the original failure.

Before release, the second page of the DPBowman author archive returned a cached fallback cookie notice. Both post-release checks required the standard consent panel and verified the original page metadata.

## What the tests establish

The browser checks used real storefront code with synthetic customers and mocked API responses. They covered single and multiple bookings, a pending payment, guest ranges, storewide and selected discounts, no discount, unavailable recommendations, menu clicks, rejection and withdrawal. Three recovery scenarios checked the first reminder, a versioned follow-up and a rejected Measurement choice.

The replay isolated the menu, consent controls and storefront. No real payment, email, analytics submission or customer order was part of these browser checks. The website checks do not establish activation of automatic follow-ups, successful customer delivery, conversion gains, page speed or rankings.

## OmniLodge settings and verification

A separate read-only OmniLodge check on 2026-12-21 verified the deployed API and staff interface. The registered default for personal cart follow-ups was off, with no selected carts. The delivery log contained no personal follow-up entries at that check. No operator had saved the follow-up rules. Sending requires a saved operator. The read-only check cannot inspect server environment variables.

The Recommended group on the success page starts with Food Tour Krakow, Shooting Range, Bottomless Brunch and Go-Karting. Both website endpoints returned the same four products as OmniLodge. Desktop and phone checks decoded the four catalogue photos and verified the activity titles and campaign links with a simulated booking. The confirmation email group and both discount selections started empty. Staff can configure each placement in **Settings > Products > Product groups**.

All six database migrations succeeded. The automatic verifier flagged direct SQL in each. A follow-up check verified the exact SQL warning counts, migration results and schema with no missing objects, mismatches or failed seeds. The first reminder remained enabled. The new personal follow-up stayed disabled. No audience was imported.

[Website source PR 216](https://github.com/pablo-dryfield/krawlthroughkrakow-wordpress/pull/216) passed after the homepage dependency correction. The two test partitions cover 1,496 cases and 145 inputs on both the PR and the merged tree. The 21 Linux skips cover Windows recovery, with separate Windows checks. [OmniLodge PR 329](https://github.com/pablo-dryfield/omni-lodge/pull/329) includes the earlier navigation work. The managed deployment reached terminal success. Each environment passed a five-action mobile journey. Replaying 12 navigation events per environment against the committed receiver and timeline with simulated storage produced no duplicates. The local UI suite passed all 1,660 tests in a serial run after an initial timeout. The standard backend run passed 5,184 tests with one skip. An earlier run had disabled workers and mail in a way that also suppressed three test mocks.

The original 40 workstreams, eight batches, D08, medical hold, owner exclusions and earlier speed assessments retain their existing scope.
