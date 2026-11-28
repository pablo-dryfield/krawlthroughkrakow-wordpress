# Local Discover heading alignment

**LOCAL ONLY — 28 November 2026.** Center the exact shorter H2 **Discover the best Bars & Clubs in Krakow !** in `.et_pb_text_21`. The earlier similar heading with the linked Krakow Nightlife ending is outside this change.

One scoped `text-align: center` rule is added to the maintained homepage stylesheet and generated runtime CSS. Wording, colour, font, links, all 28 copy targets and the entire body/head markup remain unchanged. The benefit is a balanced standalone heading; the trade-off is centered wrapping for a longer line on narrow screens. The checked phone uses two centered lines; desktop uses one. No SEO/conversion gain is claimed.

Only the runtime stylesheet changes among 2,480 tracked application files; the other 2,479 are exact. Removing the one new rule reproduces the previous stylesheet exactly. Full-width page/header and floating BOOK NOW remain. The copy recipe remains `2026-11-28.homepage-owner-34` with 28 guarded targets; no copy decision for C25–C27 is implied.

Canonical build, 11 existing Node contracts and 14 focused checks across four 320/1440px JavaScript/no-JavaScript views pass. Checks verify the exact H2, computed center alignment, each text line's center, unchanged DOM/CSS scope, no clipping/overflow/floating-tab coverage, and normal public local-preview HTML plus byte-exact runtime CSS readback. The existing stylesheet fixture initially expected the old rule count; its exact selector/declaration witness is updated for the single centering rule, and all contracts pass. Both screenshots were visually inspected.

[Phone](DISCOVER-CENTER-phone.png), [desktop](DISCOVER-CENTER-desktop.png), [verification](DISCOVER-CENTER-VERIFICATION.json). Private evidence: `C:/Users/pjcam/.codex/tmp/ktk-homepage-owner-review-20261127/discover-heading-center/`.

No hosting connection/helper/upload, staging/production mutation, purge, source push, PR, merge or CI dispatch occurs. Historical totals remain 90 staging website deliveries / 94 records, eight completed original finite batches and 40 unchanged original statuses/criteria. Existing protected/closed-decision boundaries remain; no staging delivery is added.
