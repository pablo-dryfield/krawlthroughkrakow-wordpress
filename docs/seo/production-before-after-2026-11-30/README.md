# Production before-and-after review

The owner explicitly authorised the reviewed website production release on 30 November 2026, following the completed staging release. This supersedes the earlier production exclusion for these website files. Commerce/Ecwid, account settings, functional consent, real submissions/messages/orders, retained data and the separately deferred D08 work remain protected.

Status: baseline captured; production application release and after measurements pending. This is not a verified production delivery and does not change revision159 or its delivery counts.

The single local HTML report combines technical crawl findings, Google Search Console, GA4, Ahrefs, PageSpeed availability, Lighthouse, real-user CrUX and matched desktop/phone screenshots. Raw Google exports, account observations and the complete HTML report remain outside the public Git history. Immediate technical changes will be measured independently of delayed search-performance and field data.

The application source is the reviewed main commit `43c141270d538f1f98d1c6195809ec7edfb3e134`, byte-identical across its 2,501 application files to the accepted staging candidate. Production requires seventeen environment variants: the seven current production form roots and form definitions, its existing form handler/initializer, and the SVG dispatcher?s production path. The form initializer also preserves the existing token/CF7 protocols, and the SVG route variant has actual loopback HTTP coverage for both assets and all three representations. Their inverse contracts retain the reviewed surrounding wording, structure and SEO data. The staging-only OmniLodge enquiry endpoint is not silently activated for production.

The scoped hosting comparison contains 481 changed/new website files: 463 content files and 18 homepage files. Production activation stays intact. The planned recovery retains the tested engine safety logic with an inverse-checked, production-only dependency order (resources before content/definitions and the SVG rewrite after its dispatcher), a bounded homepage file transaction, verified original backups, expiring authenticated calls and independent final state/readback verification. Only the already source-verified automatic Ecwid cache-check clock may be normalized during comparisons; no stored option is rewritten.

No ranking, conversion, legal or complete accessibility certification follows from deployment. Earlier approved exceptions and deferred owner notes keep their scopes.
