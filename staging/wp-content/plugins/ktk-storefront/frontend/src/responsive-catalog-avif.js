import { responsiveCatalogImage } from './responsive-catalog-images.js';

// Only the server-verified Store configuration opts into alternative encodings.
// The existing JPEG IMG and every fallback candidate remain unchanged.
export function responsiveCatalogAVIF(productId, imageUrl, index, assetBaseUrl, configuration, location) {
  const original = responsiveCatalogImage(productId, imageUrl, index, assetBaseUrl);
  if (!original.srcSet || !configuration || configuration.version !== 1
    || assetBaseUrl !== 'https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/assets/'
    || !configuration.images || typeof imageUrl !== 'string' || !Object.hasOwn(configuration.images, imageUrl)) return null;
  let page;
  try { page = new URL(location?.href); } catch { return null; }
  if (page.origin !== 'https://krawlthroughkrakow.com' || page.search
    || !['/staging/store2', '/staging/store2/'].includes(page.pathname)) return null;
  const image = configuration.images[imageUrl];
  if (!image || (productId !== image.productId && productId !== String(image.productId))
    || !Array.isArray(image.variants) || !image.variants.length) return null;
  const candidates = [];
  for (const variant of image.variants) {
    if (!variant || !new RegExp(`^catalog-images/product-${image.productId}-${variant.width}-[a-f0-9]{12}\\.avif$`).test(variant.path)
      || !Number.isSafeInteger(variant.width) || variant.width < 1 || variant.width > image.width) return null;
    candidates.push(`${assetBaseUrl}${variant.path} ${variant.width}w`);
  }
  return { type: 'image/avif', srcSet: candidates.join(', '), sizes: original.sizes };
}
