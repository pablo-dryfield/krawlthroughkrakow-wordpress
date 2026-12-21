import React, { useEffect, useRef, useState } from 'react';
import { groupProducts, successGroupKey, visibleActivityOffer } from './product-groups';
import { catalogCoverImage, responsiveCatalogImage } from './responsive-catalog-images';

function Arrow() {
  return (
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25">
      <path d="M3 12h17M13 5l7 7-7 7" />
    </svg>
  );
}

function ActivityOffer({ offer }) {
  const [feedback, setFeedback] = useState('');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(offer.code);
      setFeedback('Copied!');
    } catch {
      setFeedback('Select the code to copy it manually.');
    }
  };
  return (
    <div className="ktk-picks__offer">
      <div>
        <strong>{offer.headline}</strong>
        <p>{offer.storewide ? 'Enter this code in your cart.'
          : offer.partial ? 'Enter this code in your cart for the marked activities.'
          : 'Enter this code in your cart for the activities below.'}</p>
        {offer.conditions && <small>{offer.conditions}</small>}
      </div>
      <div className="ktk-picks__coupon">
        <code>{offer.code}</code>
        <button type="button" onClick={copy} aria-label="Copy discount code">
          <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <rect x="7" y="6" width="10" height="12" rx="1.5" />
            <path d="M4.5 14H3V2h10v1.5" />
          </svg>
          <span role="status">{feedback || 'Copy'}</span>
        </button>
      </div>
    </div>
  );
}

export default function SuccessActivities({ items, discount, getJson, assetBaseUrl, money, navigate, SuccessLink, observe }) {
  const [result, setResult] = useState(null);
  const grid = useRef(null);
  useEffect(() => {
    if (!items?.length) return undefined;
    const controller = new AbortController();
    Promise.all([getJson('/products', controller.signal), getJson('/product-groups', controller.signal)])
      .then(([{ products }, groups]) => {
        const key = successGroupKey(groups, items);
        const activities = groupProducts(groups, key, products, items);
        if (!controller.signal.aborted) setResult({ items, activities, key });
      })
      .catch(() => {
        // A failed catalogue read must never interrupt the receipt or trigger payment retries.
        if (!controller.signal.aborted) setResult(null);
      });
    return () => controller.abort();
  }, [items, getJson]);

  const activities = result && result.items === items ? result.activities : [];
  const showActivities = activities.length > 0;
  const [, refresh] = useState(0);
  useEffect(() => {
    if (!discount?.validTo) return undefined;
    let timer;
    const expire = () => {
      const remaining = Date.parse(discount.validTo) - Date.now();
      if (remaining > 0) timer = setTimeout(expire, Math.min(remaining, 2147483647));
      else refresh(count => count + 1);
    };
    expire();
    return () => clearTimeout(timer);
  }, [discount?.validTo]);
  const offer = visibleActivityOffer(discount, activities);
  const onClick = content => observe(result.key, content);
  useEffect(() => {
    if (!showActivities || !grid.current || !window.IntersectionObserver) return undefined;
    let visible = false;
    let recorded = false;
    const onVisible = () => {
      if (!visible || recorded || document.hidden || window.KTK_ANALYTICS_CONSENT !== true) return;
      recorded = true;
      observe(result.key);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      onVisible();
    });
    observer.observe(grid.current);
    window.addEventListener('ktk:analytics-consent', onVisible);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      observer.disconnect();
      window.removeEventListener('ktk:analytics-consent', onVisible);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [showActivities, observe, result]);
  return (
    <>
      <footer className="ktk-success__footer" id={showActivities ? undefined : 'more-activities'}>
        <p>Keep your booking reference handy when you arrive.</p>
        {!showActivities && (items ? (
          <SuccessLink className="ktk-commerce__primary" navigate={navigate}>
            Explore more experiences
          </SuccessLink>
        ) : (
          <button className="ktk-commerce__primary" type="button" onClick={() => navigate('')}>
            Explore more experiences
          </button>
        ))}
      </footer>

      {showActivities && (
        <section id="more-activities" className="ktk-picks" aria-labelledby="ktk-picks-title">
          <div className="ktk-picks__heading">
            <p className="ktk-eyebrow">Our local picks</p>
            <h2 id="ktk-picks-title">What’s next in <span>Krakow?</span></h2>
          </div>
          <SuccessLink navigate={navigate} className="ktk-picks__all" observe={onClick}>
            View all activities <Arrow />
          </SuccessLink>
          {offer && <ActivityOffer key={offer.code} offer={offer} />}
          <div className="ktk-picks__grid" ref={grid}>
            {activities.map((product, index) => {
              const cover = catalogCoverImage(product);
              const amount = Number(product.price?.amount);
              const minimum = Number(product.config?.minParticipants);
              return (
                <SuccessLink key={product.slug} path={product.slug} navigate={navigate} className="ktk-picks__card" observe={onClick}>
                  <img
                    src={cover}
                    {...responsiveCatalogImage(product.id, cover, index, assetBaseUrl)}
                    sizes="(max-width: 680px) 100vw, (max-width: 1140px) 50vw, (max-width: 1488px) 25vw, 345px"
                    loading="lazy"
                    decoding="async"
                    alt=""
                  />
                  {minimum > 1 && <span className="ktk-picks__minimum">{minimum}+ guests</span>}
                  {offer?.partial && offer.eligible.has(Number(product.id)) && (
                    <span className="ktk-picks__applies">Code applies</span>
                  )}
                  <h3>{product.name}</h3>
                  {amount > 0 && product.price.currency === 'PLN'
                    ? <p>From <strong>{money.format(amount)}</strong></p>
                    : <p>See options</p>}
                  <span className="ktk-picks__arrow"><Arrow /></span>
                </SuccessLink>
              );
            })}
          </div>
        </section>
      )}
    </>
  );
}
