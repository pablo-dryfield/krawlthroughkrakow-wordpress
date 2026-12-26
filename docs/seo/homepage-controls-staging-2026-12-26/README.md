# Booking tab and video controls on the staging homepage

On 26 December 2026, [KTK staging](https://krawlthroughkrakow.com/staging/) received the reviewed changes from commit `b24b30b49f1b19a6ca905b499feb6e120a1cc1ef`. The reference for the prior video hero is [delivery 168](../homepage-video-staging-2026-12-26/README.md).

## What changed

- The top of the right-hand Book Now tab sits halfway down the viewport. The position is limited on short screens to keep the whole tab visible. Confirmed NYE group times retain their separate protection.
- The review strip keeps its original spacing. The tab can cover the right edge of a review on phones. The owner explicitly chose that overlap so the tab can stay fixed while scrolling.
- The bottom-right video control shows a white triangle or two white bars with a subtle shadow. Its transparent 46 by 46 pixel target retains keyboard focus styling and moves inward when the booking tab crosses its row.
- The existing regular-hero preview continues on staging. Production still shows the NYE campaign. The video files, first frames and promotion calendar have not changed in this delivery.

## Checks and boundaries

The local comparison covered 104 combinations of viewport, campaign and scroll position across 14 sizes. The homepage integration suite, 500 PHP NYE checks, five browser calendar transitions, nine delivery and performance tests, and reproducible asset build passed.

Eight existing homepage files changed. The 2,902 other staging files and all 2,872 production files kept their original hashes. The 2,910-file staging readback, selected state and prior receipt checks passed. The two retained archives contain the eight originals, eight candidates, release metadata and four original staging cache files with their scope record. Both archives passed CRC and content verification. All eight temporary upload paths were absent. All 11 snapshot helpers and two native cache helpers were removed.

The refresh covered four existing staging homepage cache files and 16 exact Cloudflare URL and device variants. The normal desktop, mobile and tablet reads repeated as cache hits. Title, description, canonical, H1, structured data, booking destination, forms count and indexing directives matched their pre-release values. Staging kept its noindex directive. The live homepage kept its original NYE hero, root canonical and indexing directives. The loaded scripts and stylesheet matched the release hashes. The inline video styles matched the reviewed source.

Eight isolated hosted browser views covered phone, desktop, short landscape, reduced motion, data saving and JavaScript disabled. The checks included the fixed tab position, original review spacing, video controls and accessible booking destination. Tracking and outgoing writes were blocked. No consent setting, production file, booking, form, account or cache rule was changed. The branch remains local. This is a layout and interaction check. The earlier speed samples were not repeated as a score or ranking assessment.
