import ORIGINAL_IMAGES from '../../includes/product-image-sizes.json' with { type: 'json' };
import { responsiveProductImage } from './responsive-product-images.js';
import { responsiveProductAVIF } from './responsive-product-avif.js';

// These standard media-query ranges bound the declared thumbnail slot at
// 480 physical pixels. Larger/high-density views retain the complete original
// WebP srcset, rather than stretching one of the new small AVIF candidates.
export const SMALL_THUMBNAIL_AVIF_MEDIA = [
  '(max-resolution: 1.4dppx)',
  '(max-width: 1050px) and (max-resolution: 1.5dppx)',
  '(min-width: 1101px) and (max-resolution: 1.5dppx)',
  '(max-width: 810px) and (max-resolution: 2dppx)',
  '(min-width: 1101px) and (max-width: 1263px) and (max-resolution: 2dppx)',
  '(max-width: 626px) and (max-resolution: 2.5dppx)',
  '(min-width: 1101px) and (max-width: 1111px) and (max-resolution: 2.5dppx)',
  '(max-width: 530px) and (max-resolution: 3dppx)',
  '(max-width: 461px) and (max-resolution: 3.5dppx)',
  '(max-width: 410px) and (max-resolution: 4dppx)',
].join(', ');
const REVIEWED_THUMBNAIL_SIZES = '(max-width: 760px) calc((100vw - 50px) / 3), (max-width: 1100px) calc((100vw - 90px) / 3), (max-width: 1504px) calc((95vw - 480px) / 3), (max-width: 1600px) calc((1024px - 5vw) / 3), 314.667px';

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
  const result = {
    type,
    sizes: original.sizes,
    srcSet: [...candidates, ...added].sort((a, b) => a.width - b.width).map(({ entry }) => entry).join(', '),
  };
  // The old WebP choices remain the image fallback. Optional AVIF metadata is
  // independently checked; a missing/invalid extension cannot disable them.
  if (index > 6 && original.sizes === REVIEWED_THUMBNAIL_SIZES
    && Array.isArray(image.avifVariants) && image.avifVariants.length === 4) {
    const avifPattern = new RegExp(`^product-images/pub-crawl-${String(index).padStart(2, '0')}-thumb-(160|240|360|480)-[a-f0-9]{12}\\.avif$`);
    const variants = image.avifVariants;
    if ([160, 240, 360, 480].every((width, at) => {
      const variant = variants[at];
      const match = typeof variant?.path === 'string' && variant.path.match(avifPattern);
      return match && variant.width === width && Number(match[1]) === width;
    })) {
      result.avif = {
        type: 'image/avif',
        media: SMALL_THUMBNAIL_AVIF_MEDIA,
        sizes: original.sizes,
        srcSet: variants.map(({ path, width }) => `${assetBaseUrl}${path} ${width}w`).join(', '),
      };
    }
  }
  return result;
}
