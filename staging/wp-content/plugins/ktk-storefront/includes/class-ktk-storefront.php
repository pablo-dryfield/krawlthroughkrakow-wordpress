<?php

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

require_once __DIR__ . '/class-ktk-storefront-public-content.php';
if ( is_file( __DIR__ . '/class-ktk-storefront-catalog-view.php' ) ) { require_once __DIR__ . '/class-ktk-storefront-catalog-view.php'; }

final class KTK_Storefront {
	const QUERY_FLAG = 'ktk_storefront';
	const QUERY_PATH = 'ktk_storefront_path';
	const REST_NAMESPACE = 'ktk-storefront/v1';
	const CACHE_TTL = 300;
	// Dedicated verified staging stream; the identity guard below excludes production.
	const STAGING_GA4_MEASUREMENT_ID = 'G-83YXQK49KB';
	private static $missing_products = array();
	private static $public_product_policies = array();
	private static $empty_product_forms_dequeued = false;
	private static $campaign_product_response_buffered = false;

	public static function boot() {
		self::register_meta_ordering();
		add_action( 'template_redirect', array( __CLASS__, 'redirect_retired_staging_store' ), -10 );
		add_action( 'init', array( __CLASS__, 'register_rewrite_rules' ) );
		add_filter( 'query_vars', array( __CLASS__, 'register_query_vars' ) );
		add_action( 'template_redirect', array( __CLASS__, 'remove_legacy_ecwid_output' ), 0 );
		add_action( 'template_redirect', array( __CLASS__, 'allow_staging_storefront_zoom' ), 1 );
		add_action( 'template_redirect', array( __CLASS__, 'begin_campaign_product_response' ), 2 );
		add_filter( 'template_include', array( __CLASS__, 'use_storefront_template' ), 99 );
		add_action( 'wp_enqueue_scripts', array( __CLASS__, 'enqueue_assets' ) );
		add_action( 'wp_enqueue_scripts', array( __CLASS__, 'dequeue_unused_assets' ), 999 );
		add_filter( 'do_rocket_lazyload', array( __CLASS__, 'catalog_native_lazyload' ) );
		add_filter( 'do_rocket_lazyload', array( __CLASS__, 'product_native_lazyload' ) );
		add_filter( 'do_rocket_lazyload_iframes', array( __CLASS__, 'product_native_lazyload' ) );
		add_filter( 'script_loader_src', array( __CLASS__, 'catalog_jquery_src' ), 10, 2 );
		add_filter( 'print_scripts_array', array( __CLASS__, 'filter_empty_product_consent_scripts' ) );
		add_filter( 'script_loader_tag', array( __CLASS__, 'product_module_script_tag' ), 10, 3 );
		add_action( 'rest_api_init', array( __CLASS__, 'register_rest_routes' ) );
		add_action( 'wp_head', array( __CLASS__, 'output_clarity_consent_bridge' ), 0 );
		add_action( 'wp_head', array( __CLASS__, 'output_storefront_metadata' ), 1 );
		add_action( 'wp_head', array( __CLASS__, 'output_font_preloads' ), 2 );
		add_action( 'wp_head', array( __CLASS__, 'output_catalog_font' ), PHP_INT_MAX );
		add_filter( 'pre_get_document_title', array( __CLASS__, 'filter_pre_document_title' ), 99 );
		add_filter( 'document_title_parts', array( __CLASS__, 'filter_document_title' ) );
		add_filter( 'wp_robots', array( __CLASS__, 'filter_robots' ), 99 );
		add_filter( 'body_class', array( __CLASS__, 'filter_body_class' ) );
		add_filter( 'rocket_exclude_css', array( __CLASS__, 'exclude_rocket_css' ) );
		add_filter( 'style_loader_tag', array( __CLASS__, 'public_style_tag' ), 10, 2 );
		// Google Fonts optimization runs on rocket_buffer at priority 17, after wp_head.
		add_filter( 'rocket_buffer', array( __CLASS__, 'performance_head_html' ), PHP_INT_MAX );
		add_filter( 'rocket_exclude_js', array( __CLASS__, 'exclude_rocket_js' ) );
		add_filter( 'rocket_exclude_defer_js', array( __CLASS__, 'exclude_rocket_js' ) );
		add_filter( 'rocket_delay_js_exclusions', array( __CLASS__, 'exclude_rocket_js' ) );
		add_filter( 'wp_speculation_rules_href_exclude_paths', array( __CLASS__, 'exclude_storefront_speculation' ) );
	}

	public static function activate() {
		self::register_rewrite_rules();
		flush_rewrite_rules();
	}

	public static function deactivate() {
		flush_rewrite_rules();
	}

	public static function register_rewrite_rules() {
		add_rewrite_rule(
			'^store2(?:/(.+))?/?$',
			'index.php?' . self::QUERY_FLAG . '=1&' . self::QUERY_PATH . '=$matches[1]',
			'top'
		);
	}

	public static function register_query_vars( $vars ) {
		$vars[] = self::QUERY_FLAG;
		$vars[] = self::QUERY_PATH;
		return $vars;
	}

	/** Incoming legacy links only. No rewrite flush, database edit or checkout retry. */
	public static function retired_staging_store_destination( $uri, $method = 'GET' ) {
		if ( home_url( '/' ) !== 'https://krawlthroughkrakow.com/staging/'
			|| site_url( '/' ) !== 'https://krawlthroughkrakow.com/staging/'
			|| ( $_SERVER['HTTP_HOST'] ?? '' ) !== 'krawlthroughkrakow.com'
			|| ! in_array( $method, array( 'GET', 'HEAD' ), true )
			|| ! is_string( $uri ) || preg_match( '/[\x00-\x20\x7f\\\\]/', $uri )
			|| ! preg_match( '#^/staging/store(?:/|\?|$)#D', $uri ) ) { return null; }
		$parts = parse_url( $uri );
		if ( ! is_array( $parts ) || isset( $parts['host'] ) || isset( $parts['scheme'] ) ) { return null; }
		$map = json_decode( file_get_contents( __DIR__ . '/legacy-product-map.json' ), true );
		if ( ! is_array( $map ) ) { return null; }
		$id = preg_match( '#(?:^|[-/])p/?([0-9]+)(?:/|$)#D', $parts['path'] ?? '', $match ) ? $match[1] : null;
		$slug = $id ? ( $map[$id] ?? null ) : null;
		$target = home_url( '/store2/' . ( $slug ? $slug . '/' : '' ) );
		// Same-origin query preservation includes current click IDs and UTMs. The
		// old fragment is inherited by the browser and handled by the catalog.
		if ( ! empty( $parts['query'] ) ) { $target .= '?' . $parts['query']; }
		return $target . ( $slug ? '#book' : '' );
	}

	public static function redirect_retired_staging_store() {
		$target = self::retired_staging_store_destination( $_SERVER['REQUEST_URI'] ?? '', $_SERVER['REQUEST_METHOD'] ?? '' );
		if ( null === $target ) { return; }
		wp_safe_redirect( $target, 301, 'KTK legacy storefront retirement' );
		exit;
	}

	public static function is_storefront_request() {
		return '1' === (string) get_query_var( self::QUERY_FLAG );
	}

	public static function remove_legacy_ecwid_output() {
		if ( ! self::is_storefront_request() ) {
			return;
		}

		remove_action( 'wp_head', 'ecwid_print_inline_js_config' );
		remove_action( 'wp_head', 'ecwid_product_browser_url_in_head' );
		remove_action( 'wp_head', 'ecwid_add_kliken_code' );
		remove_action( 'wp_footer', 'Ec_Store_Defer_Init::defer_script_js_load' );

		self::remove_ecwid_object_callbacks( 'wp_head' );
		self::remove_ecwid_object_callbacks( 'wp_footer' );
	}

	private static function remove_ecwid_object_callbacks( $hook_name ) {
		global $wp_filter;

		if ( empty( $wp_filter[ $hook_name ] ) || empty( $wp_filter[ $hook_name ]->callbacks ) ) {
			return;
		}

		foreach ( $wp_filter[ $hook_name ]->callbacks as $priority => $callbacks ) {
			foreach ( $callbacks as $callback ) {
				$callable = isset( $callback['function'] ) ? $callback['function'] : null;
				if ( ! is_array( $callable ) || ! is_object( $callable[0] ) ) {
					continue;
				}

				$class_name = strtolower( get_class( $callable[0] ) );
				if ( 0 === strpos( $class_name, 'ecwid_' ) || 0 === strpos( $class_name, 'ec_' ) ) {
					remove_action( $hook_name, $callable, $priority );
				}
			}
		}
	}

	public static function use_storefront_template( $template ) {
		if ( ! self::is_storefront_request() ) {
			return $template;
		}

		if ( class_exists( 'KTK_Storefront_Catalog_View' )
			&& ( ( is_callable( array( 'KTK_Storefront_Catalog_View', 'product_query_cache_bypass' ) ) && KTK_Storefront_Catalog_View::product_query_cache_bypass() )
				|| ( is_callable( array( 'KTK_Storefront_Catalog_View', 'product_saved_browser_request_eligible' ) ) && KTK_Storefront_Catalog_View::product_saved_browser_request_eligible() ) ) ) {
			if ( ! defined( 'DONOTCACHEPAGE' ) ) { define( 'DONOTCACHEPAGE', true ); }
			nocache_headers();
			if ( ! headers_sent() ) { header( 'cf-edge-cache: no-cache', true ); }
		}

		$missing = self::public_not_found();
		$path = self::storefront_path();
		if ( self::public_html_enabled() && in_array( $_SERVER['REQUEST_METHOD'] ?? 'GET', array( 'GET', 'HEAD' ), true )
			&& preg_match( '/^[a-z0-9]+(?:-[a-z0-9]+)*-[0-9]+$/D', $path )
			&& ! preg_match( '/^(?:cart|checkout|orders|saved-carts|ongoing-carts|order-confirmation)(?:-|\/|$)/', $path )
			&& ( $missing || null === self::public_html_data() ) ) {
			// Do not persist an unavailable lookup as a successful full-page cache hit.
			if ( ! defined( 'DONOTCACHEPAGE' ) ) { define( 'DONOTCACHEPAGE', true ); }
			nocache_headers();
			if ( ! headers_sent() ) { header( 'cf-edge-cache: no-cache', true ); }
		}
		status_header( $missing ? 404 : 200 );
		return KTK_STOREFRONT_DIR . 'templates/storefront.php';
	}

	public static function public_html_enabled() {
		return self::is_storefront_request() && home_url( '/' ) === 'https://krawlthroughkrakow.com/staging/'
			&& site_url( '/' ) === 'https://krawlthroughkrakow.com/staging/';
	}

	/** Public GET presentation only; never checkout, saved carts, confirmations or accounts. */
	public static function performance_assets_enabled() {
		if ( ! self::public_html_enabled() || ! in_array( $_SERVER['REQUEST_METHOD'] ?? 'GET', array( 'GET', 'HEAD' ), true ) || is_admin() ) { return false; }
		$path = self::storefront_path();
		return ( '' === $path || preg_match( '/^[a-z0-9]+(?:-[a-z0-9]+)*$/D', $path ) )
			&& ! in_array( $path, array( 'cart', 'checkout', 'orders', 'saved-carts', 'ongoing-carts', 'order-confirmation', 'account', 'payment', 'login', 'logout', 'api' ), true );
	}

	/** Uncached campaign/returning-browser entries need the same guarded head pass as Rocket. */
	public static function begin_campaign_product_response() {
		if ( self::$campaign_product_response_buffered || ! class_exists( 'KTK_Storefront_Catalog_View' )
			|| ! ( KTK_Storefront_Catalog_View::product_attribution_request_eligible() || ( is_callable( array( 'KTK_Storefront_Catalog_View', 'product_saved_browser_request_eligible' ) ) && KTK_Storefront_Catalog_View::product_saved_browser_request_eligible() ) )
			|| ! defined( 'KTK_FIRST_PARTY_CONSENT' ) || KTK_FIRST_PARTY_CONSENT !== true
			|| ! function_exists( 'ktk_consent_request_scope' ) || ! ktk_consent_request_scope()
			|| ! function_exists( 'ktk_consent_bundle_ready' ) || ! ktk_consent_bundle_ready() ) { return; }
		if ( ob_start( array( __CLASS__, 'performance_head_html' ) ) ) { self::$campaign_product_response_buffered = true; }
	}

	/** Remove only the reviewed unused Divi font request when our complete faces are exact. */
	public static function performance_head_html( $html ) {
		if ( ! is_string( $html ) || ! self::performance_assets_enabled() || ! class_exists( 'WP_HTML_Tag_Processor' ) ) { return $html; }
		static $fonts_ready;
		if ( null === $fonts_ready ) {
			$fonts_ready = true;
			$files = array( 'storefront.css' => '28b7fc9c058da52c9b7da325a91c586d1b5745a0c6fbd6ea09645082fc36c1ea', 'storefront-montserrat-latin.woff2' => '06b16db7a969135d48d38c49183be7fb88d4452e2a3011957c7851941f4e4879', 'storefront-montserrat-latin-ext.woff2' => '54d9a78b7ff60b689ad9f3017ffac8547b5d871afec733f6c1c3ae36577ee504', 'storefront-oswald-latin.woff2' => '571f3457dab507b6f2ce5394d593ca015251b69fea81ab7a546bd2368e9fc3ed', 'storefront-oswald-latin-ext.woff2' => '99016932b273efa7d55b3a0ae9fe4babc6dbdcd7539f58a742697054f89b1142' );
			foreach ( $files as $name => $hash ) {
				$file = dirname( __DIR__ ) . '/assets/' . $name;
				if ( ! is_file( $file ) || is_link( $file ) || hash_file( 'sha256', $file ) !== $hash ) { $fonts_ready = false; break; }
			}
		}
		if ( ! $fonts_ready ) { return $html; }
        $inline_id = 'ktk-catalog-initial-css';
        if ( ! str_contains( $html, '/ktk-storefront/assets/storefront.css' ) ) {
            // Only exact complete styles and real, source-bound font tags permit
            // removing a font link restored by Rocket after the template pass.
            if ( ! class_exists( 'KTK_Storefront_Catalog_View' ) || ! method_exists( 'KTK_Storefront_Catalog_View', 'font_style' ) ) { return $html; }
            $product = method_exists( 'KTK_Storefront_Catalog_View', 'product_fonts_in_head' ) && KTK_Storefront_Catalog_View::product_fonts_in_head( $html );
            if ( ! $product && '' === KTK_Storefront_Catalog_View::font_style() ) { return $html; }
            if ( $product ) { $inline_id = 'ktk-product-initial-css'; }
            if ( 1 !== preg_match_all( '~<style\b[^>]*\bid="' . preg_quote( $inline_id, '~' ) . '"[^>]*>(.*?)</style>~is', $html, $inline ) ) { return $html; }
            $original_css = $product && method_exists( 'KTK_Storefront_Catalog_View', 'product_css_original' )
                ? KTK_Storefront_Catalog_View::product_css_original( $inline[1][0] ) : $inline[1][0];
            if ( ! is_string( $original_css ) || ! hash_equals( '28b7fc9c058da52c9b7da325a91c586d1b5745a0c6fbd6ea09645082fc36c1ea', hash( 'sha256', str_replace( 'https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/assets/', './', $original_css ) ) ) ) { return $html; }
        }
        if ( ! str_contains( $html, '/ktk-storefront/assets/storefront.css' ) ) {
            $inline_tags = new WP_HTML_Tag_Processor( $html ); $inline_count = 0;
            while ( $inline_tags->next_tag( 'STYLE' ) ) {
                if ( $inline_id === $inline_tags->get_attribute( 'id' ) ) { $inline_count++; }
            }
            if ( 1 !== $inline_count ) { return $html; }
        }
		$html = preg_replace_callback( '~<link\b[^>]*>~is', static function ( $match ) {
			$tag = new WP_HTML_Tag_Processor( $match[0] );
			if ( ! $tag->next_tag( 'LINK' ) ) { return $match[0]; }
			$href = $tag->get_attribute( 'href' );
			$rel = $tag->get_attribute( 'rel' );
			if ( ! is_string( $href ) || ! ( 'stylesheet' === $rel || ( 'preload' === $rel && 'style' === $tag->get_attribute( 'as' ) ) ) ) { return $match[0]; }
			$url = parse_url( html_entity_decode( $href, ENT_QUOTES | ENT_HTML5, 'UTF-8' ) );
			if ( ! is_array( $url ) || ( $url['scheme'] ?? '' ) !== 'https' || ( $url['host'] ?? '' ) !== 'fonts.googleapis.com'
				|| ( $url['path'] ?? '' ) !== '/css' || isset( $url['user'] ) || isset( $url['pass'] ) || isset( $url['port'] ) || isset( $url['fragment'] ) ) { return $match[0]; }
			parse_str( $url['query'] ?? '', $query );
			$display = array_key_exists( 'display', $query );
			if ( count( explode( '&', $url['query'] ?? '' ) ) !== count( $query ) || ( $display && $query['display'] !== 'swap' ) ) { return $match[0]; }
			unset( $query['display'] );
			$known = array( 'family' => 'Passion One:regular,700,900|Montserrat:100,200,300,regular,500,600,700,800,900,100italic,200italic,300italic,italic,500italic,600italic,700italic,800italic,900italic', 'subset' => 'latin,latin-ext' );
			ksort( $query ); ksort( $known );
			return $query === $known ? '' : $match[0];
		}, $html );
		if ( class_exists( 'KTK_Storefront_Catalog_View' ) && method_exists( 'KTK_Storefront_Catalog_View', 'initial_head' ) ) {
			try {
				$html = KTK_Storefront_Catalog_View::initial_head( $html );
				$html = method_exists( 'KTK_Storefront_Catalog_View', 'product_initial_head' ) ? KTK_Storefront_Catalog_View::product_initial_head( $html ) : $html;
				$html = self::product_consent_font_html( $html );
				$html = self::catalog_consent_font_html( $html );
				return is_callable( array( 'KTK_Storefront_Catalog_View', 'product_theme_styles_head' ) ) ? KTK_Storefront_Catalog_View::product_theme_styles_head( $html ) : $html;
			} catch ( Throwable $error ) { return $html; }
		}
		return $html;
	}

	/** Reuse the already embedded, outline-equivalent font without changing consent. */
	public static function product_consent_font_html( $html ) {
		try {
			if ( ! is_string( $html ) || ! class_exists( 'KTK_Storefront_Catalog_View' )
				|| ! method_exists( 'KTK_Storefront_Catalog_View', 'product_fonts_in_head' ) || ! KTK_Storefront_Catalog_View::product_fonts_in_head( $html )
				|| ! defined( 'KTK_FIRST_PARTY_CONSENT' ) || KTK_FIRST_PARTY_CONSENT !== true
				|| ! function_exists( 'ktk_consent_request_scope' ) || ! ktk_consent_request_scope()
				|| ! function_exists( 'ktk_consent_bundle_ready' ) || ! ktk_consent_bundle_ready()
				|| str_contains( $html, 'ktk-product-consent-font-reuse' ) ) { return $html; }
			// The template passes wp_head's fragment; Rocket may pass the full document.
			$fragment = ! preg_match( '~</?(?:html|head|body)\b~i', $html );
			if ( ! $fragment && substr_count( $html, '</head>' ) !== 1 ) { return $html; }
			$files = array(
				'ktk-consent.php' => '4c6554e4d6aaa49c9119262608d704c1064a1d1acf210b036ae3b35c79e14c32',
				'ktk-consent-assets/notice.html' => '1c99b10896620e99e6d1557d0a28dfe682b181c9b7dab1442d455c34264c2d27',
				'ktk-consent-assets/consent.css' => 'f4d8445ebc135d17f2d387b6ceb2719927fa3107e04627e538c79dbcb9dd4191',
				'ktk-homepage-assets/montserrat-variable-latin.woff2' => 'b8d2045405eac276464149f823f9cd02d7d41518832b113041b4d37b730bdbb5',
			);
			foreach ( $files as $name => $hash ) {
				$file = dirname( __DIR__, 3 ) . '/mu-plugins/' . $name;
				if ( ! is_file( $file ) || is_link( $file ) || filesize( $file ) > 65536 || hash_file( 'sha256', $file ) !== $hash ) { return $html; }
			}
			$link = 'https://krawlthroughkrakow.com/staging/wp-content/mu-plugins/ktk-consent-assets/consent.css?v=f4d8445ebc13';
			$tags = new WP_HTML_Tag_Processor( $html ); $links = 0; $roots = 0; $bootstraps = 0;
			while ( $tags->next_tag() ) {
				if ( $tags->get_attribute( 'id' ) === 'ktk-consent' ) { if ( $tags->get_tag() !== 'SECTION' ) { return $html; } $roots++; }
				if ( $tags->get_attribute( 'id' ) === 'ktk-consent-bootstrap' ) { if ( $tags->get_tag() !== 'SCRIPT' ) { return $html; } $bootstraps++; }
				if ( $tags->get_attribute( 'href' ) === $link ) { if ( $tags->get_tag() !== 'LINK' || $tags->get_attribute( 'rel' ) !== 'stylesheet' ) { return $html; } $links++; }
			}
			// The pinned outer consent buffer adds these markers after wp_head and Rocket.
			$pending = $fragment && $links === 0 && $bootstraps === 0 && $roots === 0;
			if ( ! $pending && ( $links !== 1 || $bootstraps !== 1 || $roots !== ( $fragment ? 0 : 1 ) ) ) { return $html; }
			$style = '<style id="ktk-product-consent-font-reuse" data-no-minify="1" data-no-optimize="1" nowprocket>#ktk-consent{font-family:Montserrat,Arial,sans-serif}</style>';
			return $fragment ? $html . $style : str_replace( '</head>', $style . '</head>', $html );
		} catch ( Throwable $error ) { return $html; }
	}

	/** Same optional consent face, served by the catalogue's already preloaded font. */
	public static function catalog_consent_font_html( $html ) {
		try {
			if ( ! is_string( $html ) || strlen( $html ) > 2097152 || ! self::performance_assets_enabled()
				|| self::storefront_path() !== '' || ( $_SERVER['HTTP_HOST'] ?? '' ) !== 'krawlthroughkrakow.com'
				|| ! in_array( $_SERVER['REQUEST_URI'] ?? '', array( '/staging/store2', '/staging/store2/' ), true )
				|| ! empty( $_GET ) || ! empty( $_COOKIE ) || is_user_logged_in()
				|| ! defined( 'KTK_STOREFRONT_URL' ) || KTK_STOREFRONT_URL !== 'https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/'
				|| ! class_exists( 'WP_HTML_Tag_Processor' ) || ! class_exists( 'KTK_Storefront_Catalog_View' )
				|| ! defined( 'KTK_FIRST_PARTY_CONSENT' ) || KTK_FIRST_PARTY_CONSENT !== true
				|| ! function_exists( 'ktk_consent_request_scope' ) || ! ktk_consent_request_scope()
				|| ! function_exists( 'ktk_consent_bundle_ready' ) || ! ktk_consent_bundle_ready()
				|| str_contains( $html, 'ktk-catalog-consent-font-alias' ) ) { return $html; }
			foreach ( array( 'QUERY_STRING', 'HTTP_COOKIE', 'HTTP_AUTHORIZATION', 'REDIRECT_HTTP_AUTHORIZATION', 'HTTP_X_WP_NONCE', 'HTTP_ORIGIN' ) as $header ) {
				if ( ( $_SERVER[$header] ?? '' ) !== '' ) { return $html; }
			}
			$font_style = KTK_Storefront_Catalog_View::font_style();
			if ( $font_style === '' || substr_count( $html, $font_style ) !== 1 ) { return $html; }
			$fragment = ! preg_match( '~</?(?:html|head|body)\b~i', $html );
			if ( ! $fragment && substr_count( $html, '</head>' ) !== 1 ) { return $html; }
			$base = KTK_STOREFRONT_URL . 'assets/';
			if ( 1 !== preg_match_all( '~<style\b[^>]*\bid="ktk-catalog-initial-css"[^>]*>(.*?)</style>~is', $html, $styles )
				|| ! hash_equals( '28b7fc9c058da52c9b7da325a91c586d1b5745a0c6fbd6ea09645082fc36c1ea', hash( 'sha256', str_replace( $base, './', $styles[1][0] ) ) ) ) { return $html; }
			$files = array(
				'ktk-consent.php' => '4c6554e4d6aaa49c9119262608d704c1064a1d1acf210b036ae3b35c79e14c32',
				'ktk-consent-assets/notice.html' => '1c99b10896620e99e6d1557d0a28dfe682b181c9b7dab1442d455c34264c2d27',
				'ktk-consent-assets/consent.css' => 'f4d8445ebc135d17f2d387b6ceb2719927fa3107e04627e538c79dbcb9dd4191',
				'ktk-homepage-assets/montserrat-variable-latin.woff2' => 'b8d2045405eac276464149f823f9cd02d7d41518832b113041b4d37b730bdbb5',
			);
			foreach ( $files as $name => $hash ) {
				$file = dirname( __DIR__, 3 ) . '/mu-plugins/' . $name;
				if ( ! is_file( $file ) || is_link( $file ) || filesize( $file ) > 65536 || hash_file( 'sha256', $file ) !== $hash ) { return $html; }
			}
			$font = dirname( __DIR__ ) . '/assets/storefront-montserrat-latin.woff2';
			if ( ! is_file( $font ) || is_link( $font ) || filesize( $font ) !== 37956
				|| hash_file( 'sha256', $font ) !== '06b16db7a969135d48d38c49183be7fb88d4452e2a3011957c7851941f4e4879' ) { return $html; }
			$link = 'https://krawlthroughkrakow.com/staging/wp-content/mu-plugins/ktk-consent-assets/consent.css?v=f4d8445ebc13';
			$tags = new WP_HTML_Tag_Processor( $html ); $links = 0; $roots = 0; $bootstraps = 0; $inline = 0; $oswald = 0; $preloads = 0;
			while ( $tags->next_tag() ) {
				$id = $tags->get_attribute( 'id' ); $tag = $tags->get_tag();
				if ( $id === 'ktk-consent' ) { if ( $tag !== 'SECTION' ) { return $html; } $roots++; }
				if ( $id === 'ktk-consent-bootstrap' ) { if ( $tag !== 'SCRIPT' ) { return $html; } $bootstraps++; }
				if ( $id === 'ktk-catalog-initial-css' ) { if ( $tag !== 'STYLE' ) { return $html; } $inline++; }
				if ( $id === 'ktk-catalog-oswald' ) { if ( $tag !== 'STYLE' ) { return $html; } $oswald++; }
				if ( $tags->get_attribute( 'href' ) === $link ) { if ( $tag !== 'LINK' || $tags->get_attribute( 'rel' ) !== 'stylesheet' ) { return $html; } $links++; }
				if ( $tags->get_attribute( 'href' ) === $base . 'storefront-montserrat-latin.woff2' ) {
					if ( $tag !== 'LINK' || $tags->get_attribute( 'rel' ) !== 'preload' || $tags->get_attribute( 'as' ) !== 'font'
						|| $tags->get_attribute( 'type' ) !== 'font/woff2' || $tags->get_attribute( 'crossorigin' ) === null ) { return $html; }
					$preloads++;
				}
			}
			if ( $inline !== 1 || $oswald !== 1 || $preloads !== 1 ) { return $html; }
			// The unchanged outer consent buffer inserts its markers after wp_head.
			$pending = $fragment && $links === 0 && $roots === 0 && $bootstraps === 0;
			if ( ! $pending && ( $links !== 1 || $bootstraps !== 1 || $roots !== ( $fragment ? 0 : 1 ) ) ) { return $html; }
			$style = '<style id="ktk-catalog-consent-font-alias" data-no-minify="1" data-no-optimize="1" nowprocket>@font-face{font-family:"KTK Catalog Consent Montserrat";font-style:normal;font-weight:100 900;font-display:optional;src:url("' . $base . 'storefront-montserrat-latin.woff2") format("woff2");unicode-range:U+0-FF, U+131, U+152-153, U+2BB-2BC, U+2C6, U+2DA, U+2DC, U+304, U+308, U+329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD}#ktk-consent{font-family:"KTK Catalog Consent Montserrat",Arial,sans-serif}</style>';
			return $fragment ? $html . $style : str_replace( '</head>', $style . '</head>', $html );
		} catch ( Throwable $error ) { return $html; }
	}

	public static function public_not_found() {
		if ( ! self::public_html_enabled() || ! in_array( $_SERVER['REQUEST_METHOD'] ?? 'GET', array( 'GET', 'HEAD' ), true ) ) { return false; }
		$slug = self::product_slug();
		if ( '' === $slug || in_array( $slug, array( 'orders', 'saved-carts', 'ongoing-carts', 'order-confirmation' ), true ) ) { return false; }
		self::product_payload( $slug );
		return ! empty( self::$missing_products[ $slug ] );
	}

	public static function allow_staging_storefront_zoom() {
		if ( self::public_html_enabled() ) {
			// The standalone template already supplies a viewport without zoom restrictions.
			remove_action( 'wp_head', 'et_add_viewport_meta', 10 );
		}
	}

	public static function public_style_tag( $html, $handle ) {
		if ( 'ktk-storefront' !== $handle || ! self::public_html_enabled() || ! class_exists( 'WP_HTML_Tag_Processor' ) ) { return $html; }
		$tag = new WP_HTML_Tag_Processor( $html );
		if ( $tag->next_tag( 'LINK' ) ) { $tag->set_attribute( 'data-no-minify', '1' ); }
		return $tag->get_updated_html();
	}

	public static function public_html_data() {
		if ( ! self::public_html_enabled() ) { return null; }
		$path = self::storefront_path();
		if ( '' === $path ) {
			$payload = get_transient( 'ktk_sf_' . md5( 'catalog' ) );
			if ( ! is_array( $payload ) || ! isset( $payload['products'] ) || ! is_array( $payload['products'] ) ) {
				$response = wp_remote_get( untrailingslashit( self::storefront_api_base() ) . '/products', array( 'timeout' => 8, 'headers' => array( 'Accept' => 'application/json' ) ) );
				if ( is_wp_error( $response ) || 200 !== (int) wp_remote_retrieve_response_code( $response ) ) { return null; }
				$payload = json_decode( wp_remote_retrieve_body( $response ), true );
				if ( ! is_array( $payload['products'] ?? null ) || empty( $payload['products'] ) ) { return null; }
				set_transient( 'ktk_sf_' . md5( 'catalog' ), $payload, self::CACHE_TTL );
			}
			$products = array_filter( $payload['products'], function ( $product ) {
				return is_array( $product ) && ! empty( $product['name'] ) && preg_match( '/^[a-z0-9]+(?:-[a-z0-9]+)*$/D', $product['slug'] ?? '' );
			} );
			return $products ? array( 'kind' => 'catalog', 'products' => array_values( $products ) ) : null;
		}
		$slug = self::product_slug();
		if ( '' === $slug ) { return null; }
		$product = self::product_payload( $slug );
		if ( self::public_not_found() ) { return array( 'kind' => 'not-found' ); }
		if ( empty( $product['name'] ) || ( $product['slug'] ?? '' ) !== $slug ) { return null; }
		return array( 'kind' => 'product', 'product' => $product,
			'cancellationPolicy' => self::$public_product_policies[ $slug ] ?? null );
	}

	public static function product_native_lazyload( $enabled ) {
		if ( ! class_exists( 'KTK_Storefront_Catalog_View' ) || ! is_callable( array( 'KTK_Storefront_Catalog_View', 'product_native_loading' ) ) ) { return $enabled; }
		try { return KTK_Storefront_Catalog_View::product_native_loading( $enabled ); }
		catch ( Throwable $error ) { return $enabled; }
	}

	public static function catalog_native_lazyload( $enabled ) {
		if ( ! class_exists( 'KTK_Storefront_Catalog_View' ) ) { return $enabled; }
		try { return KTK_Storefront_Catalog_View::native_images( $enabled ); }
		catch ( Throwable $error ) { return $enabled; }
	}

	/** Use the installed minified build of the exact same core library on this pilot. */
	public static function catalog_jquery_src( $src, $handle ) {
		if ( 'jquery-core' !== $handle || ! is_string( $src )
			|| $src !== home_url( '/wp-includes/js/jquery/jquery.js?ver=3.7.1' )
			|| ( false !== self::catalog_native_lazyload( true )
				&& ! ( class_exists( 'KTK_Storefront_Catalog_View' ) && is_callable( array( 'KTK_Storefront_Catalog_View', 'product_presentation_eligible' ) ) && KTK_Storefront_Catalog_View::product_presentation_eligible() ) ) ) { return $src; }
		static $ready;
		if ( null === $ready ) {
			$ready = true;
			$base = rtrim( ABSPATH, '/\\' ) . '/wp-includes/js/jquery/';
			$files = array( 'jquery.js' => '1e7f83052e1e3442c4397ced9555033cd1d3f08444d85960683bcf91c8433cdb', 'jquery.min.js' => 'cb6f2d32c49d1c2b25e9ffc9aaafa3f83075346c01bcd4ae6eb187392a4292cf' );
			foreach ( $files as $name => $hash ) {
				$path = $base . $name;
				if ( ! is_file( $path ) || is_link( $path ) || hash_file( 'sha256', $path ) !== $hash ) { $ready = false; break; }
			}
		}
		return $ready ? home_url( '/wp-includes/js/jquery/jquery.min.js?ver=3.7.1' ) : $src;
	}

	/** Exact optional modules; unsupported core/private requests keep the classic client. */
	private static function product_module_asset() {
		if ( home_url( '/' ) !== 'https://krawlthroughkrakow.com/staging/'
			|| site_url( '/' ) !== 'https://krawlthroughkrakow.com/staging/'
			|| ! class_exists( 'WP_HTML_Tag_Processor' ) || ! method_exists( 'WP_HTML_Tag_Processor', 'get_token_type' ) ) { return null; }
		$file = __DIR__ . '/class-ktk-storefront-product-view.php';
		$expected = 'c89008fb66785bf4c6e6b2ff33a194e479b258525ef69f79b5680b4d03db852a'; // Generated product-module binding.
		if ( ! is_file( $file ) || is_link( $file ) || filesize( $file ) > 65536
			|| ! hash_equals( $expected, hash_file( 'sha256', $file ) ) ) { return null; }
		try {
			require_once $file;
			return is_callable( array( 'KTK_Storefront_Product_View', 'client_asset' ) ) ? KTK_Storefront_Product_View::client_asset() : null;
		} catch ( Throwable $error ) { return null; }
	}

	/** Preserve the native tag's nonce/other attributes and one query-free module identity. */
	public static function product_module_script_tag( $tag, $handle, $src = '' ) {
		if ( 'ktk-storefront' !== $handle ) { return $tag; }
		$asset = self::product_module_asset();
		if ( ! is_string( $asset ) ) { return $tag; }
		// WordPress passes translations, inline configuration, the loader and
		// trailing inline scripts together. Only the single owned external tag
		// may change; its neighbouring configuration must execute as before.
		$probe = new WP_HTML_Tag_Processor( $tag ); $matches = 0;
		while ( $probe->next_tag( 'SCRIPT' ) ) {
			if ( 'ktk-storefront-js' !== $probe->get_attribute( 'id' ) ) { continue; }
			$src_value = $probe->get_attribute( 'src' );
			if ( ! is_string( $src_value ) || '' === $src_value ) { return $tag; }
			$matches++;
		}
		if ( 1 !== $matches ) { return $tag; }
		$processor = new WP_HTML_Tag_Processor( $tag );
		while ( $processor->next_tag( 'SCRIPT' ) ) {
			if ( 'ktk-storefront-js' !== $processor->get_attribute( 'id' ) ) { continue; }
			$processor->set_attribute( 'type', 'module' );
			$processor->set_attribute( 'src', KTK_STOREFRONT_URL . 'assets/' . $asset );
			return $processor->get_updated_html();
		}
		return $tag;
	}

	/** Optional source-bound initial product; unknown or production requests keep the original output. */
	public static function product_hydration_html( $data ) {
		if ( home_url( '/' ) !== 'https://krawlthroughkrakow.com/staging/'
			|| site_url( '/' ) !== 'https://krawlthroughkrakow.com/staging/' ) { return null; }
		$file = __DIR__ . '/class-ktk-storefront-product-view.php';
		$expected = 'c89008fb66785bf4c6e6b2ff33a194e479b258525ef69f79b5680b4d03db852a'; // Generated product-view binding.
		if ( ! is_file( $file ) || is_link( $file ) || filesize( $file ) > 65536
			|| ! hash_equals( $expected, hash_file( 'sha256', $file ) ) ) { return null; }
		try {
			require_once $file;
			return is_callable( array( 'KTK_Storefront_Product_View', 'render' ) ) ? KTK_Storefront_Product_View::render( $data ) : null;
		} catch ( Throwable $error ) { return null; }
	}

	public static function catalog_hydration_html( $data ) {
		if ( ! class_exists( 'KTK_Storefront_Catalog_View' ) || '' === self::catalog_bootstrap_html( $data ) ) { return null; }
		try { return KTK_Storefront_Catalog_View::render( $data ); }
		catch ( Throwable $error ) { return null; }
	}

	public static function catalog_inline_font_html() {
		if ( ! class_exists( 'KTK_Storefront_Catalog_View' ) ) { return ''; }
		try { return KTK_Storefront_Catalog_View::font_style(); }
		catch ( Throwable $error ) { return ''; }
	}

	public static function output_catalog_font() {
		echo self::catalog_inline_font_html();
	}

	/** Display the same public catalogue immediately; the client still refreshes it. */
	public static function catalog_bootstrap_html( $data ) {
		if ( ! self::public_html_enabled() || home_url( '/' ) !== 'https://krawlthroughkrakow.com/staging/'
			|| site_url( '/' ) !== 'https://krawlthroughkrakow.com/staging/'
			|| ! in_array( $_SERVER['REQUEST_METHOD'] ?? '', array( 'GET', 'HEAD' ), true )
			|| '' !== self::storefront_path() || ! empty( $_SERVER['QUERY_STRING'] )
			|| ! is_array( $data ) || ( $data['kind'] ?? '' ) !== 'catalog'
			|| ! is_array( $data['products'] ?? null ) || ! $data['products'] || count( $data['products'] ) > 200 ) { return ''; }
		$json = json_encode( array( 'version' => 1, 'baseUrl' => home_url( '/store2/' ), 'products' => $data['products'] ), JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT );
		if ( ! is_string( $json ) || strlen( $json ) > 1048576 ) { return ''; }
		return '<script id="ktk-storefront-catalog-bootstrap" type="application/json">' . $json . '</script>';
	}

	public static function enqueue_assets() {
		if ( ! self::is_storefront_request() ) {
			return;
		}

		$asset_dir = KTK_STOREFRONT_DIR . 'assets/';
		$asset_url = KTK_STOREFRONT_URL . 'assets/';
		$css_version = self::asset_version( $asset_dir . 'storefront.css' );
		$js_version = self::asset_version( $asset_dir . 'storefront.js' );
		$product_module = self::product_module_asset();
		// Retire the staging URL briefly cached with the rejected transport response.
		if ( '9c3686ca8fd6' === $js_version && function_exists( 'site_url' )
			&& home_url( '/' ) === 'https://krawlthroughkrakow.com/staging/'
			&& site_url( '/' ) === 'https://krawlthroughkrakow.com/staging/'
			&& KTK_STOREFRONT_URL === 'https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/' ) {
			$js_version .= '-staging-recovery1';
		}

		wp_enqueue_style(
			'ktk-storefront',
			$asset_url . 'storefront.css',
			array(),
			$css_version
		);

		wp_enqueue_script(
			'ktk-storefront',
			$asset_url . ( is_string( $product_module ) ? $product_module : 'storefront.js' ),
			array(),
			is_string( $product_module ) ? null : $js_version,
			true
		);

		$config = array(
			'restUrl' => esc_url_raw( rest_url( self::REST_NAMESPACE ) ),
			'assetBaseUrl' => esc_url_raw( $asset_url ),
			'baseUrl' => esc_url_raw( home_url( '/store2' ) ),
			'path' => sanitize_text_field( (string) get_query_var( self::QUERY_PATH ) ),
			'siteUrl' => esc_url_raw( home_url( '/' ) ),
			'ga4Purchase' => self::staging_ga4_purchase_config(),
		);
		if ( class_exists( 'KTK_Product_API_Cache' ) && is_callable( array( 'KTK_Product_API_Cache', 'page_read_url' ) ) ) {
			$public_read_url = KTK_Product_API_Cache::page_read_url( $config );
			if ( '' !== $public_read_url ) { $config['publicProductReadUrl'] = $public_read_url; }
		}
		$catalog_media = is_callable( array( 'KTK_Storefront_Public_Content', 'catalog_avif_configuration' ) )
			? KTK_Storefront_Public_Content::catalog_avif_configuration() : null;
		if ( null !== $catalog_media ) { $config['publicCatalogMedia'] = $catalog_media; }
		if ( is_callable( array( 'KTK_Storefront_Public_Content', 'avif_gallery_ready' ) ) && KTK_Storefront_Public_Content::avif_gallery_ready() ) {
			$config['publicGalleryAvif'] = true;
			$thumbnails = self::product_thumbnail_images();
			if ( null !== $thumbnails ) { $config['publicGalleryThumbnails'] = $thumbnails; }
		}
		$native_media = is_callable( array( 'KTK_Storefront_Public_Content', 'responsive_gallery_configuration' ) )
			? KTK_Storefront_Public_Content::responsive_gallery_configuration() : null;
		if ( null !== $native_media ) { $config['publicProductMedia'] = $native_media; }

		wp_add_inline_script(
			'ktk-storefront',
			'window.KTK_STOREFRONT = ' . wp_json_encode( $config ) . ';',
			'before'
		);
	}

	/** Missing/changed optional thumbnails retain the exact existing gallery. */
	public static function product_thumbnail_images() {
		try {
			if ( ! is_callable( array( 'KTK_Storefront_Public_Content', 'avif_gallery_ready' ) ) || ! KTK_Storefront_Public_Content::avif_gallery_ready() ) { return null; }
			$file = __DIR__ . '/class-ktk-storefront-product-thumbnails.php';
			if ( ! is_file( $file ) || is_link( $file ) || filesize( $file ) > 16384
				|| hash_file( 'sha256', $file ) !== 'f8b541ea92750488c8e44fd903d3cdeed0d17071b27036d8c11a2c0f8e07a771' ) { return null; }
			require_once $file;
			return KTK_Storefront_Product_Thumbnails::data();
		} catch ( Throwable $error ) { return null; }
	}

	public static function staging_ga4_purchase_config() {
		$measurement_id = self::STAGING_GA4_MEASUREMENT_ID;
		$home = parse_url( home_url( '/' ) );
		$path = (string) parse_url( $_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH );
		if ( ( $home['scheme'] ?? '' ) !== 'https' || ( $home['host'] ?? '' ) !== 'krawlthroughkrakow.com'
			|| ! empty( $home['port'] ) || rtrim( $home['path'] ?? '', '/' ) !== '/staging'
			|| strtolower( $_SERVER['HTTP_HOST'] ?? '' ) !== 'krawlthroughkrakow.com'
			|| ! preg_match( '#^/staging/store2(?:/|$)#D', $path )
			|| ! preg_match( '/^G-[A-Z0-9]{6,15}$/D', $measurement_id )
			|| in_array( $measurement_id, array( 'G-58KDXF12R8', 'G-8F5KMPDYEB' ), true ) ) {
			return null;
		}
		return array( 'enabled' => true, 'environment' => 'staging', 'measurementId' => $measurement_id );
	}

	public static function output_clarity_consent_bridge() {
		?>
		<script id="ktk-clarity-consent-bridge" class="_iub_cs_skip" data-cmp-ab="2">
		(function (window, document) {
			if (window.__ktkClarityConsentBridge) return;
			window.__ktkClarityConsentBridge = true;
			window.clarity = window.clarity || function () {
				(window.clarity.q = window.clarity.q || []).push(arguments);
			};

			var lastConsent = null;
			function applyConsent(granted) {
				if (lastConsent === granted) return;
				lastConsent = granted;
				window.KTK_ANALYTICS_CONSENT = granted;
				window.clarity('consentv2', {
					ad_Storage: 'denied',
					analytics_Storage: granted ? 'granted' : 'denied'
				});
				window.dispatchEvent(new CustomEvent('ktk:analytics-consent', {
					detail: { analytics: granted }
				}));
			}

			function readIubendaCookieConsent() {
				var cookies = String(document.cookie || '').split(';');
				for (var index = 0; index < cookies.length; index += 1) {
					var parts = cookies[index].trim().split('=');
					var name = parts.shift();
					if (!name || name.indexOf('_iub_cs-') !== 0 || !parts.length) continue;
					try {
						var value = JSON.parse(decodeURIComponent(parts.join('=')));
						var purposes = value && (value.purposes
							|| (value.preferences && value.preferences.purposes));
						if (purposes && Object.prototype.hasOwnProperty.call(purposes, '4')) {
							return purposes['4'] === true;
						}
						if (value && typeof value.consent === 'boolean') return value.consent;
					} catch (error) {
						continue;
					}
				}
				return null;
			}

			function readIubendaConsent() {
				try {
					var api = window._iub && window._iub.cs && window._iub.cs.api;
					if (!api) return readIubendaCookieConsent();
					var preferences = typeof api.getPreferences === 'function'
						? api.getPreferences()
						: null;
					if (preferences && preferences.purposes
						&& Object.prototype.hasOwnProperty.call(preferences.purposes, '4')) {
						return preferences.purposes['4'] === true;
					}
					var preferenceId = typeof api.getPreferenceId === 'function'
						? api.getPreferenceId()
						: '';
					if (preferenceId && typeof api.isConsentGiven === 'function') {
						return api.isConsentGiven() === true;
					}
				} catch (error) {
					return readIubendaCookieConsent();
				}
				return readIubendaCookieConsent();
			}

			function syncConsent() {
				var consent = readIubendaConsent();
				if (consent !== null) applyConsent(consent);
			}

			var initialConsent = readIubendaConsent();
			applyConsent(initialConsent === true);

			var dataLayer = window.dataLayer = window.dataLayer || [];
			var originalPush = dataLayer.push;
			dataLayer.push = function () {
				for (var index = 0; index < arguments.length; index += 1) {
					var eventName = arguments[index] && arguments[index].event;
					if (eventName === 'iubenda_consent_given_purpose_4'
						|| eventName === 'iubenda_preference_not_needed') {
						applyConsent(true);
					} else if (eventName && eventName.indexOf('iubenda_') === 0) {
						window.setTimeout(syncConsent, 0);
					}
				}
				return originalPush.apply(this, arguments);
			};

			document.addEventListener('pointerup', function () {
				window.setTimeout(syncConsent, 100);
			}, { passive: true });
			window.addEventListener('focus', syncConsent);
			var attempts = 0;
			var consentTimer = window.setInterval(function () {
				attempts += 1;
				syncConsent();
				if (attempts >= 60 || lastConsent !== null) {
					window.clearInterval(consentTimer);
				}
			}, 500);
		})(window, document);
		</script>
		<?php
	}

	public static function dequeue_unused_assets() {
		if ( ! self::is_storefront_request() ) {
			return;
		}

		self::dequeue_unused_asset_group( wp_styles(), 'style' );
		self::dequeue_unused_asset_group( wp_scripts(), 'script' );
		self::dequeue_empty_product_forms();
	}

	/** The first-party transform already omits this exact empty legacy integration. */
	public static function dequeue_empty_product_forms() {
		try {
			if ( ! class_exists( 'KTK_Storefront_Catalog_View' )
				|| ! ( KTK_Storefront_Catalog_View::product_request_eligible() || KTK_Storefront_Catalog_View::product_attribution_request_eligible() || ( is_callable( array( 'KTK_Storefront_Catalog_View', 'product_saved_browser_request_eligible' ) ) && KTK_Storefront_Catalog_View::product_saved_browser_request_eligible() ) )
				|| ! defined( 'KTK_FIRST_PARTY_CONSENT' ) || KTK_FIRST_PARTY_CONSENT !== true
				|| ! function_exists( 'ktk_consent_request_scope' ) || ! ktk_consent_request_scope()
				|| ! function_exists( 'ktk_consent_bundle_ready' ) || ! ktk_consent_bundle_ready()
				|| ! function_exists( 'wp_scripts' ) || ! function_exists( 'wp_script_is' ) || ! function_exists( 'wp_dequeue_script' ) ) { return; }
			$registry = wp_scripts();
			$asset = $registry->registered['iubenda-forms'] ?? null;
			if ( ! is_object( $registry ) || ! method_exists( $registry, 'get_data' ) || ! is_object( $asset )
				|| ! in_array( 'iubenda-forms', (array) $registry->queue, true )
				|| $asset->src !== 'https://krawlthroughkrakow.com/staging/wp-content/plugins/iubenda-cookie-law-solution/assets/js/frontend.js'
				|| $asset->ver !== '3.13.8' || $asset->deps !== array( 'jquery' ) ) { return; }
			$extra = (array) $asset->extra;
			$keys = array_keys( $extra ); sort( $keys, SORT_STRING );
			$data = $registry->get_data( 'iubenda-forms', 'data' );
			if ( $keys !== array( 'data', 'group' ) || ! in_array( $extra['group'], array( 0, 1 ), true ) || ! is_string( $data )
				|| ! hash_equals( '34ecdaa23163aa9a347f8041142738946e71f21b92beb830dd246212d3e819cf', hash( 'sha256', $data ) )
				|| trim( $data ) !== 'var iubFormParams = [];'
				|| wp_script_is( 'iubenda-cons-cdn', 'enqueued' ) || wp_script_is( 'iubenda-cons', 'enqueued' ) ) { return; }
			// Keep every registration and dependency intact. WordPress still resolves
			// jQuery, or this integration, if another queued script depends on it.
			wp_dequeue_script( 'iubenda-forms' );
			self::$empty_product_forms_dequeued = true;
		} catch ( Throwable $error ) { return; }
	}

	/** The empty integration's two transports are registered later, during the footer. */
	public static function filter_empty_product_consent_scripts( $handles ) {
		try {
			if ( ! self::$empty_product_forms_dequeued || ! is_array( $handles ) || count( $handles ) > 256
				|| ! class_exists( 'KTK_Storefront_Catalog_View' ) || ! KTK_Storefront_Catalog_View::product_presentation_eligible()
				|| (string) get_query_var( 'ktk_storefront_path' ) !== 'pub-crawl-28'
				|| ! defined( 'KTK_FIRST_PARTY_CONSENT' ) || KTK_FIRST_PARTY_CONSENT !== true
				|| ! function_exists( 'ktk_consent_bundle_ready' ) || ! ktk_consent_bundle_ready()
				|| ! function_exists( 'wp_scripts' ) || ! function_exists( 'wp_json_encode' ) ) { return $handles; }
			foreach ( $handles as $handle ) { if ( ! is_string( $handle ) ) { return $handles; } }
			$targets = array( 'iubenda-cons-cdn', 'iubenda-cons' );
			if ( count( array_intersect( $handles, $targets ) ) !== 2 || in_array( 'iubenda-forms', $handles, true ) ) { return $handles; }
			$registry = wp_scripts();
			if ( ! is_object( $registry ) || ! method_exists( $registry, 'get_data' ) ) { return $handles; }
			$forms = $registry->registered['iubenda-forms'] ?? null;
			if ( ! is_object( $forms ) || $forms->src !== 'https://krawlthroughkrakow.com/staging/wp-content/plugins/iubenda-cookie-law-solution/assets/js/frontend.js'
				|| $forms->ver !== '3.13.8' || $forms->deps !== array( 'jquery' )
				|| ! hash_equals( '34ecdaa23163aa9a347f8041142738946e71f21b92beb830dd246212d3e819cf', hash( 'sha256', (string) $registry->get_data( 'iubenda-forms', 'data' ) ) ) ) { return $handles; }
			$form_extra = (array) $forms->extra; $form_keys = array_keys( $form_extra ); sort( $form_keys, SORT_STRING );
			if ( $form_keys !== array( 'data', 'group' ) || ! in_array( $form_extra['group'], array( 0, 1 ), true ) ) { return $handles; }
			foreach ( array( 'iubenda-cons-cdn' => '//cdn.iubenda.com/cons/iubenda_cons.js',
				'iubenda-cons' => 'https://krawlthroughkrakow.com/staging/wp-content/plugins/iubenda-cookie-law-solution/assets/js/cons.js' ) as $handle => $src ) {
				$node = $registry->registered[$handle] ?? null;
				if ( ! is_object( $node ) || $node->src !== $src || $node->ver !== '3.13.8' || $node->deps !== array() ) { return $handles; }
				$extra = (array) $node->extra; $keys = array_keys( $extra ); sort( $keys, SORT_STRING );
				if ( $keys !== ( $handle === 'iubenda-cons' ? array( 'data', 'group' ) : array( 'group' ) ) || ( $extra['group'] ?? null ) !== 1 ) { return $handles; }
			}
			$data = $registry->get_data( 'iubenda-cons', 'data' ); $prefix = 'var iubConsParams = ';
			if ( ! is_string( $data ) || strlen( $data ) > 2048 || ! str_starts_with( $data, $prefix ) || ! str_ends_with( $data, ';' ) ) { return $handles; }
			$params = json_decode( substr( $data, strlen( $prefix ), -1 ), true, 16, JSON_THROW_ON_ERROR );
			if ( ! is_array( $params ) || array_keys( $params ) !== array( 'api_key', 'log_level', 'logger', 'send_from_local_storage_at_load' )
				|| ! is_string( $params['api_key'] ) || ! preg_match( '/^[A-Za-z0-9]{32}$/D', $params['api_key'] )
				|| $params['log_level'] !== 'error' || $params['logger'] !== 'console' || $params['send_from_local_storage_at_load'] !== 'true'
				|| $data !== $prefix . wp_json_encode( $params ) . ';' ) { return $handles; }
			// A queued dependency consumer keeps the entire original list. Registrations,
			// queues, inline data and native dependency resolution are never rewritten.
			foreach ( $handles as $handle ) {
				if ( ! is_string( $handle ) || ! isset( $registry->registered[$handle] ) ) { return $handles; }
				if ( ! in_array( $handle, $targets, true ) && array_intersect( (array) $registry->registered[$handle]->deps, $targets ) ) { return $handles; }
			}
			return array_values( array_diff( $handles, $targets ) );
		} catch ( Throwable $error ) { return $handles; }
	}

	private static function dequeue_unused_asset_group( $registry, $type ) {
		foreach ( (array) $registry->queue as $handle ) {
			if ( 'ktk-storefront' === $handle || ! isset( $registry->registered[ $handle ] ) ) {
				continue;
			}

			$asset = $registry->registered[ $handle ];
			$src = is_string( $asset->src ) ? strtolower( $asset->src ) : '';
			$normalized_handle = strtolower( (string) $handle );
			$is_ecwid = 0 === strpos( $normalized_handle, 'ecwid-' )
				|| false !== strpos( $src, '/plugins/ecwid-shopping-cart/' );
			$is_divi = false !== strpos( $src, '/themes/divi/' )
				|| false !== strpos( $src, '/wp-content/et-cache/' );

			if ( ! $is_ecwid && ! $is_divi ) {
				continue;
			}

			if ( 'style' === $type ) {
				wp_dequeue_style( $handle );
			} else {
				wp_dequeue_script( $handle );
			}
		}
	}

	private static function asset_version( $path ) {
		if ( ! file_exists( $path ) ) {
			return KTK_STOREFRONT_VERSION;
		}

		$hash = hash_file( 'sha256', $path );
		return false !== $hash ? substr( $hash, 0, 12 ) : (string) filemtime( $path );
	}

	public static function output_font_preloads() {
		if ( ! self::is_storefront_request() ) {
			return;
		}

		$font_base_url = KTK_STOREFRONT_URL . 'assets/';
		$fonts = array(
			'storefront-montserrat-latin.woff2',
			'storefront-oswald-latin.woff2',
		);

		foreach ( $fonts as $font ) {
			if ( 'storefront-oswald-latin.woff2' === $font ) {
				$inline_font = self::catalog_inline_font_html();
				if ( '' !== $inline_font && preg_match( '~url\((data:font/woff2;base64,[A-Za-z0-9+/=]+)\)~', $inline_font, $match ) ) {
					// Start decoding the identical embedded font before the large theme
					// head and catalogue are parsed; inline CSS alone can still swap late.
					echo '<link id="ktk-catalog-oswald-preload" rel="preload" href="' . esc_attr( $match[1] ) . '" as="font" type="font/woff2" crossorigin>' . "\n";
					continue;
				}
			}
			printf(
				'<link rel="preload" href="%s" as="font" type="font/woff2" crossorigin>%s',
				esc_url( $font_base_url . $font ),
				"\n"
			);
		}
	}

	private static function storefront_path() {
		return trim( sanitize_text_field( (string) get_query_var( self::QUERY_PATH ) ), '/' );
	}

	private static function product_slug() {
		$path = self::storefront_path();
		if ( '' === $path || false !== strpos( $path, '/' ) || in_array( $path, array( 'cart', 'checkout' ), true ) ) {
			return '';
		}

		return sanitize_title( $path );
	}

	private static function storefront_api_base() {
		$api_base = defined( 'KTK_STOREFRONT_API_BASE' )
			? KTK_STOREFRONT_API_BASE
			: 'https://omni-lodge.com/api/storefront';

		return apply_filters( 'ktk_storefront_api_base', $api_base );
	}

	private static function product_payload( $slug ) {
		static $products = array();
		if ( isset( $products[ $slug ] ) ) {
			return $products[ $slug ];
		}

		$cache_key = 'product_' . $slug;
		$cached = get_transient( 'ktk_sf_' . md5( $cache_key ) );
		if ( is_array( $cached ) && isset( $cached['product'] ) && is_array( $cached['product'] ) ) {
			// Match the in-flight product even if its shared transient expires before body rendering.
			self::$public_product_policies[ $slug ] = is_array( $cached['storefrontConfig']['cancellationPolicy'] ?? null ) ? $cached['storefrontConfig']['cancellationPolicy'] : null;
			$products[ $slug ] = $cached['product'];
			return $products[ $slug ];
		}

		$response = wp_remote_get(
			untrailingslashit( self::storefront_api_base() ) . '/products/' . rawurlencode( $slug ),
			array(
				'timeout' => 8,
				'headers' => array( 'Accept' => 'application/json' ),
			)
		);
		if ( self::public_html_enabled() && ! is_wp_error( $response ) && 404 === (int) wp_remote_retrieve_response_code( $response ) ) {
			$content_type = wp_remote_retrieve_header( $response, 'content-type' );
			$error = json_decode( wp_remote_retrieve_body( $response ), true );
			if ( is_string( $content_type ) && preg_match( '~^application/json(?:\s*;|$)~iD', $content_type )
				&& is_array( $error ) && 1 === count( $error ) && ( $error['message'] ?? null ) === 'Product not found.' ) {
				// Request-local evidence only: never cache absence or infer it from an outage.
				self::$missing_products[ $slug ] = true;
			}
		}
		if ( is_wp_error( $response ) || 200 !== (int) wp_remote_retrieve_response_code( $response ) ) {
			$products[ $slug ] = array();
			return $products[ $slug ];
		}

		$payload = json_decode( wp_remote_retrieve_body( $response ), true );
		if ( ! is_array( $payload ) || ! isset( $payload['product'] ) || ! is_array( $payload['product'] ) ) {
			$products[ $slug ] = array();
			return $products[ $slug ];
		}

		self::$public_product_policies[ $slug ] = is_array( $payload['storefrontConfig']['cancellationPolicy'] ?? null ) ? $payload['storefrontConfig']['cancellationPolicy'] : null;
		set_transient( 'ktk_sf_' . md5( $cache_key ), $payload, self::CACHE_TTL );
		$products[ $slug ] = $payload['product'];
		return $products[ $slug ];
	}

	private static function normalized_text( $value ) {
		$text = html_entity_decode( wp_strip_all_tags( (string) $value ), ENT_QUOTES, get_bloginfo( 'charset' ) );
		return trim( preg_replace( '/\s+/u', ' ', $text ) );
	}

	private static function truncate_description( $description, $length = 200 ) {
		$description = self::normalized_text( $description );
		if ( function_exists( 'mb_strlen' ) && mb_strlen( $description ) <= $length ) {
			return $description;
		}
		if ( ! function_exists( 'mb_strlen' ) && strlen( $description ) <= $length ) {
			return $description;
		}

		$excerpt = wp_html_excerpt( $description, $length - 3, '' );
		$excerpt = preg_replace( '/\s+\S*$/u', '', $excerpt );
		return rtrim( $excerpt, " \t\n\r\0\x0B,.;:-" ) . '...';
	}

	private static function product_description( $product ) {
		$content = isset( $product['config']['content'] ) && is_array( $product['config']['content'] )
			? $product['config']['content']
			: array();
		if ( self::public_html_enabled() ) { $content = KTK_Storefront_Public_Content::resolve( $product ); }
		$parts = array();

		$fields = ! empty( $content['pastCampaign'] ) ? array( 'summary', 'description' ) : array( 'description', 'summary' );
		foreach ( $fields as $field ) {
			$value = isset( $content[ $field ] ) ? self::normalized_text( $content[ $field ] ) : '';
			if ( '' !== $value && ! in_array( $value, $parts, true ) ) {
				$parts[] = $value;
			}
		}
		if ( isset( $content['highlights'] ) && is_array( $content['highlights'] ) ) {
			foreach ( $content['highlights'] as $highlight ) {
				$value = self::normalized_text( $highlight );
				if ( '' !== $value && ! in_array( $value, $parts, true ) ) {
					$parts[] = $value;
				}
			}
		}

		$description = implode( '. ', array_map( function ( $part ) {
			return rtrim( $part, " \t\n\r\0\x0B.!?" );
		}, $parts ) );
		if ( '' === $description ) {
			$description = sprintf( 'Book %s in Krakow with Krawl Through Krakow.', self::normalized_text( $product['name'] ?? 'an experience' ) );
		}

		return self::truncate_description( $description );
	}

	private static function product_images( $product ) {
		$images = array();
		if ( ! empty( $product['imageUrl'] ) ) {
			$images[] = array(
				'url' => $product['imageUrl'],
				'alt' => sprintf( '%s experience in Krakow', self::normalized_text( $product['name'] ?? 'Krawl Through Krakow' ) ),
			);
		}
		if ( isset( $product['images'] ) && is_array( $product['images'] ) ) {
			foreach ( $product['images'] as $image ) {
				$images[] = is_array( $image ) ? $image : array( 'url' => $image );
			}
		}
		if ( self::public_html_enabled() ) {
			foreach ( KTK_Storefront_Public_Content::resolve( $product )['gallery'] as $url ) {
				$images[] = array( 'url' => $url );
			}
		}

		$normalized = array();
		$seen = array();
		foreach ( $images as $image ) {
			$url = isset( $image['url'] ) ? esc_url_raw( $image['url'] ) : '';
			if ( '' === $url || isset( $seen[ $url ] ) ) {
				continue;
			}
			$seen[ $url ] = true;
			$normalized[] = array(
				'url' => $url,
				'alt' => ! empty( $image['alt'] ) ? self::normalized_text( $image['alt'] ) : sprintf( '%s experience in Krakow', self::normalized_text( $product['name'] ?? 'Krawl Through Krakow' ) ),
				'width' => isset( $image['width'] ) ? absint( $image['width'] ) : 0,
				'height' => isset( $image['height'] ) ? absint( $image['height'] ) : 0,
			);
		}

		return $normalized;
	}

	private static function metadata() {
		static $metadata = null;
		if ( null !== $metadata ) {
			return $metadata;
		}

		$path = self::storefront_path();
		$slug = self::product_slug();
		$canonical = home_url( '/store2/' );
		$metadata = array(
			'title' => 'Krakow Experiences | Krawl Through Krakow',
			'description' => 'Book unforgettable Krakow experiences, nightlife activities and group events with Krawl Through Krakow.',
			'canonical' => $canonical,
			'image' => array(),
			'images' => array(),
			'product' => array(),
			'indexable' => '' === $path,
		);

		if ( '' === $slug ) {
			if ( 'cart' === $path ) {
				$metadata['title'] = 'Your Cart | Krawl Through Krakow';
				$metadata['canonical'] = home_url( '/store2/cart/' );
			} elseif ( 0 === strpos( $path, 'checkout' ) ) {
				$metadata['title'] = 'Checkout | Krawl Through Krakow';
				$metadata['canonical'] = home_url( '/store2/checkout/' );
			}
			return $metadata;
		}

		$product = self::product_payload( $slug );
		if ( empty( $product ) ) {
			$metadata['canonical'] = home_url( '/store2/' . $slug . '/' );
			$metadata['indexable'] = false;
			if ( self::public_not_found() ) {
				$metadata['title'] = 'Experience not found | Krawl Through Krakow';
				$metadata['description'] = 'The requested experience could not be found. Browse current Krakow experiences or contact our local team.';
			}
			return $metadata;
		}

		$name = self::normalized_text( $product['name'] ?? 'Krakow Experience' );
		$images = self::product_images( $product );
		$metadata['title'] = $name . ' | Krawl Through Krakow';
		$metadata['description'] = self::product_description( $product );
		$metadata['canonical'] = home_url( '/store2/' . $slug . '/' );
		$metadata['image'] = $images[0] ?? array();
		$metadata['images'] = $images;
		$metadata['product'] = $product;
		$metadata['indexable'] = true;
		return $metadata;
	}

	private static function output_meta_tag( $attribute, $name, $content ) {
		if ( '' === (string) $content ) {
			return;
		}
		printf( "<meta %s=\"%s\" content=\"%s\" />\n", esc_attr( $attribute ), esc_attr( $name ), esc_attr( $content ) );
	}

	public static function output_storefront_metadata() {
		if ( ! self::is_storefront_request() ) {
			return;
		}

		$metadata = self::metadata();
		$product = $metadata['product'];
		$image = $metadata['image'];
		$name = ! empty( $product ) ? self::normalized_text( $product['name'] ?? '' ) : $metadata['title'];

		echo "<!-- KTK Storefront metadata -->\n";
		self::output_meta_tag( 'name', 'description', $metadata['description'] );
		printf( "<link rel=\"canonical\" href=\"%s\" />\n", esc_url( $metadata['canonical'] ) );
		self::output_meta_tag( 'property', 'og:title', $metadata['title'] );
		self::output_meta_tag( 'property', 'og:description', $metadata['description'] );
		self::output_meta_tag( 'property', 'og:type', ! empty( $product ) ? 'product' : 'website' );
		self::output_meta_tag( 'property', 'og:url', $metadata['canonical'] );
		self::output_meta_tag( 'property', 'og:site_name', 'Krawl Through Krakow' );
		self::output_meta_tag( 'property', 'og:locale', 'en_US' );
		if ( ! empty( $image['url'] ) ) {
			self::output_meta_tag( 'property', 'og:image', $image['url'] );
			self::output_meta_tag( 'property', 'og:image:secure_url', $image['url'] );
			self::output_meta_tag( 'property', 'og:image:type', self::image_mime_type( $image['url'] ) );
			self::output_meta_tag( 'property', 'og:image:alt', $image['alt'] );
			if ( ! empty( $image['width'] ) && ! empty( $image['height'] ) ) {
				self::output_meta_tag( 'property', 'og:image:width', $image['width'] );
				self::output_meta_tag( 'property', 'og:image:height', $image['height'] );
			}
		}
		$past_campaign = self::public_html_enabled() && ! empty( $product ) ? KTK_Storefront_Public_Content::past_campaign( $product ) : null;
		if ( ! $past_campaign && ! empty( $product['price']['amount'] ) && ! empty( $product['price']['currency'] ) ) {
			self::output_meta_tag( 'property', 'product:price:amount', number_format( (float) $product['price']['amount'], 2, '.', '' ) );
			self::output_meta_tag( 'property', 'product:price:currency', strtoupper( sanitize_text_field( $product['price']['currency'] ) ) );
			self::output_meta_tag( 'property', 'product:availability', 'in stock' );
		}
		if ( ! empty( $product['id'] ) ) {
			self::output_meta_tag( 'property', 'product:retailer_item_id', (string) absint( $product['id'] ) );
		}
		self::output_meta_tag( 'name', 'twitter:card', ! empty( $image ) ? 'summary_large_image' : 'summary' );
		self::output_meta_tag( 'name', 'twitter:title', $metadata['title'] );
		self::output_meta_tag( 'name', 'twitter:description', $metadata['description'] );
		if ( ! empty( $image['url'] ) ) {
			self::output_meta_tag( 'name', 'twitter:image', $image['url'] );
			self::output_meta_tag( 'name', 'twitter:image:alt', $image['alt'] );
		}

		if ( ! empty( $product ) ) {
			$schema = self::product_schema( $metadata, $name );
			printf(
				"<script type=\"application/ld+json\">%s</script>\n",
				self::product_schema_json( $schema, $metadata )
			);
		}
		echo "<!-- /KTK Storefront metadata -->\n";
	}

	/** Keep JSON text intact when the downstream HTML serializer escapes accents. */
	private static function product_schema_json( $schema, $metadata ) {
		$flags = JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP;
		if ( home_url( '/' ) === 'https://krawlthroughkrakow.com/staging/'
			&& site_url( '/' ) === 'https://krawlthroughkrakow.com/staging/'
			&& ( $metadata['canonical'] ?? '' ) === 'https://krawlthroughkrakow.com/staging/store2/pub-crawl-28/'
			&& ( $metadata['product']['id'] ?? null ) === 28
			&& in_array( $_SERVER['REQUEST_METHOD'] ?? '', array( 'GET', 'HEAD' ), true ) ) {
			$flags &= ~JSON_UNESCAPED_UNICODE;
		}
		return wp_json_encode( $schema, $flags );
	}

	private static function image_mime_type( $url ) {
		$extension = strtolower( pathinfo( (string) wp_parse_url( $url, PHP_URL_PATH ), PATHINFO_EXTENSION ) );
		$types = array(
			'gif' => 'image/gif',
			'jpeg' => 'image/jpeg',
			'jpg' => 'image/jpeg',
			'png' => 'image/png',
			'webp' => 'image/webp',
		);
		return $types[ $extension ] ?? 'image/jpeg';
	}

	private static function product_schema( $metadata, $name ) {
		$product = $metadata['product'];
		$schema_product = array(
			'@type' => 'Product',
			'@id' => $metadata['canonical'] . '#product',
			'name' => $name,
			'description' => $metadata['description'],
			'url' => $metadata['canonical'],
			'image' => array_values( wp_list_pluck( $metadata['images'], 'url' ) ),
			'sku' => 'KTK-' . absint( $product['id'] ?? 0 ),
			'brand' => array(
				'@type' => 'Brand',
				'name' => 'Krawl Through Krakow',
			),
		);
		if ( ! empty( $product['productType']['name'] ) ) {
			$schema_product['category'] = self::normalized_text( $product['productType']['name'] );
		}
		if ( isset( $product['price']['amount'], $product['price']['currency'] ) && is_numeric( $product['price']['amount'] ) ) {
			$schema_product['offers'] = array(
				'@type' => 'Offer',
				'url' => add_query_arg( 'book', '1', $metadata['canonical'] ),
				'price' => number_format( (float) $product['price']['amount'], 2, '.', '' ),
				'priceCurrency' => strtoupper( sanitize_text_field( $product['price']['currency'] ) ),
				'availability' => 'https://schema.org/InStock',
				'itemCondition' => 'https://schema.org/NewCondition',
				'seller' => array(
					'@type' => 'Organization',
					'name' => 'Krawl Through Krakow',
					'url' => home_url( '/' ),
				),
			);
		}

		$webpage = array(
			'@type' => 'WebPage',
			'@id' => $metadata['canonical'] . '#webpage',
			'url' => $metadata['canonical'],
			'name' => $metadata['title'],
			'description' => $metadata['description'],
			'mainEntity' => array( '@id' => $metadata['canonical'] . '#product' ),
		);
		if ( ! empty( $metadata['image']['url'] ) ) {
			$webpage['primaryImageOfPage'] = $metadata['image']['url'];
		}
		if ( self::public_html_enabled() && KTK_Storefront_Public_Content::past_campaign( $product ) ) {
			unset( $webpage['mainEntity'] );
			return array( '@context' => 'https://schema.org', '@graph' => array( $webpage ) );
		}

		return array(
			'@context' => 'https://schema.org',
			'@graph' => array(
				$webpage,
				$schema_product,
			),
		);
	}

	public static function exclude_rocket_css( $excluded ) {
		$excluded[] = '/wp-content/plugins/ktk-storefront/assets/storefront.css';
		return array_values( array_unique( $excluded ) );
	}

	public static function exclude_rocket_js( $excluded ) {
		$excluded[] = '/wp-content/plugins/ktk-storefront/assets/storefront.js';
		$excluded[] = 'ktk-storefront/assets/storefront.js';
		$excluded[] = 'ktk-storefront/assets/storefront-product-';
		$excluded[] = 'ktk-storefront/assets/storefront-booking-';
		$excluded[] = 'window.KTK_STOREFRONT';
		return array_values( array_unique( $excluded ) );
	}

	public static function exclude_storefront_speculation( $excluded_paths ) {
		$excluded_paths[] = '/store2/*';
		return array_values( array_unique( $excluded_paths ) );
	}

	public static function register_rest_routes() {
		register_rest_route(
			self::REST_NAMESPACE,
			'/config',
			array(
				'methods' => WP_REST_Server::READABLE,
				'callback' => array( __CLASS__, 'proxy_storefront_config' ),
				'permission_callback' => '__return_true',
			)
		);

		register_rest_route(
			self::REST_NAMESPACE,
			'/product-groups',
			array(
				'methods' => WP_REST_Server::READABLE,
				'callback' => array( __CLASS__, 'proxy_product_groups' ),
				'permission_callback' => '__return_true',
			)
		);

		register_rest_route(
			self::REST_NAMESPACE,
			'/success-referrals',
			array(
				'methods' => WP_REST_Server::CREATABLE,
				'callback' => array( __CLASS__, 'proxy_success_referral' ),
				'permission_callback' => '__return_true',
			)
		);

		register_rest_route(
			self::REST_NAMESPACE,
			'/products',
			array(
				'methods' => WP_REST_Server::READABLE,
				'callback' => array( __CLASS__, 'proxy_product_list' ),
				'permission_callback' => '__return_true',
			)
		);

		register_rest_route(
			self::REST_NAMESPACE,
			'/products/(?P<slug>[a-z0-9-]+)',
			array(
				'methods' => WP_REST_Server::READABLE,
				'callback' => array( __CLASS__, 'proxy_product_detail' ),
				'permission_callback' => '__return_true',
				'args' => array(
					'slug' => array(
						'required' => true,
						'sanitize_callback' => 'sanitize_title',
					),
				),
			)
		);

		register_rest_route(
			self::REST_NAMESPACE,
			'/saved-carts/(?P<public_id>[a-f0-9-]{36})',
			array(
				'methods' => WP_REST_Server::READABLE,
				'callback' => array( __CLASS__, 'proxy_saved_cart' ),
				'permission_callback' => '__return_true',
			)
		);

		register_rest_route(
			self::REST_NAMESPACE,
			'/ongoing-carts/(?P<public_id>[a-f0-9-]{36})',
			array(
				'methods' => WP_REST_Server::READABLE,
				'callback' => array( __CLASS__, 'proxy_ongoing_cart' ),
				'permission_callback' => '__return_true',
			)
		);

		register_rest_route(
			self::REST_NAMESPACE,
			'/ongoing-carts/(?P<public_id>[a-f0-9-]{36})/activity',
			array(
				'methods' => WP_REST_Server::CREATABLE,
				'callback' => array( __CLASS__, 'proxy_ongoing_cart_activity' ),
				'permission_callback' => '__return_true',
			)
		);

		register_rest_route(
			self::REST_NAMESPACE,
			'/ongoing-carts/session/(?P<session_id>[a-f0-9-]{36})',
			array(
				'methods' => WP_REST_Server::DELETABLE,
				'callback' => array( __CLASS__, 'proxy_dismiss_ongoing_cart' ),
				'permission_callback' => '__return_true',
			)
		);

		register_rest_route(
			self::REST_NAMESPACE,
			'/cart/quote',
			array(
				'methods' => WP_REST_Server::CREATABLE,
				'callback' => array( __CLASS__, 'proxy_cart_quote' ),
				'permission_callback' => '__return_true',
			)
		);

		register_rest_route(
			self::REST_NAMESPACE,
			'/checkout',
			array(
				'methods' => WP_REST_Server::CREATABLE,
				'callback' => array( __CLASS__, 'proxy_checkout' ),
				'permission_callback' => '__return_true',
			)
		);

		register_rest_route(
			self::REST_NAMESPACE,
			'/orders/(?P<public_id>[a-f0-9-]{36})/confirmation-activities',
			array(
				'methods' => WP_REST_Server::CREATABLE,
				'callback' => array( __CLASS__, 'proxy_confirmation_activities' ),
				'permission_callback' => '__return_true',
			)
		);

		register_rest_route(
			self::REST_NAMESPACE,
			'/orders/(?P<public_id>[a-f0-9-]{36})/confirm',
			array(
				'methods' => WP_REST_Server::CREATABLE,
				'callback' => array( __CLASS__, 'proxy_order_confirmation' ),
				'permission_callback' => '__return_true',
			)
		);

		register_rest_route(
			self::REST_NAMESPACE,
			'/orders/(?P<public_id>[a-f0-9-]{36})',
			array(
				'methods' => WP_REST_Server::READABLE,
				'callback' => array( __CLASS__, 'proxy_order_status' ),
				'permission_callback' => '__return_true',
			)
		);
	}

	public static function proxy_storefront_config() {
		return self::proxy_omnilodge_request( '/config', 'config' );
	}

	public static function proxy_product_list() {
		return self::proxy_omnilodge_request( '/products', 'catalog' );
	}

	public static function proxy_product_groups() {
		return self::proxy_omnilodge_request( '/product-groups' );
	}

	public static function proxy_success_referral( WP_REST_Request $request ) {
		$response = self::proxy_omnilodge_request( '/success-referrals', '', 'POST', $request->get_json_params() );
		if ( $response instanceof WP_REST_Response ) {
			$response->header( 'Cache-Control', 'private, no-store' );
		}
		return $response;
	}

	public static function proxy_product_detail( WP_REST_Request $request ) {
		$slug = sanitize_title( (string) $request->get_param( 'slug' ) );
		return self::proxy_omnilodge_request( '/products/' . rawurlencode( $slug ), 'product_' . $slug );
	}

	public static function proxy_cart_quote( WP_REST_Request $request ) {
		return self::proxy_omnilodge_request( '/cart/quote', '', 'POST', $request->get_json_params() );
	}

	public static function proxy_saved_cart( WP_REST_Request $request ) {
		$public_id = sanitize_text_field( (string) $request->get_param( 'public_id' ) );
		return self::proxy_omnilodge_request( '/saved-carts/' . rawurlencode( $public_id ), '' );
	}

	public static function proxy_ongoing_cart( WP_REST_Request $request ) {
		$public_id = sanitize_text_field( (string) $request->get_param( 'public_id' ) );
		$query = $request->get_query_params();
		$token = $query['rt'] ?? null;
		$path = '/ongoing-carts/' . rawurlencode( $public_id );
		// OmniLodge verifies the token, offer version and sent campaign together.
		if ( is_string( $token ) && preg_match( '/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}(?:\.[a-f0-9]{64})?$/iD', $token ) ) {
			$forward = array( 'rt' => $token );
			foreach ( array( 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content' ) as $key ) {
				$value = $query[ $key ] ?? null;
				if ( is_string( $value ) && '' !== $value && strlen( $value ) <= 1024 && ! preg_match( '/[\x00-\x1f\x7f]/', $value ) ) {
					$forward[ $key ] = $value;
				}
			}
			$path .= '?' . http_build_query( $forward, '', '&', PHP_QUERY_RFC3986 );
		}
		return self::proxy_omnilodge_request( $path, '' );
	}

	public static function proxy_ongoing_cart_activity( WP_REST_Request $request ) {
		$public_id = sanitize_text_field( (string) $request->get_param( 'public_id' ) );
		return self::proxy_omnilodge_request(
			'/ongoing-carts/' . rawurlencode( $public_id ) . '/activity',
			'',
			'POST',
			$request->get_json_params()
		);
	}

	public static function proxy_dismiss_ongoing_cart( WP_REST_Request $request ) {
		$session_id = sanitize_text_field( (string) $request->get_param( 'session_id' ) );
		return self::proxy_omnilodge_request(
			'/ongoing-carts/session/' . rawurlencode( $session_id ),
			'',
			'DELETE'
		);
	}

	public static function proxy_checkout( WP_REST_Request $request ) {
		return self::proxy_omnilodge_request( '/checkout', '', 'POST', $request->get_json_params() );
	}

	/** Optional order-scoped email choice. OmniLodge verifies the order token under lock. */
	public static function proxy_confirmation_activities( WP_REST_Request $request ) {
		$public_id = $request->get_url_params()['public_id'] ?? '';
		$body = $request->get_json_params();
		$fields = array( 'confirmationToken', 'action', 'choiceId' );
		if ( 'request' === ( $body['action'] ?? null ) ) {
			$fields = array_merge( $fields, array( 'version', 'source', 'decidedAt' ) );
		}
		if ( ! is_string( $public_id ) || ! preg_match( '/^[a-f0-9-]{36}$/D', $public_id )
			|| ! is_array( $body ) || ! in_array( $body['action'] ?? null, array( 'request', 'withdraw' ), true )
			|| count( $body ) !== count( $fields ) || array_diff( array_keys( $body ), $fields ) ) {
			return new WP_Error( 'ktk_invalid_email_choice', 'Invalid confirmation preference.', array( 'status' => 400 ) );
		}
		$response = self::proxy_omnilodge_request( '/orders/' . rawurlencode( $public_id ) . '/confirmation-activities', '', 'POST', $body );
		if ( $response instanceof WP_REST_Response ) {
			$response->header( 'Cache-Control', 'private, no-store' );
		}
		return $response;
	}

	public static function proxy_order_confirmation( WP_REST_Request $request ) {
		$public_id = sanitize_text_field( (string) $request->get_param( 'public_id' ) );
		return self::proxy_omnilodge_request(
			'/orders/' . rawurlencode( $public_id ) . '/confirm',
			'',
			'POST',
			$request->get_json_params()
		);
	}

	public static function proxy_order_status( WP_REST_Request $request ) {
		$public_id = sanitize_text_field( (string) $request->get_param( 'public_id' ) );
		return self::proxy_omnilodge_request( '/orders/' . rawurlencode( $public_id ), '' );
	}

	private static function proxy_omnilodge_request( $path, $cache_key = '', $method = 'GET', $body = null ) {
		$transient_key = 'ktk_sf_' . md5( $cache_key );
		$cached = $cache_key ? get_transient( $transient_key ) : false;

		if ( false !== $cached ) {
			return rest_ensure_response( $cached );
		}

		$api_base = defined( 'KTK_STOREFRONT_API_BASE' )
			? KTK_STOREFRONT_API_BASE
			: 'https://omni-lodge.com/api/storefront';
		$api_base = apply_filters( 'ktk_storefront_api_base', $api_base );

		$args = array(
			'method' => $method,
			'timeout' => 20,
			'headers' => array(
				'Accept' => 'application/json',
				'Content-Type' => 'application/json',
			),
		);

		if ( null !== $body ) {
			$args['body'] = wp_json_encode( is_array( $body ) ? $body : array() );
		}

		$response = wp_remote_request(
			untrailingslashit( $api_base ) . $path,
			$args
		);

		if ( is_wp_error( $response ) ) {
			return new WP_Error(
				'ktk_storefront_unavailable',
				'The experience catalog is temporarily unavailable.',
				array( 'status' => 502 )
			);
		}

		$status = (int) wp_remote_retrieve_response_code( $response );
		$payload = json_decode( wp_remote_retrieve_body( $response ), true );

		if ( ! is_array( $payload ) ) {
			return new WP_Error(
				'ktk_storefront_invalid_response',
				'The experience catalog returned an invalid response.',
				array( 'status' => 502 )
			);
		}

		if ( $status < 200 || $status >= 300 ) {
			// OmniLodge's shared error middleware returns { error: { message } }.
			// Preserve review-required/payment-state messages through the WordPress proxy.
			$message = isset( $payload['message'] ) && is_string( $payload['message'] )
				? $payload['message']
				: ( isset( $payload['error']['message'] ) && is_string( $payload['error']['message'] )
					? $payload['error']['message'] : 'Unable to load the experience catalog.' );
			return new WP_Error(
				'ktk_storefront_api_error',
				sanitize_text_field( $message ),
				array( 'status' => $status > 0 ? $status : 502 )
			);
		}

		if ( $cache_key ) {
			set_transient( $transient_key, $payload, self::CACHE_TTL );
		}
		return rest_ensure_response( $payload );
	}

	public static function filter_pre_document_title( $title ) {
		return self::is_storefront_request() ? self::metadata()['title'] : $title;
	}

	public static function filter_document_title( $parts ) {
		if ( self::is_storefront_request() ) {
			$parts['title'] = self::metadata()['title'];
			unset( $parts['tagline'], $parts['site'] );
		}
		return $parts;
	}

	public static function filter_robots( $robots ) {
		if ( ! self::is_storefront_request() ) {
			return $robots;
		}

		if ( self::metadata()['indexable'] ) {
			unset( $robots['noindex'], $robots['nofollow'], $robots['noarchive'] );
			$robots['index'] = true;
			$robots['follow'] = true;
			$robots['max-image-preview'] = 'large';
			return $robots;
		}

		unset( $robots['index'], $robots['follow'], $robots['max-image-preview'] );
		$robots['noindex'] = true;
		$robots['nofollow'] = true;
		$robots['noarchive'] = true;
		return $robots;
	}

	public static function filter_body_class( $classes ) {
		if ( self::is_storefront_request() ) {
			$classes[] = 'ktk-storefront-page';
		}
		return $classes;
	}

	private const META_ORDERING_BODIES = array(
		'31bd4b0882dd13a90dab3b1fb9795f645979fa959e17f5873865fe1a5f9f912c',
		'de332de462c2f02f6db63e5951badcd3d07cc0f348f75ffa648d48cc670dd34f',
		'b74c94c8bb401c0ae9c115b6e730ab422d27476cb0f4a5ebe7ce51b39f75f41d',
	);

	private const META_ORDERING_HELPER_PATHS = array(
		'/staging/wp-content/plugins/official-facebook-pixel/js/facebook_signal.js',
		'/staging/wp-content/plugins/official-facebook-pixel/core/../js/facebook_signal.js',
	);

	public static function register_meta_ordering() {
		add_filter( 'iubenda_initial_output', array( __CLASS__, 'group_meta_ordering' ) );
		foreach ( array( 'rocket_exclude_js', 'rocket_exclude_defer_js', 'rocket_delay_js_exclusions' ) as $hook ) {
			add_filter( $hook, array( __CLASS__, 'exclude_meta_ordering_helper' ), 20 );
		}
	}

	private static function meta_ordering_enabled() {
		if ( ! KTK_Storefront::public_html_enabled() || ! in_array( $_SERVER['REQUEST_METHOD'] ?? 'GET', array( 'GET', 'HEAD' ), true ) ) {
			return false;
		}
		$path = trim( (string) get_query_var( KTK_Storefront::QUERY_PATH ), '/' );
		if ( preg_match( '/^(?:cart|checkout|orders|saved-carts|ongoing-carts|order-confirmation)(?:-|\/|$)/', $path ) ) { return false; }
		// Catalog or a single public product-shaped slug only: no private/utility descendants.
		return '' === $path || 1 === preg_match( '/^[a-z0-9]+(?:-[a-z0-9]+)*-[0-9]+$/D', $path );
	}

	public static function exclude_meta_ordering_helper( $excluded ) {
		if ( ! self::meta_ordering_enabled() || ! is_array( $excluded ) ) { return $excluded; }
		return array_values( array_unique( array_merge( $excluded, self::META_ORDERING_HELPER_PATHS ) ) );
	}

	public static function group_meta_ordering( $output ) {
		if ( ! self::meta_ordering_enabled() || ! is_string( $output ) || strlen( $output ) > 2097152 || false !== strpos( $output, 'data-ktk-meta-ordering=' ) ) {
			return $output;
		}
		if ( ! preg_match_all( '~<script\b[^>]*>(.*?)</script\s*>~is', $output, $matches, PREG_OFFSET_CAPTURE ) ) { return $output; }
		$found = array();
		$helper = null;
		foreach ( $matches[0] as $index => $match ) {
			$body = $matches[1][ $index ][0];
			$open = substr( $match[0], 0, strpos( $match[0], '>' ) + 1 );
			if ( preg_match( '/\bid=["\']facebook-signal-js["\']/', $open ) ) {
				if ( null !== $helper || '' !== $body || preg_match( '/\b(?:async|defer|data-rocket-src)\b|rocketlazyloadscript/i', $open ) ) { return $output; }
				$ready = false;
				foreach ( self::META_ORDERING_HELPER_PATHS as $path ) {
					if ( false !== strpos( $open, 'src="https://krawlthroughkrakow.com' . $path . '?ver=5.2.2"' ) ) { $ready = true; }
				}
				if ( ! $ready ) { return $output; }
				$helper = $match[1];
			}
			$part = array_search( hash( 'sha256', $body ), self::META_ORDERING_BODIES, true );
			// Observed WP7.2/Meta5.2.2 differs only in its reported WordPress agent.
			// Keep the actual bytes and the same initializer slot; other versions fail closed.
			if ( false === $part && hash( 'sha256', $body ) === '84afe61b99dd3817add137c24a30c88d25aef62514410a4e559b52da57f986d6' ) { $part = 1; }
			if ( false === $part ) {
				// Never move a changed initializer, purchase, extra tracker or ambiguous fragment.
				if ( preg_match( '/\b(?:fbq|FacebookSignal)\b/', $body ) ) { return $output; }
				continue;
			}
			$allowed = array( '<script>', '<script type="text/javascript">', "<script type='text/javascript'>" );
			if ( 0 === $part ) { $allowed[] = '<script type="text/plain" class=" _iub_cs_activate-inline" data-iub-purposes="5">'; }
			// Iubenda may receive the already Rocket-optimized normal document.
			if ( 0 !== $part ) { $allowed[] = '<script type="text/rocketlazyloadscript" data-rocket-type="text/javascript">'; }
			if ( 0 !== $part ) { $allowed[] = "<script type=\"text/rocketlazyloadscript\" data-rocket-type='text/javascript'>"; }
			if ( isset( $found[ $part ] ) || ! in_array( $open, $allowed, true ) ) { return $output; }
			$found[ $part ] = array( 'body' => $body, 'offset' => $match[1], 'length' => strlen( $match[0] ) );
		}
		if ( 3 !== count( $found ) || null === $helper || ! ( $helper < $found[0]['offset'] && $found[0]['offset'] < $found[1]['offset'] && $found[1]['offset'] < $found[2]['offset'] ) ) {
			return $output;
		}
		$group = '<script type="text/plain" class="_iub_cs_activate-inline" data-iub-purposes="5" data-ktk-meta-ordering="v1">'
			. $found[0]['body'] . $found[1]['body'] . $found[2]['body'] . '</script>';
		// Change only the three complete tags, working backwards to retain every other byte.
		for ( $part = 2; $part >= 0; $part-- ) {
			$output = substr_replace( $output, 0 === $part ? $group : '', $found[ $part ]['offset'], $found[ $part ]['length'] );
		}
		return $output;
	}
}
