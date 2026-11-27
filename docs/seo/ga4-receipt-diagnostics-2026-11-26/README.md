# Read-only GA4 receipt investigation — 26 November 2026

The investigation is complete at its read-only scope. **The existing test's Google reporting receipt is still unverified, and no cause or account-setting fix is established.** This is an evidence update, not a new website delivery or a retest/send approval.

## Findings

| Check | Result and limit |
| --- | --- |
| Captured test identity | Exact approved event `ktk_staging_receipt_261126_a7c29d`, measurement `G-83YXQK49KB`, stream `16421008771`, property `371949862`; correct26November Europe/Warsaw date |
| Basic event format |33 letters/digits/underscores, starts with a letter; within the documented40-character limit. No debug-mode or internal-traffic event parameter appears. These checks do not certify Google's ingestion validation. |
| Captured transmission |One previously approved attempt and HTTP204; packet digest matches the retained consumed reservation. No purchase/revenue payload was forwarded. No new transmission was made. |
| Current identity/settings |Property, staging stream, enhanced-measurement and key-event metadata are semantically equal to the preflight baseline. The dedicated staging identity/default URI remain exact. |
| Current staging event rules |Both documented event-create and event-edit list reads return HTTP200/empty rules. The fresh official discovery document exposes the edit-list method despite its absence in the older installed client. No undocumented account endpoint was used. |
| Exact dated report |Zero rows for event+stream, event across all streams and all staging events. Other-stream positive controls return data on26November and25November. This avoids treating an entirely empty report response or only the stream predicate as the explanation. |
| Native stream/tag status |Existing signed-in Analytics tab independently shows no staging data and published dedicated tag version3. This agrees with the API; it is not a new collection test. |
| Native data-filter table |Exactly one visible row: Internal Traffic / Internal Traffic / Exclude / **Testing**. No active filter was visible. This current snapshot is not a historical filter-change audit. |
| Reporting metadata |Responses give PLN/Europe/Warsaw and no returned sampling/thresholding warning. That is not proof that every possible ingestion-side exclusion has been eliminated. |

The API report read completed on 26 November 2026 at 20:35 Warsaw time. All requested list/report results are below their returned caps; the streams/key-event/rule lists expose no next-page token. Raw reports, exact payload metadata, source digests and native table text remain private. No client identifier, session identifier, IP address, personal bookmark or real customer content is published here.

Google's [event naming rules](https://support.google.com/analytics/answer/13316687?hl=en) and [collection limits](https://support.google.com/analytics/answer/9267744) support the limited syntax/length check above. Current [internal-traffic filter documentation](https://support.google.com/analytics/answer/10104470?hl=en) distinguishes Testing, which labels matching data, from Active, which applies exclusion. The observed Testing state provides no basis for disabling or changing this filter.

## What remains unknown

The prior test ran in headless Chrome, with synthetic confirmation and browser-memory consent, and forwarded the single allowed Google request through a bounded Node fetch bridge. The approved source forwards the captured browser user-agent and Content-Type; the receipt does not independently retain all transmitted header values. It therefore does not prove an unchanged native browser transport or native CMP/paid-state behavior.

Google [automatically excludes known bot traffic and does not expose the amount excluded](https://support.google.com/analytics/answer/9888366?hl=en). This is a possible explanation for an automated test, **not evidence that Google classified this event as a bot**. No undocumented consent-parameter decoding, server-side disposition or filtering cause is inferred.

Google's [collection-confirmation guidance](https://support.google.com/analytics/answer/10201247?hl=en) distinguishes realtime confirmation from ordinary reporting. Its [data-freshness documentation](https://support.google.com/analytics/answer/11198161?hl=en) states that processing can take24-48hours. The current same-day ordinary report is within that window. This does not explain or erase the earlier empty realtime observations, and it does not guarantee later appearance.

## Next checkpoint and unchanged boundaries

Use the existing **read-only exact-date** query after **28November2026 at13:30 Warsaw time**, more than48hours after the original26November13:27 send. Retain the original26November event date, exact event name and stream filter. This is a proposed manual checkpoint; no reminder or scheduled automation was created.

The single-send approval remains consumed. No collector replay, new event, debug/Measurement Protocol submission, account/stream/filter/tag/consent setting change or new API credential is authorised by this investigation. If the later read still returns zero, keep receipt unverified and prepare any further experiment as a separate concrete scope rather than reusing the old allowance.

The original approval/manifest/private test-source/report/reservation hashes remain exact. Read-only configuration access and native UI navigation changed no setting. The original KTK Gmail tab is restored; the existing Analytics tab is left on Data filters. No tabs were opened/closed, no zoom changed and no personal Chrome window was operated. The unavailable Browser Use host and earlier native tab-click geometry failures remain retained; supported keyboard selection and refreshed screenshot-backed navigation completed the actual read.

Counts remain88 staging website deliveries/92records/eight completed original finite batches/40 unchanged statuses and criteria. Delivery88/PR147 closure remains accepted. This observation needs no application edit, deployment, source push, PR or CI run. Production/D08, commerce/forms/functional consent, retained recovery data and disabled enquiry removal remain protected. Owner-discarded provider/hosting checks, the declined shared cancellation correction and private winner instructions stay closed.
