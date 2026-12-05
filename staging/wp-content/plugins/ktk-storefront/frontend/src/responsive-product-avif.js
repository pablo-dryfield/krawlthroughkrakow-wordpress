import AVIF_IMAGES from '../../includes/product-avif-images.json' with { type: 'json' };
import { responsiveProductImage } from './responsive-product-images.js';

// Alternative encodings only. Original URLs, dimensions and fallback candidates
// remain owned by responsiveProductImage and are never replaced here.
export function responsiveProductAVIF(productId, imageUrl, role, assetBaseUrl) {
  const original = responsiveProductImage(productId, imageUrl, role, assetBaseUrl);
  if (!original.srcSet || !Object.hasOwn(AVIF_IMAGES.images, imageUrl)) return null;
  const image = AVIF_IMAGES.images[imageUrl];
  return {
    type: 'image/avif',
    srcSet: image.variants.map(({ path, width }) => `${assetBaseUrl}${path} ${width}w`).join(', '),
    sizes: original.sizes,
  };
}
