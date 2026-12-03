# Owner-uploaded offer photos verified - 3 December 2026

The owner uploads all five previously missing product photos in OmniLodge. Both public API catalogues now contain images for all 24 offers. A comparison with the retained earlier catalogue finds exactly five changed products and only their `imageUrl` and `images` fields; public prices, configuration, add-ons and all other catalogue fields stay exact.

## Current result

All five image URLs return 200 and decode as WebP, from 37,612 to 236,088 bytes. Current product pages on production and staging contain their new image, meaningful alt text, Product-schema image and matching Open Graph image. The catalogue also contains all five photos. Production remains indexable and staging remains noindex.

The final accepted cohort contains 108 normal clean responses across desktop/Android/iPad, canonical/www production hosts and canonical staging, with 54 warmed HITs. This combines 102 accepted responses from the initial matrix and six corrected staging-catalogue responses. Four earlier stale staging-catalogue observations and all earlier stale production snapshots remain retained; the original failed matrix is not relabelled as a pass.

| Offer | Current media |
| --- | --- |
|42 Airport Transfer|Owner-uploaded stretch-Hummer photo.|
|45 Beauty & the Beast Stag|Owner-uploaded activity photo.|
|39 Kidnapping Stag Prank|Owner-uploaded image. The visible Adobe Stock watermark is retained by the owner's explicit leave-as-is decision.|
|44 Polish Vodka Tasting|The prepared KTK tasting image, uploaded and converted to WebP.|
|36 Strip Club|The prepared empty club-interior image, uploaded and converted to WebP.|

The owner explicitly retains the Hummer and watermark choices after review. Those decisions are closed; no retouch, media removal, price change, vehicle-inclusion promise or image-license certification is inferred. Product-specific review sources remain unavailable; no rating is fabricated.

## Scoped cache correction

Initial API reads are current, but production's cached catalogue and all five product documents are old. One edge request covers only the ten canonical/www product prefixes, and one covers the two catalogue URLs plus their desktop/mobile/tablet cache keys (eight objects). The catalogue becomes current, while five product MISS responses reveal old native WP Rocket HTML.

A read-only native preflight verifies exactly the five product URLs, physical cache boundaries without symlinks, the previously reviewed three-argument function SHA256, complete current application/selected-state fingerprints, and callback suppression. One native `rocket_clean_files($urls, null, false)` call clears only those five product directories. Before/after protected fingerprints match. The expiring preflight and purge helpers are independently read absent after removal. No homepage, whole-store, global or staging native purge occurs.

One separate post-native edge request evicts the earlier edge copies of that old native HTML from the same ten product prefixes. A final request targets only the stale staging catalogue URL/device objects. All four edge acknowledgements and both native receipts remain retained; no uncertain mutation is retried and no configuration, DNS, rules or account access is changed. The read-only APO check explains the per-device catalogue keys. No further purge is needed after the accepted readback.

The agent makes no product/account content write, application-file deployment, real form submission, email, order or provider event. Owner-uploaded catalogue media is the content change. Original plan criteria, eight historical batches, D08, retained recovery data and discarded owner checks remain protected.

## Monitoring source closure

[PR163](https://github.com/pablo-dryfield/krawlthroughkrakow-wordpress/pull/163) merges as `d2fa2c2f5d7456c94ddaa40f1870eed16d33385a`, with the exact reviewed tree. All four required checks pass on [PR run47094571622](https://github.com/pablo-dryfield/krawlthroughkrakow-wordpress/actions/runs/47094571622) and [main run47098385430](https://github.com/pablo-dryfield/krawlthroughkrakow-wordpress/actions/runs/47098385430). This closes the maintained monitoring source, not a new website deployment. The 10/17 December Windows captures remain future, dependent on this computer being on, signed in and online.

Both roadmaps record this owner-media/cache verification checkpoint at revision185, without increasing the 111 staging website deliveries, eight production releases or 122 delivery records. All 40 ticket states/criteria and historical records remain exact. This follow-up changes documentation only; the monitoring collector, installed private hashes and future tasks stay exact.

Private detailed evidence: `C:/Users/pjcam/.codex/tmp/ktk-offer-enrichment-20261203/PHOTO-UPLOAD-ACCEPTED.json`, the four edge receipts, native preflight/purge receipts, preserved failed snapshots and final image/page captures. The combined report appends this later acceptance while preserving earlier chapters byte-for-byte.
