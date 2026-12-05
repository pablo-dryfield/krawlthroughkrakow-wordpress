import ORIGINAL_IMAGES from '../../includes/product-image-sizes.json' with { type: 'json' };
import { responsiveProductImage } from './responsive-product-images.js';
import { responsiveProductAVIF } from './responsive-product-avif.js';

// Metadata is supplied only by the optional hash-bound page configuration.
// Keep every existing larger candidate, original URL and responsive size.
export function responsiveProductThumbnail(productId, imageUrl, role, assetBaseUrl, manifest) {
  if (role !== 'thumbnail' || !manifest || typeof manifest !== 'object'
    || Array.isArray(manifest) || manifest.schemaVersion !== 1 || manifest.productId !== 28
    || !manifest.images || typeof manifest.images !== 'object' || Array.isArray(manifest.images)) return null;
  const original = responsiveProductImage(productId, imageUrl, role, assetBaseUrl);
  if (!original.srcSet || !Object.hasOwn(manifest.images, imageUrl)) return null;
  const index = Object.keys(ORIGINAL_IMAGES.images).indexOf(imageUrl) + 1;
  const type = index <= 6 ? 'image/avif' : 'image/webp';
  const image = manifest.images[imageUrl];
  if (!image || image.type !== type || !Array.isArray(image.variants)
    || image.variants.length !== 3) return null;
  const extension = index <= 6 ? 'avif' : 'webp';
  const pattern = new RegExp(`^product-images/pub-crawl-${String(index).padStart(2, '0')}-thumb-(160|240|480)-[a-f0-9]{12}\\.${extension}$`);
  const added = [];
  for (const [at, width] of [160, 240, 480].entries()) {
    const variant = image.variants[at];
    const match = typeof variant?.path === 'string' && variant.path.match(pattern);
    if (!match || variant.width !== width || Number(match[1]) !== width) return null;
    added.push({ width, entry: `${assetBaseUrl}${variant.path} ${width}w` });
  }
  const previous = type === 'image/avif'
    ? responsiveProductAVIF(productId, imageUrl, role, assetBaseUrl)?.srcSet : original.srcSet;
  if (!previous) return null;
  const candidates = previous.split(', ').map((entry) => ({
    entry, width: Number(entry.match(/ (\d+)w$/)?.[1]),
  }));
  if (candidates.some(({ width }) => !Number.isInteger(width) || width <= 0)) return null;
  return {
    type,
    sizes: original.sizes,
    srcSet: [...candidates, ...added].sort((a, b) => a.width - b.width).map(({ entry }) => entry).join(', '),
  };
}
