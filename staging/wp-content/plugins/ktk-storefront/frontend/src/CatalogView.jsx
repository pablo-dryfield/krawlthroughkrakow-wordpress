import React from 'react';

/** Shared presentation only. PHP templates are generated from this exact tree. */
export const FEATURED_CATALOG_NAMES = Object.freeze(['Pub Crawl', 'Boat Party', 'Food Tour Krakow']);

export default function CatalogView({ products, productCount = products.length, featuredProducts, firstExperience, firstImageIndex, showCatalog, navigate, StorefrontLink, ProductCardMedia, getProductContent, money }) {
  return (
    <main className="ktk-catalog-page">
      <section className="ktk-hero">
        <div className="ktk-hero__glow" aria-hidden="true" />
        <div className="ktk-hero__grid">
          <div className="ktk-hero__content">
            <p className="ktk-eyebrow">Krakow, but louder</p>
              <div className="ktk-hero__headline">
                <div className="ktk-hero__pick-row">
                  <span className="ktk-hero__pick-word">Pick</span>
                  <div className="ktk-hero__beer-pong">
                    <svg
                      className="ktk-hero__motion-lines"
                      viewBox="0 0 150 110"
                      aria-hidden="true"
                    >
                      <defs>
                        <linearGradient id="ktk-motion-fade" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
                          <stop offset="0.48" stopColor="#ffffff" stopOpacity="0.34" />
                          <stop offset="1" stopColor="#ffd35a" stopOpacity="0.92" />
                        </linearGradient>
                      </defs>
                      <path
                        className="ktk-hero__motion-streak ktk-hero__motion-streak--long"
                        d="M7 13 C34 17 58 31 78 55"
                      />
                      <path
                        className="ktk-hero__motion-streak ktk-hero__motion-streak--medium"
                        d="M2 35 C28 38 49 49 66 68"
                      />
                      <path
                        className="ktk-hero__motion-streak ktk-hero__motion-streak--short"
                        d="M24 2 C44 9 61 20 74 36"
                      />
                    </svg>
                    <div className="ktk-hero__stamp" role="img" aria-label={`${productCount} activities`}>
                      <svg viewBox="0 0 100 100" aria-hidden="true">
                    <defs>
                      <radialGradient id="ktk-ball-fill" cx="30%" cy="24%" r="76%">
                        <stop offset="0" stopColor="#ffd96a" />
                        <stop offset="0.44" stopColor="#ffbd2f" />
                        <stop offset="0.78" stopColor="#f29a12" />
                        <stop offset="1" stopColor="#d97800" />
                      </radialGradient>
                      <radialGradient id="ktk-ball-highlight" cx="50%" cy="50%" r="50%">
                        <stop offset="0" stopColor="#ffffff" stopOpacity="0.6" />
                        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
                      </radialGradient>
                      <filter id="ktk-ball-shadow" x="-30%" y="-30%" width="160%" height="175%">
                        <feDropShadow
                          dx="0"
                          dy="5"
                          stdDeviation="4"
                          floodColor="#000000"
                          floodOpacity="0.38"
                        />
                      </filter>
                    </defs>
                    <circle
                      className="ktk-hero__stamp-ball"
                      cx="50"
                      cy="50"
                      r="47"
                      filter="url(#ktk-ball-shadow)"
                    />
                    <ellipse
                      className="ktk-hero__stamp-glow"
                      cx="31"
                      cy="25"
                      rx="23"
                      ry="15"
                    />
                    <path
                      className="ktk-hero__stamp-seam"
                      d="M16 67 C37 79 68 80 86 65"
                    />
                    <text className="ktk-hero__stamp-count" x="50" y="52">
                      {productCount}
                    </text>
                    <text className="ktk-hero__stamp-label" x="50" y="65">
                      <tspan x="50">Activities</tspan>
                    </text>
                      </svg>
                    </div>
                    <div className="ktk-hero__cup" aria-hidden="true">
                      <svg viewBox="0 0 240 320">
                    <defs>
                      <linearGradient id="ktk-cup-red" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0" stopColor="#8f001d" />
                        <stop offset="0.2" stopColor="#d90d35" />
                        <stop offset="0.52" stopColor="#f22a49" />
                        <stop offset="0.78" stopColor="#c4082e" />
                        <stop offset="1" stopColor="#6f0018" />
                      </linearGradient>
                      <linearGradient id="ktk-cup-lip" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="#ffffff" />
                        <stop offset="0.55" stopColor="#f1e9e6" />
                        <stop offset="1" stopColor="#a99f9d" />
                      </linearGradient>
                      <radialGradient id="ktk-cup-opening" cx="50%" cy="35%" r="70%">
                        <stop offset="0" stopColor="#ffd978" />
                        <stop offset="0.58" stopColor="#d88a0b" />
                        <stop offset="1" stopColor="#6f3000" />
                      </radialGradient>
                    </defs>
                    <path
                      className="ktk-hero__cup-body"
                      d="M29 58 C49 73 191 73 211 58 L182 272 C178 291 62 291 58 272 Z"
                    />
                    <path
                      className="ktk-hero__cup-collar"
                      d="M31 63 C58 78 182 78 209 63 L204 93 C172 108 68 108 36 93 Z"
                    />
                    <path
                      className="ktk-hero__cup-side-shadow"
                      d="M172 76 C188 77 201 71 208 65 L181 270 C179 282 162 286 149 287 C168 232 176 151 172 76 Z"
                    />
                    <path
                      className="ktk-hero__cup-base"
                      d="M58 269 C81 281 159 281 182 269 L179 293 C166 309 74 309 61 293 Z"
                    />
                    <ellipse className="ktk-hero__cup-base-edge" cx="120" cy="291" rx="59" ry="13" />
                    <ellipse className="ktk-hero__cup-rim" cx="120" cy="56" rx="96" ry="31" />
                    <ellipse className="ktk-hero__cup-opening" cx="120" cy="55" rx="82" ry="20" />
                    <ellipse className="ktk-hero__cup-inner-glow" cx="120" cy="50" rx="67" ry="10" />
                    <path
                      className="ktk-hero__cup-foam"
                      d="M43 52 C68 40 171 39 197 52 C174 49 153 50 135 54 C108 59 77 58 43 52 Z"
                    />
                    <circle className="ktk-hero__cup-beer-bubble" cx="77" cy="49" r="2.5" />
                    <circle className="ktk-hero__cup-beer-bubble ktk-hero__cup-beer-bubble--soft" cx="106" cy="45" r="1.8" />
                    <circle className="ktk-hero__cup-beer-bubble" cx="151" cy="49" r="2.2" />
                    <path className="ktk-hero__cup-band" d="M35 96 C72 111 168 111 205 96" />
                    <path className="ktk-hero__cup-band" d="M45 179 C80 193 160 193 195 179" />
                    <path className="ktk-hero__cup-band" d="M57 268 C84 279 156 279 183 268" />
                    <path className="ktk-hero__cup-shine" d="M65 91 C61 142 68 221 82 259" />
                    <path className="ktk-hero__cup-shine-soft" d="M78 87 C76 126 80 169 86 197" />
                    <text className="ktk-hero__cup-mark" x="120" y="151">0.4 l</text>
                    <text className="ktk-hero__cup-mark ktk-hero__cup-mark--lower" x="120" y="239">0.2 l</text>
                      </svg>
                    </div>
                  </div>
                </div>
              <h1 className="ktk-hero__title">
                <span>Your</span>
                <em>Story.</em>
              </h1>
            </div>
            <p className="ktk-hero__copy">
              Pub crawls, private chaos and group experiences, built by the people who know Krakow after dark.
            </p>
            <div className="ktk-hero__actions">
              <a className="ktk-hero__primary" href="#ktk-catalog-title" onClick={showCatalog}>
                Explore experiences
                <span aria-hidden="true">{'\u2193'}</span>
              </a>
              {firstExperience && (
                <StorefrontLink
                  className="ktk-hero__secondary"
                  path={firstExperience.slug}
                  navigate={navigate}
                >
                  Start with a classic
                  <span aria-hidden="true">{'\u2197'}</span>
                </StorefrontLink>
              )}
            </div>
            <ul className="ktk-hero__signals" aria-label="Store benefits">
              <li>Local crew</li>
              <li>Book in minutes</li>
              <li>Built for groups</li>
            </ul>
          </div>

          <aside className="ktk-hero__deck" aria-label="Featured Krakow experiences">
            <div className="ktk-hero__deck-heading">
              <span>Tonight's shortlist</span>
              <strong>Choose your energy</strong>
            </div>
            <div className="ktk-hero__tickets">
              {featuredProducts.map((product, index) => (
                <StorefrontLink
                  className={`ktk-hero-ticket ktk-hero-ticket--${index + 1}`}
                  key={product.id}
                  path={product.slug}
                  navigate={navigate}
                >
                  <span className="ktk-hero-ticket__index">0{index + 1}</span>
                  <span className="ktk-hero-ticket__main">
                    <small>{product.productType?.name || 'Krakow experience'}</small>
                    <strong>{product.name}</strong>
                  </span>
                  <span className="ktk-hero-ticket__price">
                    <small>{Number(product.price.amount) > 0 ? 'from' : 'open'}</small>
                    <strong>
                      {Number(product.price.amount) > 0 ? money.format(product.price.amount) : 'See options'}
                    </strong>
                  </span>
                  <span className="ktk-hero-ticket__arrow" aria-hidden="true">{'\u2197'}</span>
                </StorefrontLink>
              ))}
            </div>
            <div className="ktk-hero__deck-footer" aria-hidden="true">
              <span>Plans are overrated.</span>
              <strong>Krakow isn't.</strong>
            </div>
          </aside>
        </div>

        <a className="ktk-hero__scroll" href="#ktk-catalog-title" onClick={showCatalog}>
          <span>Scroll to explore</span>
          <i aria-hidden="true">{'\u2193'}</i>
        </a>
      </section>

      <section className="ktk-catalog" aria-labelledby="ktk-catalog-title">
        <div className="ktk-section-heading">
          <h2 id="ktk-catalog-title">Choose the energy</h2>
        </div>
        <div className="ktk-product-grid">
          {products.map((product, index) => {
            const pastCampaign = getProductContent(product).pastCampaign;
            return (
            <article className="ktk-product-card" key={product.id}>
              <ProductCardMedia product={product} index={index} priority={index === firstImageIndex} navigate={navigate} />
              <div className="ktk-product-card__body">
                <p>{product.productType?.name || 'Experience'}</p>
                <h3><StorefrontLink path={product.slug} navigate={navigate}>{product.name}</StorefrontLink></h3>
                <div className="ktk-product-card__footer">
                  <strong>{pastCampaign ? 'Past event - next dates TBA' : `From ${money.format(product.price.amount)}`}</strong>
                  <StorefrontLink path={product.slug} navigate={navigate} aria-label={`View ${product.name}`}>
                    View <span>{'\u2197'}</span>
                  </StorefrontLink>
                </div>
              </div>
            </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}
