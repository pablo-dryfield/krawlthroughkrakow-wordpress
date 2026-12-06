<?php
/** Staging public-read alias; the original REST/security pipeline remains in use. */
if ( ! defined( 'ABSPATH' ) ) { exit; }

final class KTK_Product_API_Cache {
    const PATH = '/staging/store2/pub-crawl-28/data.json';
    const ROUTE = '/ktk-storefront/v1/products/pub-crawl-28';
    const PRODUCTS = array( 'pub-crawl-28' => 28, 'nye-pub-crawl-32' => 32 );

    private static function alias_slug() {
        foreach ( self::PRODUCTS as $slug => $id ) {
            if ( ( $_SERVER['REQUEST_URI'] ?? '' ) === '/staging/store2/' . $slug . '/data.json' ) { return $slug; }
        }
        return '';
    }

    public static function alias_request() {
        return self::alias_slug() !== ''
            && ( $_SERVER['HTTP_HOST'] ?? '' ) === 'krawlthroughkrakow.com'
            && empty( $_SERVER['QUERY_STRING'] )
            && in_array( $_SERVER['REQUEST_METHOD'] ?? '', array( 'GET', 'HEAD' ), true )
            && home_url( '/' ) === 'https://krawlthroughkrakow.com/staging/'
            && site_url( '/' ) === 'https://krawlthroughkrakow.com/staging/';
    }

    public static function route_request( $wp ) {
        if ( self::alias_request() && is_object( $wp ) ) {
            // Core rest_api_loaded runs next: normal authentication, permissions,
            // Wordfence, controller, response filters, CORS and JSON serialization.
            $wp->query_vars = array( 'rest_route' => '/ktk-storefront/v1/products/' . self::alias_slug() );
        }
    }

    public static function page_read_url( $config ) {
        $uri = $_SERVER['REQUEST_URI'] ?? '';
        $path = is_string( $uri ) ? parse_url( $uri, PHP_URL_PATH ) : null;
        $slug = is_array( $config ) ? ( $config['path'] ?? '' ) : '';
        if ( ! is_string( $slug ) || ! isset( self::PRODUCTS[$slug] )
            || ! in_array( $path, array( '/staging/store2/' . $slug . '/', '/staging/store2/' . $slug ), true )
            || ( $_SERVER['HTTP_HOST'] ?? '' ) !== 'krawlthroughkrakow.com'
            || ! in_array( $_SERVER['REQUEST_METHOD'] ?? '', array( 'GET', 'HEAD' ), true )
            || home_url( '/' ) !== 'https://krawlthroughkrakow.com/staging/'
            || site_url( '/' ) !== 'https://krawlthroughkrakow.com/staging/'
            || ( $config['restUrl'] ?? '' ) !== 'https://krawlthroughkrakow.com/staging/wp-json/ktk-storefront/v1'
            || ( $config['baseUrl'] ?? '' ) !== 'https://krawlthroughkrakow.com/staging/store2'
            || ( $config['siteUrl'] ?? '' ) !== 'https://krawlthroughkrakow.com/staging/'
            || ( function_exists( 'is_admin' ) && is_admin() )
            || ( function_exists( 'is_user_logged_in' ) && is_user_logged_in() ) ) { return ''; }
        return 'https://krawlthroughkrakow.com/staging/store2/' . $slug . '/data.json';
    }

    public static function response( $response, $server, $request ) {
        $slug = self::alias_slug();
        if ( ! self::alias_request() || $request->get_route() !== '/ktk-storefront/v1/products/' . $slug
            || ! ( $response instanceof WP_REST_Response ) ) { return $response; }
        $original_headers = $response->get_headers();
        $response->header( 'X-Robots-Tag', 'noindex, nofollow' );
        $response->header( 'Cloudflare-CDN-Cache-Control', 'no-store' );
        if ( 200 !== $response->get_status() || ! empty( $_SERVER['HTTP_COOKIE'] )
            || ! empty( $_SERVER['HTTP_AUTHORIZATION'] ) || ! empty( $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] )
            || ! empty( $_SERVER['HTTP_X_WP_NONCE'] ) || ! empty( $_SERVER['HTTP_ORIGIN'] )
            || ( function_exists( 'is_user_logged_in' ) && is_user_logged_in() ) ) { return $response; }
        foreach ( $original_headers as $name => $value ) {
            if ( strtolower( $name ) === 'set-cookie'
                || ( in_array( strtolower( $name ), array( 'cache-control', 'cdn-cache-control', 'cloudflare-cdn-cache-control', 'surrogate-control' ), true )
                    && preg_match( '/(?:private|no-store|no-cache)/i', (string) $value ) ) ) { return $response; }
        }
        $key = 'ktk_sf_' . md5( 'product_' . $slug );
        $expires = (int) get_option( '_transient_timeout_' . $key, 0 );
        $remaining = $expires - time();
        if ( $remaining < 1 || $remaining > 300 ) { return $response; }
        $cached = get_transient( $key ); $data = $response->get_data();
        if ( ! is_array( $cached ) || ! is_array( $data ) || ( $data['product']['id'] ?? null ) !== self::PRODUCTS[$slug]
            || ( $data['product']['slug'] ?? '' ) !== $slug
            || ( $cached['product'] ?? null ) !== $data['product'] ) { return $response; }
        // The CDN never outlives the existing five-minute cache. No stale grace,
        // browser cache lifetime or price/availability freshness is introduced.
        $response->header( 'Cloudflare-CDN-Cache-Control', 'public, max-age=' . $remaining . ', must-revalidate' );
        return $response;
    }

    public static function final_headers( $served, $response, $request, $server ) {
        if ( ! self::alias_request() || $request->get_route() !== '/ktk-storefront/v1/products/' . self::alias_slug()
            || ! ( $response instanceof WP_REST_Response ) || headers_sent() ) { return $served; }
        // Run after authentication, Wordfence response checks and normal CORS.
        // Work on a copy: original REST status, data and headers are untouched.
        $copy = self::response( clone $response, $server, $request );
        $headers = $copy->get_headers(); $control = $headers['Cloudflare-CDN-Cache-Control'] ?? 'no-store';
        if ( str_starts_with( $control, 'public, max-age=' ) ) {
            $original = headers_list(); $clean = self::without_rejected_meta_cookie( $original );
            if ( $clean !== $original ) {
                header_remove( 'Set-Cookie' );
                foreach ( $clean as $line ) { if ( stripos( $line, 'Set-Cookie:' ) === 0 ) { header( $line, false ); } }
            }
        }
        foreach ( headers_list() as $line ) {
            if ( preg_match( '/^Set-Cookie:/i', $line )
                || preg_match( '/^(?:Cache-Control|CDN-Cache-Control|Surrogate-Control):.*(?:private|no-store|no-cache)/i', $line ) ) { $control = 'no-store'; }
        }
        header( 'Cloudflare-CDN-Cache-Control: ' . $control );
        header( 'X-Robots-Tag: noindex, nofollow' );
        return $served;
    }

    /** Chrome rejects this exact staging Domain. Keep every other cookie exact. */
    public static function without_rejected_meta_cookie( $headers ) {
        return array_values( array_filter( $headers, static function ( $line ) {
            if ( ! str_starts_with( $line, 'Set-Cookie: _fbp=' ) ) { return true; }
            if ( 1 !== preg_match_all( '/;\s*domain\s*=\s*([^;]+)/i', $line, $domains ) ) { return true; }
            return strtolower( trim( $domains[1][0] ) ) !== 'krawlthroughkrakow.com/staging';
        } ) );
    }
}

add_action( 'parse_request', array( 'KTK_Product_API_Cache', 'route_request' ), 9 );
add_filter( 'rest_pre_serve_request', array( 'KTK_Product_API_Cache', 'final_headers' ), PHP_INT_MAX, 4 );
