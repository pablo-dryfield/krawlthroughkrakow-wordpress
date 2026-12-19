import React, { useEffect } from 'react';
import ProductImage from './ProductImage';

/** Shared presentation; booking state and business callbacks remain in ProductDetail. */
export default function ProductView({ product, content, basePrice, cancellationPolicy, activeImage, setActiveImage, navigate, money, config, StorefrontLink, ProductArt, booking, semanticHeadings = false, bookingClassName = 'ktk-booking' }) {
  const hasGallery = content.gallery.length > 0;
  // Both classic and deferred clients set semanticHeadings only for the initial
  // public snapshot. The gallery can use fresh data before booking JS arrives.
  useEffect(() => {
    if (semanticHeadings || content.pastCampaign) return undefined;
    const detail = { productId: product.id, highlightVideo: product.highlightVideo ?? null };
    window.KTK_PRODUCT_VIDEO = detail;
    window.dispatchEvent(new CustomEvent('ktk:product-video', { detail }));
    return () => {
      if (window.KTK_PRODUCT_VIDEO !== detail) return;
      delete window.KTK_PRODUCT_VIDEO;
      window.dispatchEvent(new CustomEvent('ktk:product-video', { detail: null }));
    };
  }, [semanticHeadings, content.pastCampaign, product.id, product.highlightVideo]);
  const SectionHeading = semanticHeadings ? 'h2' : 'p';
  return (
    <main className="ktk-detail">
      <nav className="ktk-detail__nav" aria-label="Product navigation">
        <StorefrontLink className="ktk-back" navigate={navigate}>
          <span aria-hidden="true">{'\u2190'}</span> All experiences
        </StorefrontLink>
        <span>Local crew. Secure booking.</span>
      </nav>

      <header className="ktk-detail__hero">
        <div className="ktk-detail__intro">
          <h1>{product.name}</h1>
          <p>{content.summary}</p>
        </div>
        {!content.pastCampaign && <div className="ktk-detail__starting-price">
          <span>From</span>
          <strong>{money.format(basePrice)}</strong>
          <small>per person</small>
        </div>}
      </header>

      <div className="ktk-detail__layout">
        <div className="ktk-detail__main">
          <section className="ktk-gallery" aria-label={`${product.name} gallery`}>
            <div className="ktk-gallery__stage">
              {hasGallery ? (
                <ProductImage
                  productId={product.id}
                  imageUrl={content.gallery[activeImage]}
                  role="stage"
                  assetBaseUrl={config.assetBaseUrl}
                  modernEnabled={config.publicGalleryAvif}
                  nativeMedia={config.publicProductMedia}
                  alt={`${product.name} experience`}
                  decoding="async"
                  fetchPriority="high"
                />
              ) : (
                <ProductArt product={product} index={product.id} />
              )}
              <span>{String(activeImage + 1).padStart(2, '0')} / {String(Math.max(content.gallery.length, 1)).padStart(2, '0')}</span>
            </div>
            {content.gallery.length > 1 && (
              <div className="ktk-gallery__thumbs">
                {content.gallery.map((image, index) => (
                  <button
                    className={index === activeImage ? 'is-active' : ''}
                    type="button"
                    key={image}
                    onClick={() => setActiveImage(index)}
                    aria-label={`Show image ${index + 1}`}
                    aria-pressed={index === activeImage}
                  >
                    <ProductImage
                      productId={product.id}
                      imageUrl={image}
                      role="thumbnail"
                      assetBaseUrl={config.assetBaseUrl}
                      modernEnabled={config.publicGalleryAvif}
                      nativeMedia={config.publicProductMedia}
                      thumbnailImages={config.publicGalleryThumbnails}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      fetchPriority="low"
                    />
                  </button>
                ))}
              </div>
            )}
          </section>

          {content.description && (
            <section className="ktk-product-story">
              <div>
                <p className="ktk-eyebrow">The experience</p>
                <h2>Organised chaos,<br />handled locally.</h2>
              </div>
              <p>{content.description}</p>
            </section>
          )}

          {content.highlights.length > 0 && (
            <section className="ktk-inclusions">
              <SectionHeading className="ktk-eyebrow ktk-inclusions__heading">{content.pastCampaign ? `${content.pastCampaign.lastDates[0].slice(0, 4)} inclusions` : 'Inclusions'}</SectionHeading>
              <div className="ktk-highlights">
                {content.highlights.map((highlight, index) => (
                  <article key={highlight}>
                    <span>{String(index + 1).padStart(2, '0')}</span>
                    <p className="ktk-highlights__text">{highlight}</p>
                  </article>
                ))}
              </div>
            </section>
          )}

          {(content.meetingPoint || content.importantInformation.length > 0) && (
            <section className="ktk-practical-info" aria-label="Important product information">
              {content.meetingPoint && (
                <div className="ktk-practical-info__section ktk-practical-info__section--meeting">
                  <p className="ktk-eyebrow">{content.pastCampaign ? `${content.pastCampaign.lastDates[0].slice(0, 4)} meeting point` : 'Meeting point'}</p>
                  {content.meetingPoint.name && <h2>{content.meetingPoint.name}</h2>}
                  {content.meetingPoint.address && <p>{content.meetingPoint.address}</p>}
                  {content.meetingPoint.instructions && (
                    <strong>{content.meetingPoint.instructions}</strong>
                  )}
                  {content.meetingPoint.mapUrl && (
                    <a href={content.meetingPoint.mapUrl} target="_blank" rel="noreferrer">
                      Open in Google Maps <span aria-hidden="true">{'\u2197'}</span>
                    </a>
                  )}
                </div>
              )}
              {content.importantInformation.length > 0 && (
                <div className="ktk-practical-info__section ktk-practical-info__section--important">
                  <SectionHeading className="ktk-eyebrow">Important information</SectionHeading>
                  <ul>
                    {content.importantInformation.map((item) => <li key={item}>{item}</li>)}
                  </ul>
                </div>
              )}
            </section>
          )}

          {cancellationPolicy && (
            <section className="ktk-cancellation-policy">
              <details>
                <summary className="ktk-cancellation-policy__toggle">
                  <span className="ktk-cancellation-policy__heading">
                    <span className="ktk-eyebrow">Booking terms</span>
                    <span className="ktk-cancellation-policy__title" role="heading" aria-level="2">
                      {cancellationPolicy.title}
                    </span>
                  </span>
                  <span className="ktk-cancellation-policy__icon" aria-hidden="true" />
                </summary>
                <div className="ktk-cancellation-policy__content">
                  {cancellationPolicy.summary && <p>{cancellationPolicy.summary}</p>}
                  {Array.isArray(cancellationPolicy.items)
                    && cancellationPolicy.items.length > 0 && (
                    <div className="ktk-cancellation-policy__items">
                      {cancellationPolicy.items.map((item) => (
                        <article key={`${item.title}-${item.description}`}>
                          <strong>{item.title}</strong>
                          <p>{item.description}</p>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              </details>
            </section>
          )}
        </div>
        {content.pastCampaign ? (
          <aside className="ktk-public-booking ktk-past-campaign" aria-label="Past event">
            <h2>{content.pastCampaign.label}</h2>
            <p>{content.pastCampaign.nextDates}</p>
            <StorefrontLink className="ktk-commerce__primary" path="pub-crawl-28" navigate={navigate}>
              <span>View regular Pub Crawl</span><span aria-hidden="true">{'\u2197'}</span>
            </StorefrontLink>
          </aside>
        ) : <aside id="build-your-booking" className={bookingClassName} aria-label="Configure this experience">
          {booking}
        </aside>}
      </div>
    </main>
  );
}

/** The existing public option remains usable until live booking metadata is ready. */
export function PublicProductBooking({ contactUrl }) {
  return <><h2>Bookings</h2><a className="ktk-commerce__primary" href={contactUrl}>Contact us</a></>;
}
