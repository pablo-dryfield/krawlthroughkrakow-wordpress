# Cold-cache delivery proposal — not applied

Two retained after-delivery mobile traces fetch the exact 45,897-byte NYE hero from origin: DFW MISS takes 753 ms to response headers and ATL MISS 594 ms. A later DFW HIT takes 58 ms. Before-delivery PDX also has one MISS (354 ms) followed by two HITs (17 ms). These are different edge locations, not repeated failures to retain an object at one location. The existing public 120-day origin headers and hero preload are correct.

Current read-only account checks find Tiered Cache off (`editable:false`) and Smart Topology off (`editable:true`). The existing two-path staging SVG cache rule is unchanged. The product-media R2 bucket/custom domain is active; no object has been uploaded or overwritten during this investigation.

Cloudflare documents Smart Tiered Cache on all plans. It lets an edge cache ask an upper cache before contacting origin, which could reduce geographically scattered cold fetches. This is a zone-wide setting and cannot be isolated to staging. It is an experiment with a plausible benefit, not a promised LCP improvement. [Current documentation](https://developers.cloudflare.com/cache/how-to/tiered-cache/).

## Proposed bounded action

Only after explicit approval of the zone-wide account exception, reread the active zone and the two settings. Stop if state has changed, entitlement cannot be established without a charge/subscription, or the required setting remains uneditable. No subscription, paid Argo Smart Routing, Regional Tiered Cache, DNS, gateway, cache eligibility, TTL, rule or booking configuration change is included.

The reviewed API operations are PATCH `/zones/4303f6a45f815c5570bb4bba5f86a423/argo/tiered_caching` and PATCH `/zones/4303f6a45f815c5570bb4bba5f86a423/cache/tiered_cache_smart_topology_enable`, each with `{"value":"on"}`. Record an intent before each permitted mutation, then its result and a fresh GET. Do not retry an uncertain response. If one setting cannot be enabled, restore only an earlier setting changed by this experiment.

Rollback is the same PATCH operation with `{"value":"off"}`, and readback, only for a setting this experiment actually changed. Preserve the existing ruleset and all unrelated settings. No global or production purge is required or authorised by this proposal.

After activation, run fresh matched native Home/NYE and catalogue/product checks, retaining every sample, cache response, benchmark and request policy. Check anonymous/public versus personalised/checkout bypass behavior without placing orders or sending messages. Roll back a reproducible regression. A warm regional result does not certify every location, field metrics, rankings or conversions.

The project [purge runbook](../../cloudflare/CACHE-PURGE.md) explicitly says its B04 staging exception is not authorisation for global/production/account changes. The current programme also retains that boundary. That is why this specific exception needs an owner decision; the rest of the website work can continue independently.

## Owner clarification,5 December

The owner asked about benefits/trade-offs; this was not activation approval. Current documentation places Smart Tiered Cache in Smart Shield packages, with onboarding and plan-dependent availability. The earlier all-plans sentence is a dated documentation observation, not proof of this account's no-charge entitlement. Verify actual existing entitlement before any action; the proposal still permits no subscription or paid upgrade. A shared upper cache may help geographically cold images but adds a lookup when both levels miss, may add little to already warm hits, and affects production's cache routing. Cache eligibility, TTL, dynamic/checkout bypass, DNS and provider configuration stay protected. Rollback restores only settings changed by the experiment; cache populations are not restored byte-for-byte. No setting has been changed in response to the question.

Current sources: [Smart Tiered Cache](https://developers.cloudflare.com/smart-shield/configuration/smart-tiered-cache/), [packages/onboarding](https://developers.cloudflare.com/smart-shield/get-started/) and [request flow](https://developers.cloudflare.com/smart-shield/concepts/network-diagram/). Continue independent website work while the specific account exception remains undecided.
