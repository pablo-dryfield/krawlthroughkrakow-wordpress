<?php
/** Staging public-read alias; the original REST/security pipeline remains in use. */
if ( ! defined( 'ABSPATH' ) ) { exit; }

final class KTK_Product_API_Cache {
    const PATH = '/staging/store2/pub-crawl-28/data.json';
    const ROUTE = '/ktk-storefront/v1/products/pub-crawl-28';
    const PRODUCTS = array( 'airport-transfer-42' => 42, 'beauty-the-beast-stag-45' => 45, 'boat-party-41' => 41, 'bottomless-brunch-29' => 29, 'brewery-tour-40' => 40, 'bubble-football-43' => 43, 'cycle-tour-50' => 50, 'dwarf-arrest-38' => 38, 'food-tour-krakow-48' => 48, 'go-karting-30' => 30, 'halloween-pub-crawl-51' => 51, 'kazimierz-pub-crawl-33' => 33, 'kidnapping-stag-prank-39' => 39, 'krakow-late-night-bites-polish-street-food-and-drinks-tour-49' => 49, 'life-drawing-session-37' => 37, 'morning-wake-up-47' => 47, 'nye-pub-crawl-32' => 32, 'paintball-35' => 35, 'party-bus-46' => 46, 'polish-vodka-tasting-44' => 44, 'private-pub-crawl-31' => 31, 'pub-crawl-28' => 28, 'shooting-range-34' => 34, 'strip-club-36' => 36 );
    // Store JSON must stay uncached until its automatic invalidation is verified.
    const CATALOG_EDGE_CACHE_READY = false;

    private static function alias_slug() {
        if ( ( $_SERVER['REQUEST_URI'] ?? '' ) === '/staging/store2/data.json' ) { return '__catalog'; }
        foreach ( self::PRODUCTS as $slug => $id ) {
            if ( ( $_SERVER['REQUEST_URI'] ?? '' ) === '/staging/store2/' . $slug . '/data.json' ) { return $slug; }
        }
        return '';
    }

    private static function alias_route() {
        return self::alias_slug() === '__catalog' ? '/ktk-storefront/v1/products' : '/ktk-storefront/v1/products/' . self::alias_slug();
    }

    public static function alias_request() {
        return self::alias_slug() !== ''
            && ( $_SERVER['HTTP_HOST'] ?? '' ) === 'krawlthroughkrakow.com'
            && ( $_SERVER['QUERY_STRING'] ?? '' ) === ''
            && in_array( $_SERVER['REQUEST_METHOD'] ?? '', array( 'GET', 'HEAD' ), true )
            && home_url( '/' ) === 'https://krawlthroughkrakow.com/staging/'
            && site_url( '/' ) === 'https://krawlthroughkrakow.com/staging/';
    }

    public static function route_request( $wp ) {
        if ( self::alias_request() && is_object( $wp ) ) {
            // Core rest_api_loaded runs next: normal authentication, permissions,
            // Wordfence, controller, response filters, CORS and JSON serialization.
            $wp->query_vars = array( 'rest_route' => self::alias_route() );
        }
    }

    public static function page_read_url( $config ) {
        $uri = $_SERVER['REQUEST_URI'] ?? '';
        $path = is_string( $uri ) ? parse_url( $uri, PHP_URL_PATH ) : null;
        $slug = is_array( $config ) ? ( $config['path'] ?? '' ) : '';
        $catalog = $slug === '';
        $public_path = '/staging/store2' . ( $catalog ? '' : '/' . ( is_string( $slug ) ? $slug : '' ) );
        if ( ! is_array( $config ) || ! array_key_exists( 'path', $config ) || ! is_string( $slug ) || ( ! $catalog && ! isset( self::PRODUCTS[$slug] ) )
            || ! in_array( $path, array( $public_path . '/', $public_path ), true )
            || ( $_SERVER['HTTP_HOST'] ?? '' ) !== 'krawlthroughkrakow.com'
            || ! in_array( $_SERVER['REQUEST_METHOD'] ?? '', array( 'GET', 'HEAD' ), true )
            || home_url( '/' ) !== 'https://krawlthroughkrakow.com/staging/'
            || site_url( '/' ) !== 'https://krawlthroughkrakow.com/staging/'
            || ( $config['restUrl'] ?? '' ) !== 'https://krawlthroughkrakow.com/staging/wp-json/ktk-storefront/v1'
            || ( $config['baseUrl'] ?? '' ) !== 'https://krawlthroughkrakow.com/staging/store2'
            || ( $config['siteUrl'] ?? '' ) !== 'https://krawlthroughkrakow.com/staging/'
            || ( function_exists( 'is_admin' ) && is_admin() )
            || ( function_exists( 'is_user_logged_in' ) && is_user_logged_in() ) ) { return ''; }
        return 'https://krawlthroughkrakow.com' . $public_path . '/data.json';
    }

    public static function response( $response, $server, $request ) {
        $slug = self::alias_slug();
        if ( ! self::alias_request() || $request->get_route() !== self::alias_route()
            || ! ( $response instanceof WP_REST_Response ) ) { return $response; }
        $original_headers = $response->get_headers();
        $response->header( 'X-Robots-Tag', 'noindex, nofollow' );
        $response->header( 'Cloudflare-CDN-Cache-Control', 'no-store' );
        if ( 200 !== $response->get_status() || ( $_SERVER['HTTP_COOKIE'] ?? '' ) !== ''
            || ( $_SERVER['HTTP_AUTHORIZATION'] ?? '' ) !== '' || ( $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '' ) !== ''
            || ( $_SERVER['HTTP_X_WP_NONCE'] ?? '' ) !== '' || ( $_SERVER['HTTP_ORIGIN'] ?? '' ) !== ''
            || ( function_exists( 'is_user_logged_in' ) && is_user_logged_in() ) ) { return $response; }
        foreach ( $original_headers as $name => $value ) {
            if ( strtolower( $name ) === 'set-cookie'
                || ( in_array( strtolower( $name ), array( 'cache-control', 'cdn-cache-control', 'cloudflare-cdn-cache-control', 'surrogate-control' ), true )
                    && preg_match( '/(?:private|no-store|no-cache)/i', (string) $value ) ) ) { return $response; }
        }
        if ( $slug === '__catalog' && ! self::CATALOG_EDGE_CACHE_READY ) { return $response; }
        $key = 'ktk_sf_' . md5( $slug === '__catalog' ? 'catalog' : 'product_' . $slug );
        $expires = (int) get_option( '_transient_timeout_' . $key, 0 );
        $remaining = $expires - time();
        if ( $remaining < 1 || $remaining > 300 ) { return $response; }
        $cached = get_transient( $key ); $data = $response->get_data();
        if ( ! is_array( $cached ) || ! is_array( $data ) ) { return $response; }
        if ( $slug === '__catalog' ) {
            $products = $data['products'] ?? null;
            if ( ! is_array( $products ) || ! $products || count( $products ) > count( self::PRODUCTS ) || $cached !== $data ) { return $response; }
            $ids = array();
            foreach ( $products as $product ) {
                $name = is_array( $product ) ? ( $product['slug'] ?? null ) : null;
                $id = is_array( $product ) ? ( $product['id'] ?? null ) : null;
                if ( ! is_string( $name ) || ! isset( self::PRODUCTS[$name] ) || self::PRODUCTS[$name] !== $id || isset( $ids[$id] ) ) { return $response; }
                $ids[$id] = true;
            }
        } elseif ( ( $data['product']['id'] ?? null ) !== self::PRODUCTS[$slug]
            || ( $data['product']['slug'] ?? '' ) !== $slug
            || ( $cached['product'] ?? null ) !== $data['product'] ) { return $response; }
        // The CDN never outlives the existing five-minute cache. No stale grace,
        // browser cache lifetime or price/availability freshness is introduced.
        $response->header( 'Cloudflare-CDN-Cache-Control', 'public, max-age=' . $remaining . ', must-revalidate' );
        return $response;
    }

    public static function final_headers( $served, $response, $request, $server ) {
        if ( ! self::alias_request() || $request->get_route() !== self::alias_route()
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
