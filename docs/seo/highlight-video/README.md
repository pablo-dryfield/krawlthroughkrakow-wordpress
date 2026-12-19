# Pub crawl highlight video

The same 57.408-second film appears in six places on four pages. It shows a regular night out. The NYE player identifies the footage as pub crawl highlights and points guests to Frantic Club for the event.

| Page | How guests start playback | Where to make changes |
| --- | --- | --- |
| [Home](https://krawlthroughkrakow.com/) | The Main Square photo replaces the rotating gallery. | WordPress highlight renderer |
| [New Year’s Eve](https://krawlthroughkrakow.com/new-years-eve/) | The confetti photo replaces the YouTube player. | WordPress highlight renderer |
| [Pub Crawl](https://krawlthroughkrakow.com/store2/pub-crawl-28/) | The gallery button and the button beneath the experience name sit alongside the existing eight photos. | OmniLodge product 28 |
| [NYE Pub Crawl](https://krawlthroughkrakow.com/store2/nye-pub-crawl-32/) | Both buttons sit alongside the existing 14 photos. | OmniLodge product 32 |

## Updating a product

1. In [OmniLodge Products](https://omni-lodge.com/settings/products), open an existing product with an administrator account. Choose an existing film from **Video library**, or upload one H.264 MP4 with optional AAC audio, up to 256 MiB and five minutes.
2. Wait for processing. The server prepares 720p and 540p versions. Reuse an existing library entry when the same video belongs on multiple products. An interrupted upload may need to be restarted.
3. Use **Show video on storefront** to control visibility. **On the photo gallery** and **Under the experience name** have separate switches and button labels. Save the product and check the public page after the catalogue refresh.

Disabling a button keeps the photos and the stored video. Product settings leave the Home and NYE information pages unchanged.

## Quality and delivery

The browser loads the cover first. The player attaches an MP4 only when a visitor asks to watch. The original is the default on ordinary connections. Data Saver or a reported slow connection can select a smaller file. Visitors can switch quality during playback.

| File | Bytes | Public delivery check |
| --- | ---: | --- |
| Original 1080 × 1920 | 117,528,098 | Full file matched and a range request returned HTTP 206 |
| 720p | 23,452,824 | Full file matched and a range request returned HTTP 206 |
| 540p | 11,912,353 | Full file matched and a range request returned HTTP 206 |

The original video and audio streams were remuxed for progressive playback without re-encoding. The three files use versioned paths on the KTK media domain. These sizes describe playback traffic. They do not measure initial page speed.

## Customer journey

Playback works after a visitor rejects tracking. Video observations use the existing Measurement choice. With permission, the browser queues impressions, clicks, starts, pauses, resumes, progress, completion, replay, early exits and errors. Progress uses watched ranges so seeking past a section does not count it as watched. A qualifying cart can carry the events into the existing OmniLodge journey. Withdrawal clears queued video events. A standalone viewing session may never appear in OmniLodge.

## Release controls

The website source is [PR 211](https://github.com/pablo-dryfield/krawlthroughkrakow-wordpress/pull/211). The production rehearsal applied and reversed all 12 target files from the captured production versions. The existing production storefront uses its classic client. The alternative module stays inactive there.

The hosted browser checks block submissions and external collection. They inspect the local queue and actual playback. No live order, customer message, conversion or end-to-end customer history was created for testing. Upload processing was tested outside production. There is no new field performance, ranking or sales result in this delivery.

## Staging delivery 163 · 19 December 2026

The initial 20-file deployment added eight files. A second deployment changed only the player stylesheet to avoid an extra italic font request for the play icon. A separate read verified all 2,890 staging files and confirmed the 2,861 production files were unchanged. The initial native cache had no matching indexes. The second refresh retained 54 native indexes. Each targeted edge refresh covered 432 URL and device variants in five requests.

The first product previews used simulated catalogue data. After the OmniLodge deployment, fresh reads of all 24 products in the upstream catalogue and both website environments confirmed that only products 28 and 32 gained the video. The comparison excluded changing add-on inventory. Twelve detail responses covered both API paths on both products and a Boat Party control, in both environments. Both signed cache receivers acknowledged generation 6 with exactly the expected changes and no pending paths.

The following checks used the actual staging catalogue. The two widths were 390 and 1,440 CSS pixels in Chrome. The smaller viewport emulated a phone.

| Check | Result |
| --- | --- |
| Documents | 54 successful reads of 27 pages, 27 warmed cache hits, eight matching assets |
| Playback | 12 successful starts across all six placements. No MP4 request before Play. |
| Controls | Close and Escape stopped playback, released the media source and restored focus. Photos changed on both products. The Pub Crawl calendar opened and closed. NYE retained 31 December 2026. |
| Visibility | Boat Party had no video button at either width. |
| Privacy | Playback worked after rejection with an empty video queue. Desktop tests verified click, start and exit with Measurement enabled, then cleared the queue by withdrawing it. |
| Quality and progress | The phone layout switched to 540p. A separate full desktop play resumed at the paused position in 720p. Progress reached 10%, 25%, 50%, 75% and 90%, followed by completion, replay and exit. |

The website [PR checks](https://github.com/pablo-dryfield/krawlthroughkrakow-wordpress/actions/runs/50521179027) and [main checks](https://github.com/pablo-dryfield/krawlthroughkrakow-wordpress/actions/runs/50523729192) passed on the same source tree. No checkout, Ads attribution, form or consent override was included.

## Production release 17 · 19 December 2026

The managed OmniLodge retry succeeded after the server passed its capacity check. Health checks briefly returned 502 and 503 during the switch. All four readiness checks recovered and six selected public files matched the release, including the product editor and journey timeline code. The live catalogue and cache checks above confirm the product configuration. Signed-in editing and a new production upload were outside the browser checks.

The production application update finished at 19:54 Warsaw time. It changed six files and added six. An independent read confirmed 2,867 application files, with the other 2,855 originals and the 2,890 staging files unchanged. Selected database state and all prior consent receipts were preserved. The targeted refresh retained 14 native cache indexes and covered 424 edge objects in five requests. Temporary helpers were removed. All 148 members of the six retained recovery archives passed integrity checks.

The production browser checks repeated the staging sequence against live data. All 12 starts worked. The separate 57-second viewing test verified playback through the end, all five milestones, replay, exit and removal of queued video observations after withdrawal. No film bytes were requested before a play action. The gallery controls, eight and 14 photo counts, original booking dates, focus return and hidden Boat Party controls all passed.

All 54 document requests succeeded with 27 warmed hits. Six published assets matched their expected hashes. The six baseline pages retained their checked SEO metadata. All 27 pages kept a single H1 and their expected indexing status. These checks cover Home, the NYE guide, Store and the 24 products.
