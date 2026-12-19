# New Year’s Eve group details

The [NYE information page](https://krawlthroughkrakow.com/new-years-eve/) now gives each group three details. Both groups meet at Frantic Club, Sławkowska 6a, Kraków. The first group starts at 5:00 PM and the second at 7:30 PM. Both keep the same midnight celebration and wristband re-entry information.

The two “Venue itinerary” paragraphs previously said “To be confirmed”. [PR 213](https://github.com/pablo-dryfield/krawlthroughkrakow-wordpress/pull/213) removes those paragraphs from the generator and the page. No venues were added or promised. The NYE product, video, booking flow, forms and consent rules stay unchanged.

## Verification method

The page uses different HTML in each environment. For each version, restoring the two paragraphs reconstructs the original HTML byte for byte. The only other application changes are updated hashes in the inline style bundle, font manifest and page renderer. This keeps the original measured styles and fonts active. The build rejects other changes to the captured text.

Local checks passed for all 116 routes and 2,320 build checks, 2,107 page integration checks, 106 video checks, 218 NYE PHP checks, 11 Node tests and five Python tests. The inline style and font builds reproduced the updated staging files exactly.

## Staging delivery 164 · 19 December 2026

Both groups passed on the [staging page](https://krawlthroughkrakow.com/staging/new-years-eve/) in Chrome at 390 and 1,440 CSS pixels. Each went from four paragraphs to three. The browsers retained all 18 headings and 70 links including eight event booking links, the video cover, canonical, robots policy and five critical style blocks. Rejecting tracking and reopening the privacy controls worked. No video downloaded before interaction. Submissions and third-party requests were blocked during the browser checks.

The deployment changed four files and preserved the other 2,886 staging files. The check retained production, selected database state and prior receipt rows. Two native cache indexes were backed up. The first edge check stopped before sending a request because it expected the previous multi-page batch size. The corrected request refreshed only the 16 NYE guide variants. Both public reads succeeded and the repeat was a cache hit. The two recovery archives passed all 13 member checks.

## Production release 18 · 19 December 2026

The [source PR checks](https://github.com/pablo-dryfield/krawlthroughkrakow-wordpress/actions/runs/50531157890) and [merged source checks](https://github.com/pablo-dryfield/krawlthroughkrakow-wordpress/actions/runs/50533085366) passed on the same application tree before publication. Four production files changed. The other 2,863 production application files, all 2,890 staging files, selected database state and all prior consent receipts were retained. All temporary helpers were removed. The two production recovery archives passed all 15 member checks, including the four native cache indexes. One exact edge request refreshed the 16 guide variants.

The public guide returned a successful response and then a warmed cache hit. Both Chrome widths showed exactly three paragraphs per group. Group screenshots matched staging at each width. All 70 links including the eight booking links, the 18 headings, five style blocks, video cover and indexing controls matched their pre-change values. The checks did not submit a form or order, play the video, or measure new speed or ranking results.
