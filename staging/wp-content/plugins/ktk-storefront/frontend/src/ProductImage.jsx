import React, { useState } from 'react';
import { responsiveProductImage } from './responsive-product-images.js';
import { responsiveProductAVIF } from './responsive-product-avif.js';

export default function ProductImage({ productId, imageUrl, role, assetBaseUrl, modernEnabled = false, ...props }) {
  const [failedImages, setFailedImages] = useState([]);
  const original = responsiveProductImage(productId, imageUrl, role, assetBaseUrl);
  const source = modernEnabled === true && !failedImages.includes(imageUrl)
    ? responsiveProductAVIF(productId, imageUrl, role, assetBaseUrl) : null;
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
