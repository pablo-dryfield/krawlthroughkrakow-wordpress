<?php
/** Staging public-read alias; the original REST/security pipeline remains in use. */
if ( ! defined( 'ABSPATH' ) ) { exit; }

final class KTK_Product_API_Cache {
    const PATH = '/staging/store2/pub-crawl-28/data.json';
    const ROUTE = '/ktk-storefront/v1/products/pub-crawl-28';

    public static function alias_request() {
        return ( $_SERVER['REQUEST_URI'] ?? '' ) === self::PATH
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
            $wp->query_vars = array( 'rest_route' => self::ROUTE );
        }
    }

    public static function page_read_url( $config ) {
        $path = parse_url( $_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH );
        if ( ! is_array( $config ) || ( $config['path'] ?? '' ) !== 'pub-crawl-28'
            || ! in_array( $path, array( '/staging/store2/pub-crawl-28/', '/staging/store2/pub-crawl-28' ), true )
            || ( $_SERVER['HTTP_HOST'] ?? '' ) !== 'krawlthroughkrakow.com'
            || ! in_array( $_SERVER['REQUEST_METHOD'] ?? '', array( 'GET', 'HEAD' ), true )
            || home_url( '/' ) !== 'https://krawlthroughkrakow.com/staging/'
            || site_url( '/' ) !== 'https://krawlthroughkrakow.com/staging/'
            || ( $config['restUrl'] ?? '' ) !== 'https://krawlthroughkrakow.com/staging/wp-json/ktk-storefront/v1'
            || ( $config['baseUrl'] ?? '' ) !== 'https://krawlthroughkrakow.com/staging/store2'
            || ( $config['siteUrl'] ?? '' ) !== 'https://krawlthroughkrakow.com/staging/'
            || ( function_exists( 'is_admin' ) && is_admin() )
            || ( function_exists( 'is_user_logged_in' ) && is_user_logged_in() ) ) { return ''; }
        return 'https://krawlthroughkrakow.com' . self::PATH;
    }

    public static function response( $response, $server, $request ) {
        if ( ! self::alias_request() || $request->get_route() !== self::ROUTE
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
        $key = 'ktk_sf_' . md5( 'product_pub-crawl-28' );
        $expires = (int) get_option( '_transient_timeout_' . $key, 0 );
        $remaining = $expires - time();
        if ( $remaining < 1 || $remaining > 300 ) { return $response; }
        $cached = get_transient( $key ); $data = $response->get_data();
        if ( ! is_array( $cached ) || ! is_array( $data ) || ( $data['product']['id'] ?? null ) !== 28
            || ( $data['product']['slug'] ?? '' ) !== 'pub-crawl-28'
            || ( $cached['product'] ?? null ) !== $data['product'] ) { return $response; }
        // The CDN never outlives the existing five-minute cache. No stale grace,
        // browser cache lifetime or price/availability freshness is introduced.
        $response->header( 'Cloudflare-CDN-Cache-Control', 'public, max-age=' . $remaining . ', must-revalidate' );
        $response->header( 'X-KTK-Public-Read-Generated', (string) ( $expires - $remaining ) );
        $response->header( 'X-KTK-Public-Read-Expires', (string) $expires );
        return $response;
    }

    /** Public snapshot deadlines only; no browser-cache lifetime is added. */
    public static function snapshot_headers( $control, $headers ) {
        if ( ! is_array( $headers ) || 1 !== preg_match( '/^public, max-age=([0-9]{1,3}), must-revalidate$/D', $control, $match ) ) { return array(); }
        $ttl = (int) $match[1];
        $generated = $headers['X-KTK-Public-Read-Generated'] ?? null;
        $expires = $headers['X-KTK-Public-Read-Expires'] ?? null;
        if ( $ttl < 1 || $ttl > 300 || ! is_string( $generated ) || ! is_string( $expires )
            || 1 !== preg_match( '/^[1-9][0-9]{8,10}$/D', $generated ) || 1 !== preg_match( '/^[1-9][0-9]{8,10}$/D', $expires )
            || (int) $expires - (int) $generated !== $ttl ) { return array(); }
        return array( 'X-KTK-Public-Read-Generated' => $generated, 'X-KTK-Public-Read-Expires' => $expires );
    }

    public static function final_headers( $served, $response, $request, $server ) {
        if ( ! self::alias_request() || $request->get_route() !== self::ROUTE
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
        $snapshots = self::snapshot_headers( $control, $headers );
        foreach ( array( 'X-KTK-Public-Read-Generated', 'X-KTK-Public-Read-Expires' ) as $name ) {
            header_remove( $name );
            if ( isset( $snapshots[$name] ) ) { header( $name . ': ' . $snapshots[$name] ); }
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
