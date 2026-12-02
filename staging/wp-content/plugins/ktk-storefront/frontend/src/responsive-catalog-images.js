import manifest from '../../includes/catalog-image-sizes.json' with { type: 'json' };

export function catalogCoverImage(product) {
  const first = Array.isArray(product?.images)
    ? product.images.map((image) => typeof image === 'string' ? image : image?.url).find(Boolean)
    : '';
  return product?.imageUrl || first || '';
}

// Match both the product and its exact original URL. New/changed photos keep the API source.
export function responsiveCatalogImage(productId, imageUrl, index, assetBaseUrl) {
  if (typeof imageUrl !== 'string' || !Object.hasOwn(manifest.images, imageUrl)) return {};
  const image = manifest.images[imageUrl];
  if (productId !== image.productId && productId !== String(image.productId)) return {};
  if (!Number.isInteger(index) || index < 0 || typeof assetBaseUrl !== 'string'
    || /[\s,]/.test(assetBaseUrl) || !assetBaseUrl.endsWith('/')) return {};
  let base;
  try { base = new URL(assetBaseUrl); } catch { return {}; }
  if (!['https:', 'http:'].includes(base.protocol) || base.username || base.password || base.search || base.hash) return {};
  return {
    srcSet: [...image.variants.map(({path,width}) => `${base.href}${path} ${width}w`), `${imageUrl} ${image.width}w`].join(', '),
    sizes: manifest.sizes[index % 5 < 2 ? 'featured' : 'normal'],
    width: image.width,
    height: image.height,
  };
}
