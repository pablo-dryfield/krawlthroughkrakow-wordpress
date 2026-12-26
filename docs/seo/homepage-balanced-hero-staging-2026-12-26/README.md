# Homepage poster and highlight loops on staging

On 26 December 2026, [KTK staging](https://krawlthroughkrakow.com/staging/) received the reviewed poster and two edited loops from commit `90a6d3ad1d3fdec2a8283a946acfd22948e4501a`. This follows [delivery 169](../homepage-controls-staging-2026-12-26/README.md). Production retained the New Year's Eve hero.

## Which scenes changed

The vertical version cuts from the guide in red to the dancer under the lights. It skips the hands silhouetted in the blue spotlight and ends on the neon dance floor, before the former over-the-shoulder close-up. The mobile master retains frames 0–96 and 114–286 of the 305-frame reference, in order, at the same pace.

The landscape video matches the approved desktop preview byte for byte in both encodings. It still includes the DJ decks, hands, dancing and blue smoke ending. Both versions start at the meeting point. The separate full highlight video remains unchanged.

| Version | Size | Frames at 25 fps | Duration | H.264 bytes | AV1 bytes |
| --- | --- | --- | --- | --- | --- |
| Vertical | 432 × 768 | 270 | 10.80 s | 1,419,006 | 1,061,214 |
| Landscape | 1024 × 576 | 293 | 11.72 s | 2,434,361 | 1,783,825 |

The H.264 and AV1 files are silent and have the playback header before the media payload. All four files decoded successfully. We compared each decoded frame with the corresponding frame of the approved master at reduced resolution. The hosted copies matched their release hashes and returned the correct video type and a matching 32-byte HTTP 206 response. At normal startup the browser requests only one version. Both edits transfer more video data than the shorter loops from delivery 168.

## Layout and interaction

The poster aligns the headline with the banner, highlights Krawl and Best in pink and places the umbrella beside the meeting time. The statue appears on desktop and on landscape tablets with enough space. Its base stops at the review strip. The review links keep their spacing. As previously approved, the floating Book Now tab can overlap the last review on narrow screens.

The local homepage integration suite, 500 NYE PHP checks, 16 homepage delivery tests, reproducible asset build and five Warsaw calendar transitions passed. The caption check now reads its rendered text across the pink accent span. The desktop test checks the original 1024 × 576 stream, the 60% panel width and edge coverage. The flexible panel crops the sides when the poster is taller.

Twelve local and twelve hosted browser views covered phones, tablets, desktops, short landscape, reduced motion, data saving and JavaScript disabled. They verified the heading and booking link, pause and resume controls, single video selection and no automatic video transfer with reduced motion, data saving or JavaScript disabled. Where the monument appeared in normal mode, hiding the artwork changed zero pixels in the sampled review area.

## Timing observations

We measured two sets of fresh Chrome visits on staging. Each set covered three phone and three desktop visits. Mobile used a 1.6 Mbps connection with 100 ms latency and 4× CPU slowdown. Desktop used 10 Mbps and 30 ms latency with no CPU slowdown.

| Median | Initial mobile | Initial desktop | Extended mobile | Extended desktop |
| --- | --- | --- | --- | --- |
| Largest contentful paint | 1.24 s | 0.70 s | 1.32 s | 0.71 s |
| Cumulative layout shift | 0.0007 | 0.0073 | 0.0007 | 0.0073 |
| Video request | Unobserved | 0.76 s | 2.62 s | 0.72 s |
| Playback starts | 3.00 s | 0.89 s | 3.09 s | 0.89 s |

The initial timing check incorrectly expected cache hits with the browser cache disabled. Its responses were dynamic. On mobile the shorter observation window ended before the resource timing entry appeared. The extended check captured the network request directly. All six extended requests started after page load. The largest contentful paint preceded the video request on 3/3 mobile and 3/3 desktop visits in that set. In one initial desktop sample the video request began about 30 ms before largest contentful paint. The load event and the largest paint can occur in either order.

The browser checks blocked tracking and outgoing writes. These are isolated staging observations. They do not measure production field performance, ranking, conversions or a before-and-after speed change.

## Scope and recovery

Nine existing files changed under the staging homepage asset directory. All 2,910 staging files matched the expected result, including 2,901 unchanged files. All 2,872 production file hashes, the selected database and API settings and 13 prior staging receipt rows remained intact. The retained release and cache archives passed CRC and content checks for all 25 members. All nine temporary upload paths were absent. All 11 temporary snapshot helpers and both cache helpers were removed.

The refresh covered four native staging homepage cache indexes and 16 exact staging edge variants. The normal desktop, mobile and tablet reads repeated as cache hits. Title, description, canonical, H1, structured data, booking destination, form count and indexing directives matched the pre-release checks. Staging kept noindex and production kept its root canonical and indexing directives. No production deployment, account or rule changes, order, form submission, tracking or consent change was made. Source remains on the local hero branch.
