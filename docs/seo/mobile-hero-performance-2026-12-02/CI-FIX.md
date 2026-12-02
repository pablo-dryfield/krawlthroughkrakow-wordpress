# Integration fixture correction after the first PR run

PR157's first required workflow (46872027205) fails the existing global owner-review integration test after its offline groups pass. The fixture supplies a hard-coded list of the earlier font files and omits the newly required critical icon font. The normal font verifier correctly refuses the incomplete input. The same failure is reproduced locally; the original logs and completed offline artifact remain retained.

The fixture now loads `iconFontFiles` from the reviewed manifest instead of maintaining a second list. Existing byte-hash validation, missing/corrupt-font refusal and the full font/offer/navigation pipeline assertions remain. Twenty related local contracts pass, and the canonical 116-page build completes with no errors and no application-file change. The generated build-report timestamp is restored to the accepted source checkpoint.

This correction changes only the test and this dated documentation. The installed staging runtime and its acceptance evidence remain exact; no hosting upload, helper, purge, provider setting, production change or new staging delivery occurs. Both roadmaps remain revision170/delivery104. A necessary corrective push uses the same consolidated PR, followed by its normal required PR/main checks. The first failed run is retained rather than replaced or represented as a successful run.

Failure: https://github.com/pablo-dryfield/krawlthroughkrakow-wordpress/actions/runs/46872027205
