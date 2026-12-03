# Keyword and ad attribution

The storefront already captures `utm_term` and `utm_content`. The additional
`ad_id` key preserves Google's creative ID separately from existing content
labels. It is captured by the shared site helpers, code pages and both homepage
implementations, forwarded to same-site booking links, and included in cart
quotes and checkout order attribution. No ad wording is stored in this field.

A newly tagged landing replaces old stored campaign values, including clearing
missing keyword/content/ad ID fields. Ordinary untagged navigation retains the
current attribution. This prevents a non-keyword ad or a later campaign from
inheriting a previous ad's keyword. Analytics event consent gates remain intact;
no consent vendor, analytics destination, payment route or booking rules change.

Local verification commands:

```text
npm --prefix staging/wp-content/plugins/ktk-storefront/frontend test
npm --prefix staging/wp-content/plugins/ktk-storefront/frontend run build
node tools/test-ads-attribution.mjs <private-output.json>
node tools/test-cart-experience-updates.mjs http://127.0.0.1:5179/ <unique-label>
```

The landing regression runs the actual four shared scripts against a local DOM,
including navigation, campaign replacement and withheld analytics consent.
Checkout regression intercepts all writes and inspects quote/checkout payloads;
it creates no live carts, orders, payments or emails.

Release scope includes the storefront plugin payload and the four changed
shared JavaScript files. Use the existing staging/production publishers and
backups; never upload the complete repository. Generated catalogue images are
unchanged. Retain normal-cache verification for affected landing pages and
booking assets before declaring the capture live.
