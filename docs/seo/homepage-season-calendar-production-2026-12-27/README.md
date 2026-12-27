# Homepage calendar and hero loops verified in production

Production release 20 on 2026-12-27 at [the production homepage](https://krawlthroughkrakow.com/). The homepage payload uses application commit `6176036a` from [PR #219](https://github.com/pablo-dryfield/krawlthroughkrakow-wordpress/pull/219), merged as `7272f6fe`. Installation finished at 01:03 Warsaw time. An independent readback finished at 01:04.

## Annual schedule

The homepage uses Warsaw local time. From 1 January through September the regular hero plays the approved [mobile and desktop edits](../homepage-balanced-hero-staging-2026-12-26/README.md). Reduced-motion and data-saving preferences can suppress automatic playback. October uses Halloween. November and December use NYE. Confirmed booking dates and times remain separate from the recurring artwork. The deployment uses the production loader with its existing optional performance bundle still inactive. Two other files preserve production-specific dependency bindings. Fourteen files match the staging source exactly. The live consent script remains unchanged.

## Verification

The staging regression fixture reproduced the old automatic preview with both WordPress URL helpers set. The restored calendar passed the integration suite, 500 PHP cases, the offline calendar suite and 99 Node checks. Separate simulated browser checks covered a phone and desktop at Halloween, NYE and the January transition in an open tab. Five production bundle checks passed, including rejection of altered hero dependencies.

All 325 checks passed across 12 hosted browser views. The NYE campaign displayed 31 December 2026 and the two group times. The browsers never requested a regular hero video or its preview image. The calendar script still loads to support seasonal changes. Tests blocked outbound collection and writes. The actual New Year rollover and field performance remain unobserved. With JavaScript off on a narrow phone, the floating tab can pass over the group times while scrolling. Both times can be read together.

Normal desktop, mobile and tablet requests returned the correct campaign. The repeated reads and the final three checks were cache hits. The canonical, indexing policy, page title, description, main heading, structured data and regular booking destination were preserved. Staging remains noindex.

## Media delivery

The four silent loops are WordPress-hosted files with Cloudflare caching. The separate click-to-play highlight stays on the existing media domain. Direct requests outside the browser checks verified the hashes of all nine referenced assets. Each MP4 returned HTTP 200 on the initial cache miss in Warsaw, HTTP 206 with the exact first 32 bytes on a range request, then HTTP 200 on a repeat request. All range and repeat responses were cache hits. Each MP4 advertised a cache lifetime of 31,536,000 seconds.

| Video width | AV1 bytes | H.264 bytes |
| --- | ---: | ---: |
| 432 px | 1,061,214 | 1,419,006 |
| 1,024 px | 1,783,825 | 2,434,361 |

Homepage document time to first byte from one test location, rounded to milliseconds

| Profile | First read after refresh | Repeat | Final read |
| --- | ---: | ---: | ---: |
| Desktop | 1,114 | 81 | 77 |
| Phone | 1,114 | 93 | 88 |
| Tablet | 180 | 156 | 92 |

The first reads were cache misses. These measurements cover the initial HTML response only. They cannot establish playback speed, field performance or a before-and-after improvement.

## Source and recovery checks

The first PR run stopped at the dependency audit. Updating SVG build dependencies cleared the advisory. A clean install reported zero vulnerabilities, all 275 storefront tests passed and the rebuild left the generated site assets byte-identical. No frontend development dependencies were uploaded.

The [PR checks](https://github.com/pablo-dryfield/krawlthroughkrakow-wordpress/actions/runs/52024036428) and [main checks](https://github.com/pablo-dryfield/krawlthroughkrakow-wordpress/actions/runs/52026438891) passed against tree `f39e18e75bbfd14598831af2fe858039bb307b6c`. The two offline reports for each run accounted for 749 and 748 distinct cases, including 21 platform skips. All 145 reported source files matched the tree. Windows recovery and secret scanning passed separately.

Before publication, an offline rollback rehearsal applied the 17 candidate files, restored eight originals and removed nine additions. The resulting 2,872-file digest matched the pre-release inventory. The other 2,864 files were represented by their recorded hashes. The isolated production calendar test used the prepared files and 258 matching original assets. It excluded a staging-only variant of the SVG delivery helper. Production retained its own helper unchanged.

## Release boundary

Nine files were added and eight changed. All 2,864 other production files and the 2,910 staging files matched their previous hashes. All 2,881 final production files verified. The two retained archives contain 32 verified members. The refresh covered four retained homepage cache indexes and 8 exact edge variants. All 17 temporary upload paths were absent. Eleven snapshot helpers and two native cache helpers were removed. All 3,816 consent receipts present immediately before installation matched the final readback. A subsequent receipt was preserved too. The release changed no checkout, forms, consent choices, account settings, cache rules or customer records. These checks do not establish new PageSpeed or ranking results.
