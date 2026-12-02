# Homepage hero delivery

The mobile picture sources are raster derivatives of the retained compact SVGs. No drawing, text, dimensions, layout or original vector file is replaced. Four regular and three seasonal AVIF sizes let the browser select an image for its viewport and pixel density. The original SVG remains the `img` fallback and is selected above 1099 CSS pixels or above 3 dppx, including high zoom. The source is declarative and works without JavaScript. Existing loading and fetch-priority attributes are preserved.

`node tools/homepage-hero-images.mjs` verifies all source and derivative identities, and is called by the normal homepage build. It requires no encoder, network or package installation.

For optional reproduction, install Sharp **0.35.5** into a separate temporary directory, then run:

```powershell
node tools/homepage-hero-images.mjs --write --sharp-module C:/path/to/node_modules/sharp
```

The generator also checks libvips 8.18.7, librsvg 2.63.2, AOM 3.15.1 and libheif 1.23.5. It renders from vector at each output size and encodes transparent AVIF at quality 75 with 4:4:4 chroma. Every generated member must match the reviewed manifest before any output is written. A different encoder result requires a new visual review and manifest update, rather than silently accepting changed artwork. Both original SVGs, all seven reviewed derivatives and every slower lab sample remain retained in the private evidence; the temporary reproduction directory is not a deployment dependency.

Acceptance needs image decoding, pixel/geometry comparisons at multiple densities and zoom levels, no-JavaScript and original-vector fallback checks, all seasonal variants, and repeated matched lab measurements. Small images alone do not prove a specific field LCP or an improvement on every device. Staging delivery and report/roadmap acceptance remain separate steps.

## Critical icons

The homepage also uses a 1,736-byte critical icon face for its 14 existing codepoints. The complete original 409-character font and both legacy formats remain as fallbacks. Other characters continue to select the full original face. No icon artwork, advance, hinting, vertical metrics or CSS geometry changes. Browser comparisons render all 409 characters pixel-identically at 1x and 2x, including a deliberately missing critical file.

`python tools/build-homepage-critical-icons.py` verifies reproducibility with FontTools 4.66.1 and Brotli 1.2.0; add `--write` only to reproduce the exact reviewed bytes. Keep `recalcBBoxes=False`: recalculating the old source bounds moves some glyphs. The rejected first font and its timing result remain in private evidence and are not deployed. The ordinary homepage build checks every original and derivative font hash without requiring a font converter.
