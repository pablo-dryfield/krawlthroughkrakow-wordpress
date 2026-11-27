# Current result — sent once and independently verified

The exact owner-approved correction is verified in Gmail Sent. [Read the sending result and its limits](SEND-RESULT.md). Recipient receipt, response and article correction remain unverified. The send approval is consumed; no automatic retry or follow-up.

The following preparation snapshot predates approval and sending; its unsent/pending statements are historical.

# KrakowBuzz factual-correction preparation — 26 November 2026

One exact, verified Gmail draft is ready for owner review. **It has not been sent.** [Review the complete message and recipient](PREPARED-MESSAGE.md).

## Current checks

| Check | Verified scope |
| --- | --- |
| Publisher article |Fresh normal HTTP200/DYNAMIC read of [the article](https://krakowbuzz.com/krakow-travel/is-krakow-expensive/) still contains55/60PLN in the same list item as KTK's existing homepage link. One exact list-item witness binds both facts to the captured HTML hash. |
| Public recipient |Fresh normal HTTP200/DYNAMIC read of [KrakowBuzz Contact](https://krakowbuzz.com/contact/); the published Cloudflare email attributes decode to admin@krakowbuzz.com and asia@krakowbuzz.com. Select only the general admin address; no Cc or fallback recipient is proposed. This is public-contact evidence, not proof of deliverability or publisher authority to edit. |
| KTK reference |The [canonical regular ticket page](https://krawlthroughkrakow.com/store2/pub-crawl-28/) returns200 with the original canonical path. Its HTML is cache-HIT and is not treated as a live price source. A separate public product28 JSON GET returns120PLN with max-age0/BYPASS. No order, quote, cart or customer endpoint was submitted. |
| Proposed change |Replace only the sentence containing the historical price with neutral wording directing readers to current official ticket details. Preserve the existing homepage link. No new fixed price, inclusion guarantee, keyword-anchor demand, incentive, paid placement or reciprocal-link promise is introduced. |
| Sender |Connected Gmail profile identifies Krawl Through Krakow / pubthroughkrakow@gmail.com. |
| Prior correspondence |Two connected-mailbox queries, one for the publisher domain in From/To and one for the brand term anywhere, return no IDs and no next-page token. This is a scoped search absence, not proof about other accounts/channels. No existing message body was fetched or label changed. |
| Saved draft |Exactly one create operation. Readback has only DRAFT, with the intended sender/recipient/Reply-To/subject, no Cc/Bcc/attachments, and exact plain/HTML contents. The HTML has no remote embed or tracking. No email was sent. |

The fresh public HTTP read completed at 2026-11-26T19:58:22.142Z (UTC), and the separate public product read at 2026-11-26T19:59:19.552488+00:00 (UTC). These are dated observations, not a permanent product-price promise. The web reader separately labels its copies as crawled five days earlier; the raw HTTP receipts provide the fresh body witnesses. Original raw bodies, hashes, the selected article item, Gmail profile/search evidence and private draft IDs/readback remain outside the public repository.

The first Python public read returned520 before the other reads began. Clicking the reader's protected-email link returned404. Both failures remain recorded. The later ordinary Node public GETs returned200/DYNAMIC and read the public email attributes directly; no login, CAPTCHA, security exception, form submission or account modification was used.

## Approval and completion boundaries

The existing outreach rule reserves the recipient and exact message for KTK approval. That decision remains pending for this saved draft. The earlier “do it” instruction authorised refreshing/preparing this message for review; it did not authorise contacting the publisher.

After a later explicit decision, re-read the draft and match the complete approved sender, recipient, subject and both bodies. Recheck the current source/contact and sent state before one sending attempt. Reserve that attempt durably before invoking the send tool. Do not retry after an uncertain send, overwrite edits, add recipients, use the contact form, post a comment or start an automatic follow-up. A Google SENT receipt would establish an outgoing attempt; it would not prove recipient delivery, a reply, an article correction, a new partnership or referral-booking improvement.

No sending decision, email send, publisher response, article edit or external SEO result is claimed. There is no application/staging release or new source PR for this preparation. Counts stay88 website staging deliveries/92records, all eight original batches and40 original statuses/acceptance criteria unchanged. Production/D08 and all other protected/Discarded/declined/resolved scopes remain as recorded in the current plan.
