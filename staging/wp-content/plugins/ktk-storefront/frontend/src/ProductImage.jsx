import React, { useState } from 'react';
import { responsiveProductImage } from './responsive-product-images.js';
import { responsiveProductAVIF } from './responsive-product-avif.js';
import { responsiveProductThumbnail } from './responsive-product-thumbnails.js';

export default function ProductImage({ productId, imageUrl, role, assetBaseUrl, modernEnabled = false, thumbnailImages = null, ...props }) {
  const [failedImages, setFailedImages] = useState([]);
  const original = responsiveProductImage(productId, imageUrl, role, assetBaseUrl);
  const small = modernEnabled === true && !failedImages.includes(imageUrl)
    ? responsiveProductThumbnail(productId, imageUrl, role, assetBaseUrl, thumbnailImages) : null;
  const source = modernEnabled === true && !failedImages.includes(imageUrl)
    ? (small?.type === 'image/avif' ? small : responsiveProductAVIF(productId, imageUrl, role, assetBaseUrl)) : null;
  if (!source && small?.type === 'image/webp') {
    return <img {...original} src={imageUrl} {...props} srcSet={small.srcSet} onError={(event) => {
      setFailedImages((current) => current.includes(imageUrl) ? current : [...current, imageUrl]);
      props.onError?.(event);
    }} />;
  }
  if (!source) return <img {...original} src={imageUrl} {...props} />;

  const style = role === 'stage'
    ? { ...props.style, display: 'block', width: '100%', height: '100%', objectFit: 'cover' }
    : props.style;
  return (
    <picture style={{ display: 'contents' }}>
      <source {...source} />
      <img
        {...original}
        src={imageUrl}
        {...props}
        style={style}
        onError={(event) => {
          setFailedImages((current) => current.includes(imageUrl) ? current : [...current, imageUrl]);
          props.onError?.(event);
        }}
      />
    </picture>
  );
}
