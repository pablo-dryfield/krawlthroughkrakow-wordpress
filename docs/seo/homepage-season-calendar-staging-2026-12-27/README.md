# Automatic homepage calendar restored on staging

Staging delivery 171 on 2026-12-27 at [the staging homepage](https://krawlthroughkrakow.com/staging/). Application commit `6176036ab7e719b79685684dd1d57d25a74924c5`.

## Annual schedule

The homepage uses Warsaw local time. From 1 January through September the regular poster appears with the approved [mobile and desktop edits](../homepage-balanced-hero-staging-2026-12-26/README.md). October uses Halloween. November and December use NYE. Confirmed booking dates and times remain separate from the recurring artwork. Only explicit staging previews can select an alternate campaign. The public homepage follows the date.

## Verification

The staging regression fixture reproduced the old automatic preview with both WordPress URL helpers set. The restored calendar passed the integration suite, 500 PHP cases, the offline calendar suite and 99 Node checks. Separate simulated browser checks covered a phone and desktop at Halloween, NYE and the January transition in an open tab. Five production bundle checks passed, including rejection of altered hero dependencies.

All 325 checks passed across 12 hosted browser views. The NYE campaign displayed 31 December 2026 and the two group times. Neither video nor preview image was requested during the checks. The calendar script still loads to support seasonal changes. Tests blocked outbound collection and writes. The production homepage is unchanged at this stage. With JavaScript off on a narrow phone, the floating tab can pass over the group times while scrolling. Both times can be read together.

Normal desktop, mobile and tablet requests returned the correct campaign. The repeated reads and the final three checks were cache hits. The canonical, indexing policy, page title, description, main heading, structured data and regular booking destination were preserved. Staging remains noindex.

## Release boundary

Three existing staging files changed. All 2,907 other staging files and all 2,872 production files matched their previous hashes. Thirteen prior staging receipt rows were preserved. The two retained archives contain 13 verified members. The refresh covered four retained homepage cache indexes and 16 exact edge variants. The temporary helpers were removed. The release changed no checkout, forms, consent choices, account settings, cache rules or customer records. These checks do not establish new PageSpeed or ranking results.
