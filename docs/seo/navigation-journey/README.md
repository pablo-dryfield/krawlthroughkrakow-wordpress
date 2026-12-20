# Public navigation in Customer Journey

When a visitor enables Measurement and selects a public link, the website adds the click to the existing journey queue. The cart and booking timelines in [OmniLodge PR 327](https://github.com/pablo-dryfield/omni-lodge/pull/327) show the control, its position, the source page and the intended destination. A click records intent. It cannot confirm arrival, payment or a sale.

For example, the staging test opened the mobile menu on How to Join and selected About Us. The first event identifies the menu control on the current page. The second shows the mobile menu, source `/staging/about-us/how-to-join/` and target `/staging/about-us/`. The floating Book Now link retains `#book`. A Store click records the route before React updates the address. The homepage retains its existing `homepage_button_clicked` collector so each selection appears once.

## What is saved

The new `navigation_clicked` event shares the existing visit, sequence, timestamp and cart association. Public links use `action=link`. Menu controls use `open_menu`, `close_menu` or `toggle_submenu` without a destination. The client observes trusted interactions and never waits for a new network call. Visits without a qualifying cart do not generate a separate navigation feed. The normal queue limits still apply, including its 24-hour lifetime and 200-event cap.

The public page list comes from the website registry. OmniLodge verifies public pages and product slugs, updating the product list from the existing catalogue refresh. Query strings, arbitrary fragments, private routes, form interactions, external destinations and unknown label text are excluded from the new events. The storefront filters by environment and explicit Measurement. Withdrawing Measurement clears queued navigation clicks and leaves cart events intact. These changes do not import historical browsing or change Ads attribution, pricing, booking, payment, provider choices or form delivery.

## Staging checks on 20 December 2026

The website change at `2d027eed` installed 15 files including four additions. The independent readback verified all 2,894 staging files, with 2,879 untouched originals. All 2,867 production application files, the selected database and receiver state and ten earlier staging consent receipts matched the baseline. Both recovery archives passed CRC checks across 199 members, including 170 native cache indexes. All 15 temporary upload paths and 13 temporary helpers were removed. The 24 targeted edge requests covered 2,272 exact staging objects. No cache rule changed.

Before installation, removing the new deferred script from a local render of each of the 142 captured documents reproduced the original HTML exactly. After the refresh, two HTTP passes completed 4,030 checks with no discrepancies. All 142 pages returned a warmed cache hit. The legacy Store URL still redirects to the catalogue. Titles, canonical and robots tags, H1 and form counts, homepage and video collector counts and consent bootstrap checks matched the baseline. The four active JavaScript files matched their expected hashes. The new collector is 8,621 bytes, or 3,476 bytes with local gzip compression.

All 12 hosted Chrome scenarios passed across phone, tablet and desktop layouts. They covered keyboard activation, the mobile menu, a submenu, the homepage, the floating booking link and both directions between the Store and Pub Crawl product. Rejection produced no new clicks, and withdrawing Measurement removed the prior queued click. All write requests were blocked. A separate local menu exercise checked 22 controls in each of two placements. It excluded the external Instagram links and the non-interactive mobile group label.

The first browser check expected trailing slashes after React changed the route. The next check blocked the public catalogue request. The final test accepted the actual Store paths with or without the trailing slash, permitted that public GET and checked rendered product and catalogue content. No site code changed during those corrections.

Twelve events from nine isolated staging visits were replayed against the committed OmniLodge service and timeline code at `59d308d3`. In-memory cart, visit and event models replaced the database. All 12 events were retained and displayed, with zero duplicates after retry and zero label fallbacks. This verifies the integration offline. No real cart or live OmniLodge data was used.

## Reproduction and limits

From a clean source checkout with storefront build dependencies and PHP available, run the following checks. The browser test uses local pages and intercepts all traffic. Set `KTK_PLAYWRIGHT_PATH` to an installed Playwright module if needed.

```sh
node tools/build-navigation-journey.mjs --check
node --test tools/test-navigation-journey.mjs
php tools/test-navigation-journey.php
php tools/test-navigation-journey.php --rest
```

The two PHP modes each passed 406 checks. The storefront frontend passed 247 tests. The isolated homepage suite passed 64 checks. The focused OmniLodge service tests passed 66 checks. The local UI suite passed 1,637 tests. Offline testing used a simulated cart. No customer form, live cart, order, marketing conversion or production release was part of this staging verification. The live OmniLodge receiver and staff timeline require their separate release before new navigation can be viewed there.

## First Store click on a returning visit

A longer mobile visit revealed a gap after the initial checks. When Measurement had already been chosen on the homepage, the first click on the product could be All experiences. WP Rocket held the listener until that click and replayed the interaction. The collector ignored the replay because it was synthetic, leaving four of the five expected actions.

The follow-up at `7b52c8c6` registers the passive capture listener immediately. It still checks Measurement, ignores synthetic clicks and does not change loading, attribution or routing. The automated test simulates the delayed listener and replay. The final collector is 8,658 bytes, or 3,505 bytes with local gzip compression.

The hosted 390-pixel Chrome test took the following journey twice, including a run with touch input. Both visits produced five ordered, distinct events. The storefront activity handoff required a simulated cart, and the five events from one visit reached the offline OmniLodge timeline in order with zero duplicates after retry.

| Action | Source | Link target |
| --- | --- | --- |
| Open menu | Home | Menu control |
| How to Join! | Home | How to Join |
| Book now | How to Join | Pub Crawl booking section |
| All experiences | Pub Crawl | Store |
| View experience | Store | NYE Pub Crawl |

The 12 separate hosted scenarios also passed with the updated script. The two HTTP passes repeated all 4,030 checks, returned 142 warmed cache hits and verified the four active script hashes. The second installation replaced one file and preserved the other 2,893 staging and all 2,867 production application files. The selected state and ten prior staging receipts stayed exact. The two additional recovery archives retained 289 members, including 284 native indexes. All 12 temporary helpers and the temporary upload path were removed. The second targeted refresh covered the same 2,272 staging objects.
