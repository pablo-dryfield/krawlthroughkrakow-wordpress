<?php
if ( ! defined( 'ABSPATH' ) ) { exit; }

final class KTK_Storefront_Public_Content {
	const VERSION = '2026.11.13.3';

	private static function compact( $values ) {
		return array_values( array_unique( array_filter( $values, function ( $value ) {
			return is_string( $value ) && '' !== trim( $value );
		} ) ) );
	}

	private static function first_text( ...$values ) {
		foreach ( $values as $value ) {
			if ( is_string( $value ) && '' !== $value ) { return $value; }
		}
		return '';
	}

	private static function mapped( $product ) {
		static $fallbacks;
		if ( null === $fallbacks ) {
			$fallbacks = json_decode( file_get_contents( __DIR__ . '/product-content-fallbacks.json' ), true );
			$fallbacks = is_array( $fallbacks ) ? $fallbacks : array();
		}
		return $fallbacks[ $product['slug'] ?? '' ] ?? array();
	}

	public static function past_campaign( $product, $today = null ) {
		$campaign = self::mapped( $product )['pastCampaign'] ?? null;
		if ( ! $campaign || (int) ( $product['id'] ?? 0 ) !== $campaign['productId'] ) { return null; }
		$availability = $product['config']['availability'] ?? array();
		$dates = $availability['allowedDates'] ?? null;
		if ( ( $availability['dateMode'] ?? '' ) !== 'allowed_dates' || ! is_array( $dates )
			|| count( $dates ) !== count( $campaign['lastDates'] )
			|| array_diff( $campaign['lastDates'], $dates ) ) { return null; }
		$today = $today ?? ( new DateTimeImmutable( 'now', new DateTimeZone( 'Europe/Warsaw' ) ) )->format( 'Y-m-d' );
		if ( ! preg_match( '/^\d{4}-\d{2}-\d{2}$/', $today ) ) { return null; }
		foreach ( $campaign['lastDates'] as $date ) { if ( $date >= $today ) { return null; } }
		if ( isset( $availability['dateOverrides'] ) && ! is_array( $availability['dateOverrides'] ) ) { return null; }
		foreach ( $availability['dateOverrides'] ?? array() as $rule ) {
			if ( ( $rule['enabled'] ?? true ) !== false && ! in_array( $rule['mode'] ?? '', array( 'blocked', 'closed' ), true )
				&& ( $rule['date'] ?? '' ) >= $today ) { return null; }
		}
		return $campaign;
	}

	public static function resolve( $product ) {
		$mapped = self::mapped( $product );
		$past_campaign = self::past_campaign( $product );
		$configured = is_array( $product['config']['content'] ?? null ) ? $product['config']['content'] : array();
		$images = array();
		foreach ( ( $product['images'] ?? array() ) as $image ) {
			$images[] = is_array( $image ) ? ( $image['url'] ?? '' ) : $image;
		}
		$gallery = self::compact( array_merge( $images, array( $product['imageUrl'] ?? '' ), $mapped['gallery'] ?? array() ) );
		$highlights = ! empty( $configured['highlights'] ) && is_array( $configured['highlights'] ) ? $configured['highlights']
			: ( ! empty( $product['highlights'] ) && is_array( $product['highlights'] ) ? $product['highlights'] : ( $mapped['highlights'] ?? array() ) );
		$meeting = is_array( $configured['meetingPoint'] ?? null ) ? $configured['meetingPoint'] : null;
		if ( null !== $meeting ) {
			$normalized = array();
			foreach ( array( 'name', 'address', 'instructions', 'mapUrl' ) as $key ) {
				$normalized[ $key ] = trim( (string) ( $meeting[ $key ] ?? '' ) );
			}
			$meeting = $normalized;
		}
		return array(
			'kicker' => self::first_text( $configured['kicker'] ?? '', $product['kicker'] ?? '', $mapped['kicker'] ?? '', $product['productType']['name'] ?? '', 'Krakow experience' ),
			'summary' => self::first_text( $past_campaign['summary'] ?? '', $configured['summary'] ?? '', $product['summary'] ?? '', $mapped['summary'] ?? '', 'A locally operated Krakow experience, ready to become the best part of your trip.' ),
			'description' => self::first_text( $past_campaign['description'] ?? '', $configured['description'] ?? '', $product['description'] ?? '', $mapped['description'] ?? '' ),
			'highlights' => $highlights,
			'importantInformation' => self::compact( is_array( $configured['importantInformation'] ?? null ) ? $configured['importantInformation'] : array() ),
			'meetingPoint' => $meeting,
			'gallery' => $gallery,
			'checkoutUrl' => self::first_text( $product['checkoutUrl'] ?? '', $mapped['checkoutUrl'] ?? '', 'https://krawlthroughkrakow.com/store' ),
			'pastCampaign' => $past_campaign,
		);
	}

	public static function render( $data ) {
		if ( ! is_array( $data ) || ! in_array( $data['kind'] ?? '', array( 'product','catalog','not-found' ), true ) ) { return ''; }
		ob_start();
		?><div id="ktk-storefront-public-content" class="ktk-app" data-public-content="<?php echo esc_attr( self::VERSION ); ?>"><?php
		if ( 'not-found' === $data['kind'] ) { self::not_found(); }
		elseif ( 'product' === $data['kind'] ) { self::product( $data ); } else { self::catalog( $data['products'] ); }
		?></div><?php
		return ob_get_clean();
	}

	private static function not_found() {
		?><main class="ktk-catalog ktk-public-catalog ktk-public-not-found" data-public-error="not-found">
			<header class="ktk-public-catalog__heading">
				<h1>Experience not found</h1>
				<p>We couldn't find the experience at this address. Browse our current experiences, or contact our local team if you need help with a link.</p>
				<p><a class="ktk-not-found__link" href="<?php echo esc_url( home_url( '/store2/' ) ); ?>">Browse current experiences</a></p>
				<p><a class="ktk-not-found__link" href="<?php echo esc_url( home_url( '/contact/' ) ); ?>">Contact our local team</a></p>
			</header>
		</main><?php
	}

	private static function price( $product ) {
		$amount = $product['price']['amount'] ?? null;
		if ( ! is_numeric( $amount ) || ! is_finite( (float) $amount ) || $amount < 0 ) { return ''; }
		return strtoupper( (string) ( $product['price']['currency'] ?? 'PLN' ) ) . ' ' . number_format( (float) $amount, 2, '.', ',' );
	}

	private static function catalog( $products ) {
		?><main class="ktk-catalog ktk-public-catalog">
			<header class="ktk-public-catalog__heading"><h1>Krakow experiences</h1><p>Pub crawls, private chaos and group experiences, built by the people who know Krakow after dark.</p></header>
			<div class="ktk-product-grid">
			<?php $first_image = true; foreach ( array_values( $products ) as $index => $product ) {
				$url = home_url( '/store2/' . $product['slug'] . '/' );
				$content = self::resolve( $product ); ?>
				<article class="ktk-product-card">
					<?php if ( ! empty( $content['gallery'] ) ) { $cover = ! empty( $product['imageUrl'] ) ? $product['imageUrl'] : $content['gallery'][0]; $priority = $first_image; $first_image = false; ?><a class="ktk-product-card__media" href="<?php echo esc_url( $url ); ?>" aria-label="<?php echo esc_attr( $product['name'] ); ?>"><img src="<?php echo esc_url( $cover ); ?>" alt="<?php echo esc_attr( $product['name'] . ' experience in Krakow' ); ?>" loading="<?php echo $priority ? 'eager' : 'lazy'; ?>"<?php echo $priority ? ' fetchpriority="high" data-no-lazy="1"' : ''; ?> decoding="async"<?php echo self::catalog_image_attributes( $product, $cover, $index ); ?>></a><?php } ?>
					<div class="ktk-product-card__body"><p><?php echo esc_html( $product['productType']['name'] ?? 'Experience' ); ?></p>
						<h2><a href="<?php echo esc_url( $url ); ?>"><?php echo esc_html( $product['name'] ); ?></a></h2>
						<div class="ktk-product-card__footer"><strong><?php echo esc_html( $content['pastCampaign'] ? 'Past event - next dates TBA' : ( self::price( $product ) ? 'From ' . self::price( $product ) : '' ) ); ?></strong><a href="<?php echo esc_url( $url ); ?>">View <span aria-hidden="true">&#8599;</span></a></div>
					</div>
				</article>
			<?php } ?>
			</div>
		</main><?php
	}

	public static function catalog_avif_configuration() {
		$file = __DIR__ . '/class-ktk-storefront-catalog-avif.php';
		if ( ! is_file( $file ) || is_link( $file ) || hash_file( 'sha256', $file ) !== '6d120f3e6bf77b38709cfeafebfd092a250213f937abb3d6a32d1e4711e54d9e' ) { return null; }
		require_once $file;
		return class_exists( 'KTK_Storefront_Catalog_AVIF' ) ? KTK_Storefront_Catalog_AVIF::configuration() : null;
	}

	public static function catalog_avif_picture( $html, $product, $url, $asset_base ) {
		if ( null === self::catalog_avif_configuration() ) { return $html; }
		return KTK_Storefront_Catalog_AVIF::picture( $html, $product['id'] ?? null, $url, $asset_base );
	}

	public static function catalog_image_attributes( $product, $url, $index, $asset_base = '' ) {
		$fallback = ' width="640" height="420"';
		if ( ! is_string( $url ) || ! is_int( $index ) || $index < 0 ) { return $fallback; }
		if ( '' === $asset_base && defined( 'KTK_STOREFRONT_URL' ) ) { $asset_base = KTK_STOREFRONT_URL . 'assets/'; }
		if ( ! is_string( $asset_base ) || ! str_ends_with( $asset_base, '/' ) || preg_match( '/[\s,]/', $asset_base ) || ! filter_var( $asset_base, FILTER_VALIDATE_URL ) ) { return $fallback; }
		$parts = parse_url( $asset_base );
		if ( ! in_array( $parts['scheme'] ?? '', array( 'http', 'https' ), true ) || isset( $parts['user'] ) || isset( $parts['pass'] ) || isset( $parts['query'] ) || isset( $parts['fragment'] ) ) { return $fallback; }
		static $manifest;
		if ( null === $manifest ) { $manifest = json_decode( @file_get_contents( __DIR__ . '/catalog-image-sizes.json' ) ?: '', true ) ?: array(); }
		$image = $manifest['images'][ $url ] ?? null;
		if ( ! is_array( $image ) || ! in_array( $product['id'] ?? null, array( $image['productId'], (string) $image['productId'] ), true ) ) { return $fallback; }
		$candidates = array();
		foreach ( $image['variants'] as $variant ) { $candidates[] = $asset_base . $variant['path'] . ' ' . $variant['width'] . 'w'; }
		$candidates[] = $url . ' ' . $image['width'] . 'w';
		return ' srcset="' . esc_attr( implode( ', ', $candidates ) ) . '" sizes="' . esc_attr( $manifest['sizes'][ $index % 5 < 2 ? 'featured' : 'normal' ] ) . '" width="' . (int) $image['width'] . '" height="' . (int) $image['height'] . '"';
	}

	private static function image_attributes( $product, $url, $asset_base = '' ) {
		$fallback = ' width="1200" height="750"';
		if ( in_array( $product['id'] ?? null, array( 32, '32' ), true ) && null !== self::responsive_gallery_configuration() ) {
			if ( '' === $asset_base ) { $asset_base = KTK_STOREFRONT_URL . 'assets/'; }
			$attributes = KTK_Storefront_Product_Responsive::image_attributes( $product['id'], $url, 'stage', $asset_base );
			return '' !== $attributes ? $attributes : $fallback;
		}
		if ( ! in_array( $product['id'] ?? null, array( 28, '28' ), true ) || ! is_string( $url ) ) { return $fallback; }
		if ( '' === $asset_base && defined( 'KTK_STOREFRONT_URL' ) ) { $asset_base = KTK_STOREFRONT_URL . 'assets/'; }
		if ( ! is_string( $asset_base ) || ! str_ends_with( $asset_base, '/' ) || preg_match( '/[\s,]/', $asset_base ) || ! filter_var( $asset_base, FILTER_VALIDATE_URL ) ) { return $fallback; }
		$parts = parse_url( $asset_base );
		if ( ! in_array( $parts['scheme'] ?? '', array( 'http', 'https' ), true ) || isset( $parts['user'] ) || isset( $parts['pass'] ) || isset( $parts['query'] ) || isset( $parts['fragment'] ) ) { return $fallback; }
		static $manifest;
		if ( null === $manifest ) {
			$manifest = json_decode( @file_get_contents( __DIR__ . '/product-image-sizes.json' ) ?: '', true );
			$manifest = is_array( $manifest ) ? $manifest : array();
		}
		$image = $manifest['images'][ $url ] ?? null;
		if ( ! is_array( $image ) || empty( $image['variants'] ) || empty( $manifest['sizes']['stage'] ) ) { return $fallback; }
		$candidates = array();
		foreach ( $image['variants'] as $variant ) {
			$candidates[] = $asset_base . $variant['path'] . ' ' . $variant['width'] . 'w';
		}
		$candidates[] = $url . ' ' . $image['width'] . 'w';
		return ' srcset="' . esc_attr( implode( ', ', $candidates ) ) . '" sizes="' . esc_attr( $manifest['sizes']['stage'] ) . '" width="' . (int) $image['width'] . '" height="' . (int) $image['height'] . '"';
	}

	public static function responsive_gallery_configuration() {
		$file = __DIR__ . '/class-ktk-storefront-product-responsive.php';
		if ( ! is_file( $file ) || is_link( $file ) || hash_file( 'sha256', $file ) !== 'f73a3775593bedbf53fefd24053ad169d7c9209d2bfc98f724c891c5542d26d0' ) { return null; }
		require_once $file;
		return class_exists( 'KTK_Storefront_Product_Responsive' ) ? KTK_Storefront_Product_Responsive::configuration() : null;
	}

	public static function avif_gallery_ready() {
		$file = __DIR__ . '/class-ktk-storefront-product-avif.php';
		if ( ! is_file( $file ) || is_link( $file ) || hash_file( 'sha256', $file ) !== '9826e5c1b7cbe1ec14fc0f010634f8085039051ef7f8eac54b39d8d4fbe34fbc' ) { return false; }
		require_once $file;
		return class_exists( 'KTK_Storefront_Product_AVIF' ) && KTK_Storefront_Product_AVIF::ready();
	}

	public static function avif_gallery_picture( $image_html, $product, $url, $asset_base = '' ) {
		if ( in_array( $product['id'] ?? null, array( 32, '32' ), true ) && null !== self::responsive_gallery_configuration() ) {
			if ( '' === $asset_base ) { $asset_base = KTK_STOREFRONT_URL . 'assets/'; }
			return KTK_Storefront_Product_Responsive::picture( $image_html, $product['id'], $url, 'stage', $asset_base );
		}
		if ( ! self::avif_gallery_ready() ) { return $image_html; }
		if ( '' === $asset_base && defined( 'KTK_STOREFRONT_URL' ) ) { $asset_base = KTK_STOREFRONT_URL . 'assets/'; }
		return KTK_Storefront_Product_AVIF::picture( $image_html, $product['id'] ?? null, $url, 'stage', $asset_base );
	}

	private static function product( $data ) {
		$product = $data['product']; $content = self::resolve( $product );
		?><main class="ktk-detail">
			<nav class="ktk-detail__nav" aria-label="Product navigation"><a class="ktk-back" href="<?php echo esc_url( home_url( '/store2/' ) ); ?>"><span aria-hidden="true">&#8592;</span> All experiences</a><span>Local crew. Secure booking.</span></nav>
			<header class="ktk-detail__hero"><div class="ktk-detail__intro"><h1><?php echo esc_html( $product['name'] ); ?></h1><p><?php echo esc_html( $content['summary'] ); ?></p></div>
			<?php if ( ! $content['pastCampaign'] && self::price( $product ) ) { ?><div class="ktk-detail__starting-price"><span>From</span><strong><?php echo esc_html( self::price( $product ) ); ?></strong><small>per person</small></div><?php } ?></header>
			<div class="ktk-detail__layout"><div class="ktk-detail__main">
				<?php if ( ! empty( $content['gallery'] ) ) { ?><section class="ktk-gallery" aria-label="<?php echo esc_attr( $product['name'] . ' gallery' ); ?>"><div class="ktk-gallery__stage"><?php $image_html = '<img src="' . esc_url( $content['gallery'][0] ) . '" alt="' . esc_attr( $product['name'] . ' experience' ) . '" decoding="async" fetchpriority="high" data-no-lazy="1"' . self::image_attributes( $product, $content['gallery'][0], $data['assetBaseUrl'] ?? '' ) . '>'; echo self::avif_gallery_picture( $image_html, $product, $content['gallery'][0], $data['assetBaseUrl'] ?? '' ); ?></div></section><?php } ?>
				<?php if ( $content['description'] ) { ?><section class="ktk-product-story"><div><p class="ktk-eyebrow">The experience</p><h2>Organised chaos,<br>handled locally.</h2></div><p><?php echo esc_html( $content['description'] ); ?></p></section><?php } ?>
				<?php if ( ! empty( $content['highlights'] ) ) { ?><section class="ktk-inclusions"><h2 class="ktk-eyebrow ktk-inclusions__heading"><?php echo esc_html( $content['pastCampaign'] ? substr( $content['pastCampaign']['lastDates'][0], 0, 4 ) . ' inclusions' : 'Inclusions' ); ?></h2><div class="ktk-highlights">
					<?php foreach ( $content['highlights'] as $index => $highlight ) { ?><article><span><?php echo esc_html( str_pad( (string) ( $index + 1 ), 2, '0', STR_PAD_LEFT ) ); ?></span><p class="ktk-highlights__text"><?php echo esc_html( $highlight ); ?></p></article><?php } ?>
				</div></section><?php } ?>
				<?php if ( $content['meetingPoint'] || $content['importantInformation'] ) { ?><section class="ktk-practical-info" aria-label="Important product information">
					<?php if ( $content['meetingPoint'] ) { $meeting = $content['meetingPoint']; ?><div class="ktk-practical-info__section ktk-practical-info__section--meeting"><p class="ktk-eyebrow"><?php echo esc_html( $content['pastCampaign'] ? substr( $content['pastCampaign']['lastDates'][0], 0, 4 ) . ' meeting point' : 'Meeting point' ); ?></p>
						<?php if ( $meeting['name'] ) { ?><h2><?php echo esc_html( $meeting['name'] ); ?></h2><?php } ?>
						<?php if ( $meeting['address'] ) { ?><p><?php echo esc_html( $meeting['address'] ); ?></p><?php } ?>
						<?php if ( $meeting['instructions'] ) { ?><strong><?php echo esc_html( $meeting['instructions'] ); ?></strong><?php } ?>
						<?php if ( $meeting['mapUrl'] ) { ?><a href="<?php echo esc_url( $meeting['mapUrl'] ); ?>" target="_blank" rel="noreferrer">Open in Google Maps <span aria-hidden="true">&#8599;</span></a><?php } ?>
					</div><?php } ?>
					<?php if ( $content['importantInformation'] ) { ?><div class="ktk-practical-info__section ktk-practical-info__section--important"><h2 class="ktk-eyebrow">Important information</h2><ul><?php foreach ( $content['importantInformation'] as $item ) { ?><li><?php echo esc_html( $item ); ?></li><?php } ?></ul></div><?php } ?>
				</section><?php } ?>
				<?php if ( ! empty( $data['cancellationPolicy']['title'] ) ) { $policy = $data['cancellationPolicy']; ?><section class="ktk-cancellation-policy"><details><summary class="ktk-cancellation-policy__toggle"><span class="ktk-cancellation-policy__heading"><span class="ktk-eyebrow">Booking terms</span><span class="ktk-cancellation-policy__title" role="heading" aria-level="2"><?php echo esc_html( $policy['title'] ); ?></span></span><span class="ktk-cancellation-policy__icon" aria-hidden="true"></span></summary><div class="ktk-cancellation-policy__content"><?php if ( ! empty( $policy['summary'] ) ) { ?><p><?php echo esc_html( $policy['summary'] ); ?></p><?php } ?><?php foreach ( ( $policy['items'] ?? array() ) as $item ) { ?><article><strong><?php echo esc_html( $item['title'] ?? '' ); ?></strong><p><?php echo esc_html( $item['description'] ?? '' ); ?></p></article><?php } ?></div></details></section><?php } ?>
			</div><?php if ( $content['pastCampaign'] ) { ?><aside class="ktk-public-booking ktk-past-campaign" aria-label="Past event"><h2><?php echo esc_html( $content['pastCampaign']['label'] ); ?></h2><p><?php echo esc_html( $content['pastCampaign']['nextDates'] ); ?></p><a class="ktk-commerce__primary" href="<?php echo esc_url( home_url( '/store2/pub-crawl-28/' ) ); ?>"><span>View regular Pub Crawl</span><span aria-hidden="true">&#8599;</span></a></aside><?php } else { ?><aside class="ktk-public-booking"><h2>Bookings</h2><a class="ktk-commerce__primary" href="<?php echo esc_url( home_url( '/contact/' ) ); ?>">Contact us</a></aside><?php } ?></div>
		</main><?php
	}
}
