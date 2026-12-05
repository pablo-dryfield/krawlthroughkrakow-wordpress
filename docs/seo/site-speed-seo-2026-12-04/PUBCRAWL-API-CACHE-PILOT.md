# Prepared Pub Crawl API cache pilot - staging only

Status: the owner-approved two-rule pilot, natural expiry, bounded invalidation and guarded frontend are verified in [staging delivery 118](PUBCRAWL-API-CLIENT-DELIVERY.md). Both free rules remain scoped to the exact staging JSON alias; the SVG rule is exact. Eligible warmed reads take 42-76ms; cookies/credentials/Origin/query/other methods bypass. Production and the original REST endpoint remain unchanged. The page-wide mobile aims still fail; no full-route or whole-page timing acceptance is claimed. No further owner approval is pending for this pilot. The original proposal and failed one-rule observations below remain historical evidence; do not replay completed rule writes or purges.

## Native pilot finding and prepared correction

The first desktop MISS took 0.819 seconds; the next identical-data HIT took 0.050 seconds. Mobile has its own existing device cache key and warmed independently. Six warmed desktop/mobile samples took 0.052-0.078 seconds, preserving all 5,890 bytes, current prices and browser cache policy. However, an `_ga` fixture request unexpectedly reused that clean entry. This fails the promised all-cookie bypass. The pilot was therefore disabled and only its exact child JSON prefix cleared. Four subsequent clean/Cookie/Origin reads all bypass; Origin still receives its normal CORS response. No frontend or production switch occurred. The failed cohorts remain evidence, without acceptance.

A second, explicit `cache:false` rule now covers this exact alias whenever a request fails the original public eligibility condition (Cookie, Authorization, nonce, Origin, query or other method). Its ref is `ktk_staging_pubcrawl_api_bypass_v1`; it changes no other URL. The clean-only eligible rule was enabled only after this guard was independently verified enabled. The owner has granted the precise extension from one to two staging rules; no further owner decision is pending for this pilot. Natural expiry, exact-byte browser checks and one bounded invalidation test now pass, followed by verified guarded frontend publication in delivery 118.

The corrected native cohort retains all5,890 product bytes and prices. Six warmed desktop/mobile reads take0.042-0.076seconds, with first separate-device misses0.841/0.808seconds. Cookie and Origin requests are DYNAMIC rather than HIT; a fake invalid nonce produces the same403 and90 bytes as the original REST endpoint. The original endpoint remains unchanged/uncached. The alias with a query remains the original normal HTML response and is uncached; it is deliberately not treated as an eligible JSON read. Twelve `skip_response:true` traces prove clean GET eligibility, bypass of cookie/Origin/authorization/nonce/query and POST/PUT/DELETE/OPTIONS, and no new rule match on production or the NYE alias. Trace rejects HEAD with HTTP400; the retained first observer failure is a tooling limitation, and the actual native HEAD request passes. No real write, order, message or provider event is sent.

The public request is slow even when WordPress's product transient is warm: native profiling records about 0.6-0.7 seconds of WordPress startup before the cached callback. One expired-cache request also spends 3.667 seconds fetching OmniLodge. A CDN hit could avoid both waits. The first request after a cache miss/expiry still reaches the origin; that cold-path gap must remain explicit and be measured separately.

The prepared alias, `https://krawlthroughkrakow.com/staging/store2/pub-crawl-28/data.json`, enters the same core REST authentication, Wordfence, controller, Clarity response filter, CORS and serialization pipeline. Native GET/HEAD checks preserve the original 5,890 wire bytes, price/config and statuses. The original API URL is unchanged. The only omitted header is the exact staging `_fbp` Domain value `krawlthroughkrakow.com/staging`, which Chrome directly rejects as `InvalidDomain`. Valid Meta cookies, other/functional cookies and their private-cache signals remain; native before/after accepted cookie jars are both empty.

Origin headers expose only the remaining lifetime of the existing five-minute product transient. The captured native origin witness has `public, max-age=265, must-revalidate`; errors, missing/expired/changed data, credentials, cookies and Origin requests get `no-store`. Browser cache policy is unchanged. Cloudflare consumes its own CDN-control header, so its absence downstream is expected. Fifty-one local boundaries, twelve actual loopback header cases and seven native original/alias reads pass. Two guarded source transactions are independently witnessed; no original endpoint/frontend, account or production change or HTTP cache purge occurs.

## Original one-rule account exception, superseded by the approved two-rule pilot

Add one rule, `ktk_staging_pubcrawl_api_cache_v1`, to the existing cache ruleset `e423969bf0404c11a4b3627ba6aab67a`. Preserve the existing SVG rule and shared ruleset. Match only:

- host `krawlthroughkrakow.com`;
- GET/HEAD on `/staging/store2/pub-crawl-28/data.json`;
- empty query and Cookie;
- no Authorization, WordPress nonce or Origin header value.

The reviewed rule makes only this response cache-eligible. It respects origin TTL/browser policy, disables stale serving while updating, preserves known Origin/encoding variants and bypasses unknown Vary headers. It does not override private/no-store/error responses, strip cookies or change a subscription, DNS, security, Google gateway, Smart Tiered Cache or production route. The zone currently uses Free Website, with one cache rule; this uses an available included Cache Rules slot and must not introduce a charge.

Existing OmniLodge update processing already purges `krawlthroughkrakow.com/staging/store2/pub-crawl-28/` and its www counterpart by prefix. That scope includes the child JSON URL, so this pilot needs no OmniLodge production/worker change. CDN expiry never extends the existing master cache. The pilot initially helps cookie-free public visits; cookie/auth/Origin/query contexts continue through the uncached path and remain a measured limitation.

## Verification and rollback

Before writing, independently re-read the exact active zone/account/ruleset and require the unchanged SVG rule and absence of our ref. Create our exact rule disabled to validate it, read it back, then enable only that rule. Stop on billing, permissions, source drift or an uncertain mutation; do not broaden or repeat an uncertain write.

Measure MISS/warmed HIT latency and exact JSON bytes on desktop/mobile; retain every sample. Verify Cookie/Origin bypass, HEAD, browser cache policy and natural expiry without stale UPDATING responses. Verify invalidation with one purge of only the child JSON prefix, then require MISS/HIT readback. This is a cache-protocol test, not a purge to test access. Keep the frontend on the old URL until the pilot passes.

Rollback: disable/delete only the new exact rule, verify the existing SVG rule/ruleset remain, and clear only the child JSON prefix. The unused alias remains a normal protected REST read. If later enabled in the frontend, loss of CDN caching makes the alias slower rather than bypassing price validation or breaking checkout. All recovery data stays retained.

The account exception is required because [CACHE-PURGE.md](../../cloudflare/CACHE-PURGE.md) explicitly instructs: "Do not modify DNS, rules, security, cache configuration or other resources." Earlier purge/SVG approval does not authorize this new rule. Production/account boundaries otherwise remain.

Primary references: [CDN-specific header semantics](https://developers.cloudflare.com/cache/concepts/cdn-cache-control/), [Cache Rules availability](https://developers.cloudflare.com/cache/how-to/cache-rules/), [origin/stale settings](https://developers.cloudflare.com/cache/how-to/cache-rules/settings/).
