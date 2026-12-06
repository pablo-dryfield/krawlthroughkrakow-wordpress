// Optional per-page data; no photo registry is added to the shared client bundle.
export function responsiveProductMedia(productId, imageUrl, role, assetBaseUrl, manifest) {
  if (!manifest || manifest.schemaVersion !== 1 || manifest.productId !== 32
    || ![32, '32'].includes(productId) || !['stage', 'thumbnail'].includes(role)
    || typeof imageUrl !== 'string' || !manifest.images || !Object.hasOwn(manifest.images, imageUrl)
    || typeof manifest.sizes?.[role] !== 'string' || manifest.sizes[role].length > 512
    || typeof assetBaseUrl !== 'string' || !assetBaseUrl.endsWith('/') || /[\s,]/.test(assetBaseUrl)) return null;
  let base;
  try { base = new URL(assetBaseUrl); } catch { return null; }
  if (!['http:', 'https:'].includes(base.protocol) || base.username || base.password || base.search || base.hash) return null;
  const image = manifest.images[imageUrl];
  if (!image || !Number.isInteger(image.width) || image.width < 1 || image.width > 8192
    || !Number.isInteger(image.height) || image.height < 1 || image.height > 8192
    || typeof image.avifStage !== 'boolean') return null;
  const candidates = (variants, modern) => {
    if (!Array.isArray(variants) || variants.length < 1 || variants.length > 10) return null;
    let previous = 0;
    const result = [];
    for (const variant of variants) {
      if (!variant || !Number.isInteger(variant.width) || variant.width <= previous || variant.width > image.width
        || typeof variant.path !== 'string' || !/^product-images\/nye-32-\d{2}-\d+-[a-f0-9]{12}\.(avif|webp|jpg)$/.test(variant.path)
        || variant.path.endsWith('.avif') !== modern || (!modern && variant.width === image.width)) return null;
      result.push(`${base.href}${variant.path} ${variant.width}w`);
      previous = variant.width;
    }
    return result;
  };
  const original = candidates(image.variants, false);
  const modern = candidates(image.avif, true);
  if (!original || !modern) return null;
  return {
    image: { srcSet: [...original, `${imageUrl} ${image.width}w`].join(', '), sizes: manifest.sizes[role], width: image.width, height: image.height },
    source: role === 'thumbnail' || image.avifStage
      ? { type: 'image/avif', srcSet: modern.join(', '), sizes: manifest.sizes[role] } : null,
  };
}
