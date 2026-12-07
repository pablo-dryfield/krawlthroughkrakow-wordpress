<?php
/** Optional staging catalogue pictures. Every original IMG stays the fallback. */
if ( ! defined( 'ABSPATH' ) ) { exit; }
final class KTK_Storefront_Catalog_AVIF {
    const MANIFEST_SHA256 = 'db5a0b06b3f33c488e92a1d65947909016a2e8857bdc24baa9044535caf772dc';
    const ORIGINAL_MANIFEST_SHA256 = '275836a50f2423a40f4cb1952a77427ad8058cad0cc17776e342d6a551740b9f';
    private static function in_scope() {
        if ( ! class_exists( 'KTK_Storefront' ) || ! KTK_Storefront::public_html_enabled()
            || home_url( '/' ) !== 'https://krawlthroughkrakow.com/staging/' || site_url( '/' ) !== 'https://krawlthroughkrakow.com/staging/'
            || ! defined( 'KTK_STOREFRONT_URL' ) || KTK_STOREFRONT_URL !== 'https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/'
            || '1' !== (string) get_query_var( 'ktk_storefront' ) || '' !== trim( (string) get_query_var( 'ktk_storefront_path' ), '/' )
            || ( $_SERVER['HTTP_HOST'] ?? '' ) !== 'krawlthroughkrakow.com'
            || ! in_array( $_SERVER['REQUEST_METHOD'] ?? '', array( 'GET', 'HEAD' ), true )
            || ! in_array( $_SERVER['REQUEST_URI'] ?? '', array( '/staging/store2', '/staging/store2/' ), true )
            || ! empty( $_GET ) || ! empty( $_COOKIE )
            || ( function_exists( 'is_admin' ) && is_admin() ) || ( function_exists( 'is_user_logged_in' ) && is_user_logged_in() ) ) { return false; }
        foreach ( array( 'QUERY_STRING', 'HTTP_COOKIE', 'HTTP_AUTHORIZATION', 'REDIRECT_HTTP_AUTHORIZATION', 'HTTP_X_WP_NONCE', 'HTTP_ORIGIN' ) as $key ) {
            if ( ( $_SERVER[$key] ?? '' ) !== '' ) { return false; }
        }
        return true;
    }
    public static function configuration() {
        if ( ! self::in_scope() ) { return null; }
        static $cache = false;
        if ( false !== $cache ) { return $cache; }
        $cache = null;
        $root = dirname( __DIR__ );
        if ( is_link( __DIR__ ) || is_link( $root . '/assets' ) || is_link( $root . '/assets/catalog-images' ) ) { return null; }
        $path = __DIR__ . '/catalog-avif-images.json';
        if ( ! is_file( $path ) || is_link( $path ) || filesize( $path ) > 16384 ) { return null; }
        $raw = file_get_contents( $path );
        if ( false === $raw || hash( 'sha256', $raw ) !== self::MANIFEST_SHA256 ) { return null; }
        $original = __DIR__ . '/catalog-image-sizes.json';
        if ( ! is_file( $original ) || is_link( $original ) || hash_file( 'sha256', $original ) !== self::ORIGINAL_MANIFEST_SHA256 ) { return null; }
        $manifest = json_decode( $raw, true );
        if ( ! is_array( $manifest ) || ( $manifest['version'] ?? null ) !== 1 || ( $manifest['originalManifestSHA256'] ?? '' ) !== self::ORIGINAL_MANIFEST_SHA256 ) { return null; }
        $images = array();
        foreach ( $manifest['images'] as $url => $image ) {
            $variants = array();
            foreach ( $image['variants'] as $variant ) {
                $file = $root . '/assets/' . $variant['path'];
                if ( ! is_file( $file ) || is_link( $file ) || filesize( $file ) !== $variant['bytes'] || hash_file( 'sha256', $file ) !== $variant['sha256'] ) { return null; }
                $variants[] = array( 'path' => $variant['path'], 'width' => $variant['width'] );
            }
            $images[$url] = array( 'productId' => $image['productId'], 'width' => $image['width'], 'height' => $image['height'], 'variants' => $variants );
        }
        $cache = array( 'version' => 1, 'images' => $images );
        return $cache;
    }
    public static function picture( $image_html, $product_id, $url, $asset_base ) {
        $config = self::configuration();
        if ( null === $config || ! is_string( $image_html ) || ! is_string( $url ) || ! isset( $config['images'][$url] )
            || $asset_base !== KTK_STOREFRONT_URL . 'assets/' || ! preg_match( '/^<img\b[^>]*>$/Ds', $image_html )
            || preg_match( '/\s(?:style|on[a-z]+)\s*=/i', $image_html ) ) { return $image_html; }
        $image = $config['images'][$url];
        if ( ! in_array( $product_id, array( $image['productId'], (string) $image['productId'] ), true )
            || ! str_contains( $image_html, ' src="' . esc_url( $url ) . '"' )
            || 1 !== preg_match_all( '/\ssizes="([^"]+)"/', $image_html, $matches ) ) { return $image_html; }
        $candidates = array();
        foreach ( $image['variants'] as $variant ) { $candidates[] = $asset_base . $variant['path'] . ' ' . $variant['width'] . 'w'; }
        return '<picture style="display:contents"><source type="image/avif" srcset="' . esc_attr( implode( ', ', $candidates ) ) . '" sizes="' . esc_attr( $matches[1][0] ) . '">' . $image_html . '</picture>';
    }
}
