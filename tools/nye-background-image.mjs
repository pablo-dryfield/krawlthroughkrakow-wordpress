import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

// Full-size encoding of the existing photograph; the original remains the fallback.
export const nyeBackgroundImage = Object.freeze({
  original: 'media/c3ba6f2526c9-edited-header.jpg',
  originalSHA256: '31e758d55951fbb0cfb0921af2730249b904e2eb9c46228a860acfeab67c7c82',
  file: 'media/ada148a3afee-nye-fireworks-full.webp',
  sha256: 'ada148a3afeeab406120b9d4c8797140151a3077fb067860cb8405c5e6fca60b',
  bytes: 366772,
  width: 1916,
  height: 1027,
});
const property = '--wpr-bg-35ed9c78-3178-4004-afb5-5d0e2dec9dbc';
const selector = 'div.et_pb_section.et_pb_section_0';
export const nyeBackgroundOriginalRule = `${selector} { ${property}: url('../${nyeBackgroundImage.original}'); }`;
export const nyeBackgroundModernRule = `\n@supports (background-image: image-set(url('../${nyeBackgroundImage.file}') type('image/webp'))) {\n  ${selector} { ${property}: image-set(url('../${nyeBackgroundImage.file}') type('image/webp'), url('../${nyeBackgroundImage.original}') type('image/jpeg')); }\n}`;

export const nyeBackgroundVariants = [
  {file:'media/nye-fireworks-1280-1022527171c2.avif',width:1280,height:686,bytes:139980,sha256:'1022527171c293936c7e0e62291d524f1b0438534581df0f0978dd682d1e6dd1'},
  {file:'media/nye-fireworks-1280-e1271db8ef01.webp',width:1280,height:686,bytes:169744,sha256:'e1271db8ef012fba52805219911cc08a560219abfe6e57fa801ccec96fc6476e'},
  {file:'media/nye-fireworks-1916-212eed703f4b.avif',width:1916,height:1027,bytes:264782,sha256:'212eed703f4b2314292bacbcfad747a8758702c932de443c60470aaf55c1c89a'},
  {file:'media/nye-fireworks-1916-1d3c354b0eb6.webp',width:1916,height:1027,bytes:318518,sha256:'1d3c354b0eb6edcfb1fb6083c0781e78072d1112a94254931a10706f7759ae14'},
];
const set = width => {
  const [avif,webp]=nyeBackgroundVariants.filter(v=>v.width===width);
  return `image-set(url('../${avif.file}') type('image/avif'), url('../${webp.file}') type('image/webp'), url('../${nyeBackgroundImage.original}') type('image/jpeg'))`;
};
export const nyeBackgroundResponsiveRule = `\n@supports (background-image: ${set(1916)}) {\n  ${selector} { ${property}: ${set(1916)}; }\n  @media (max-width: 767px) { ${selector} { ${property}: ${set(1280)}; } }\n}`;

export async function verifyNyeBackgroundImage() {
  const base = new URL('../staging/wp-content/mu-plugins/ktk-code-pages-assets/', import.meta.url);
  const original = await readFile(new URL(nyeBackgroundImage.original, base));
  const encoded = await readFile(new URL(nyeBackgroundImage.file, base));
  const sha = raw => createHash('sha256').update(raw).digest('hex');
  if (sha(original) !== nyeBackgroundImage.originalSHA256 || sha(encoded) !== nyeBackgroundImage.sha256 || encoded.length !== nyeBackgroundImage.bytes) throw Error('Reviewed NYE background source or encoding changed');
  if (encoded.toString('ascii', 0, 4) !== 'RIFF' || encoded.toString('ascii', 8, 16) !== 'WEBPVP8X' || encoded.readUIntLE(24, 3) + 1 !== nyeBackgroundImage.width || encoded.readUIntLE(27, 3) + 1 !== nyeBackgroundImage.height) throw Error('Preserve full NYE photograph dimensions');
  for (const variant of nyeBackgroundVariants) {
    const body=await readFile(new URL(variant.file,base));
    if(body.length!==variant.bytes||sha(body)!==variant.sha256)throw Error('Reviewed responsive NYE image changed: '+variant.file);
  }
}

export function optimizeNyeBackgroundCss(key, css) {
  if (key !== 'new-years-eve') return css;
  if (css.split(nyeBackgroundOriginalRule).length !== 2 || css.includes(nyeBackgroundModernRule) || !css.includes(`background-image: var(${property}) !important;`)) throw Error('Review changed NYE background declaration before optimization');
  return css.replace(nyeBackgroundOriginalRule, nyeBackgroundOriginalRule + nyeBackgroundModernRule + nyeBackgroundResponsiveRule);
}
