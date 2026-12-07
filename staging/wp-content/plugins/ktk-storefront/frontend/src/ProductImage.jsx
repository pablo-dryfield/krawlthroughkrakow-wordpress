import React, { useCallback, useState } from 'react';
import { responsiveProductImage } from './responsive-product-images.js';
import { responsiveProductAVIF } from './responsive-product-avif.js';
import { responsiveProductThumbnail } from './responsive-product-thumbnails.js';
import { responsiveProductMedia } from './responsive-product-media.js';

export default function ProductImage({ productId, imageUrl, role, assetBaseUrl, modernEnabled = false, thumbnailImages = null, nativeMedia = null, ...props }) {
  const [failedImages, setFailedImages] = useState([]);
  // A server-rendered image can fail before hydration attaches onError.
  // Inspect the existing node when it is attached, retaining the same fallback.
  const recoverCompletedFailure = useCallback((element) => {
    if (element?.complete && element.currentSrc && element.naturalWidth === 0) {
      setFailedImages((current) => current.includes(imageUrl) ? current : [...current, imageUrl]);
    }
  }, [imageUrl]);
  const media = failedImages.includes(imageUrl) ? null : responsiveProductMedia(productId, imageUrl, role, assetBaseUrl, nativeMedia);
  if (media) {
    const onError = (event) => {
      setFailedImages((current) => current.includes(imageUrl) ? current : [...current, imageUrl]);
      props.onError?.(event);
    };
    if (!media.source) return <img {...media.image} src={imageUrl} {...props} ref={recoverCompletedFailure} onError={onError} />;
    const style = role === 'stage'
      ? { ...props.style, display: 'block', width: '100%', height: '100%', objectFit: 'cover' } : props.style;
    return <picture style={{ display: 'contents' }}><source {...media.source} /><img {...media.image} src={imageUrl} {...props} ref={recoverCompletedFailure} style={style} onError={onError} /></picture>;
  }
  const original = responsiveProductImage(productId, imageUrl, role, assetBaseUrl);
  const small = modernEnabled === true && !failedImages.includes(imageUrl)
    ? responsiveProductThumbnail(productId, imageUrl, role, assetBaseUrl, thumbnailImages) : null;
  const source = modernEnabled === true && !failedImages.includes(imageUrl)
    ? (small?.avif ?? (small?.type === 'image/avif' ? small : responsiveProductAVIF(productId, imageUrl, role, assetBaseUrl))) : null;
  if (!source && small?.type === 'image/webp') {
    return <img {...original} src={imageUrl} {...props} ref={recoverCompletedFailure} srcSet={small.srcSet} onError={(event) => {
      setFailedImages((current) => current.includes(imageUrl) ? current : [...current, imageUrl]);
      props.onError?.(event);
    }} />;
  }
  if (!source) return <img {...original} src={imageUrl} {...props} ref={recoverCompletedFailure} />;

  const fallback = small?.type === 'image/webp' ? { ...original, srcSet: small.srcSet } : original;
  const style = role === 'stage'
    ? { ...props.style, display: 'block', width: '100%', height: '100%', objectFit: 'cover' }
    : props.style;
  return (
    <picture style={{ display: 'contents' }}>
      <source {...source} />
      <img
        {...fallback}
        src={imageUrl}
        {...props}
        ref={recoverCompletedFailure}
        style={style}
        onError={(event) => {
          setFailedImages((current) => current.includes(imageUrl) ? current : [...current, imageUrl]);
          props.onError?.(event);
        }}
      />
    </picture>
  );
}
