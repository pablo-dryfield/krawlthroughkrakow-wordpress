# Homepage video on staging

On 26 December 2026 the regular homepage hero went live on [KTK staging](https://krawlthroughkrakow.com/staging/) for review. Production still shows the NYE promotion. This is staging delivery 168, built from commit `2f2ba6efc9f03343ca4a76d32d4c1230833646d7`.

## What visitors see

The original booking panel stays in the HTML, including the heading, 9 PM start and link to product 28. The other panel plays a muted loop. The phone edit is vertical. The wide edit includes the Jenga sequence and fills the panel to its top, bottom and right edges. Both show a lightweight copy of their first frame until playback begins. The full highlight player is unchanged.

The automatic staging preview is limited to the exact staging site and the 2026 NYE campaign. The normal Warsaw calendar uses Halloween in October, NYE from 1 November until the start of 1 January and the video otherwise. Future artwork uses the event year and the following year on the flag. Booking details still require a matching confirmed offer. No production release or change to a checkout deadline was made.

## Controlled comparison

Three fresh Chrome contexts per device and version visited the full staging homepage. Both versions blocked third-party requests, tag loaders and writes. The phone profile used a 390 by 844 viewport, 4x CPU slowdown, 1.6 Mbps and 100 ms latency. Desktop used 1440 by 900, 10 Mbps and 30 ms latency. Browser cache was off. The synthetic browser visits returned dynamic responses. Normal cache checks were separate.

| Median | NYE phone | Video phone | NYE desktop | Video desktop |
| --- | ---: | ---: | ---: | ---: |
| First contentful paint | 1.296 s | 1.100 s | 0.528 s | 0.404 s |
| Largest contentful paint | 1.808 s | 1.356 s | 1.012 s | 0.712 s |
| Cumulative layout shift | 0 | 0 | 0.00757 | 0.00750 |
| Encoded bytes for resources started before load, including HTML | 312,476 | 285,460 | 454,358 | 446,298 |
| First video request | — | 2.849 s | — | 0.740 s |
| First playback | — | 3.333 s | — | 0.861 s |

The phone LCP range went from 1.596–2.372 s to 1.352–1.792 s. Desktop went from 1.000–1.712 s to 0.696–0.736 s. Each new view painted the matching first frame before the MP4 request. Each chose a single H.264 file, 653,215 bytes on mobile or 1,152,751 on desktop. Efficient AV1 devices can select 470,633 or 844,889 bytes instead. The extra transfer matters for visitors who watch. Devices reporting a slow connection, Save-Data or reduced motion wait for manual playback.

These observations include network and server variation and compare two different seasonal layouts. The numbers do not establish a causal improvement, Google PageSpeed score, real-user Core Web Vitals result, ranking change or production performance.

## Verification

- The integration suite, 500 PHP NYE checks, nine critical delivery and performance tests, and five simulated Warsaw calendar transitions passed. The local browser suite also exercised stale pages, fallback decoding and keyboard controls.
- Eight hosted layout tests from 320 to 1920 pixels passed. They covered automatic playback, keyboard pause and resume, reduced motion, Save-Data and a no-JavaScript page with a usable booking link. In two additional isolated contexts the video continued working after Reject and the pause control responded to clicks. All writes were blocked. On first visit the cookie notice can temporarily cover the bottom of the phone hero, including the pause control until scrolling or choosing a preference.
- Six clean staging responses across desktop, Android and iPad retained the title, description, canonical, one H1, JSON-LD, booking link and noindex meta directive. All three repeated reads were cache hits. The tablet pair omitted the additional robots HTTP header. The first audit also compared lowercase cache values to uppercase HIT. A second check verified the original responses, retained the header difference and confirmed the meta directive on every page. Production still served the original NYE hero, root canonical and indexing directives.
- All four MP4s, two first frames and the script matched the release bytes. The inline stylesheet matched source. All four video URLs supported byte ranges and the video MIME type.
- Four existing staging files changed and nine files were added. The other 2,897 staging files and 2,872 production files matched the original hashes. The 2,910-file staging readback, selected state and 12 prior receipts passed independent verification. The local rollback archive retained 19 members and passed CRC and content checks.
- The previous deployment's WP Rocket configuration and file-cleaning function hashes had changed. The original checks stopped safely. The current configuration and function were reviewed and pinned for this delivery. Both the exact staging directory listing and PHP preflight found no homepage indexes to clear. No WP Rocket files or settings were changed. One exact Cloudflare refresh covered 16 staging homepage variants. All 13 temporary upload paths were absent and the 11 snapshot and three preflight helpers were removed. The original refusals were retained.
- No production release, provider conversion, submitted form, order, message, cache rule or account change was made. Source is local to the review branch. Production approval, source integration and any future public measurement are separate.
