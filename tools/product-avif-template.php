<?php
/** Optional source-bound Pub Crawl pictures; all original images remain fallbacks. */
if ( ! defined( 'ABSPATH' ) ) { exit; }
final class KTK_Storefront_Product_AVIF {
    const MANIFEST_SHA256 = '__MANIFEST_SHA256__';
    private static function in_scope() {
        return class_exists( 'KTK_Storefront' ) && KTK_Storefront::public_html_enabled()
            && get_query_var( 'ktk_storefront_path' ) === 'pub-crawl-28'
            && ( $_SERVER['HTTP_HOST'] ?? '' ) === 'krawlthroughkrakow.com'
            && in_array( $_SERVER['REQUEST_METHOD'] ?? '', array( 'GET', 'HEAD' ), true )
            && in_array( parse_url( $_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH ), array( '/staging/store2/pub-crawl-28/', '/staging/store2/pub-crawl-28' ), true )
            && ( ! function_exists( 'is_admin' ) || ! is_admin() )
            && ( ! function_exists( 'is_user_logged_in' ) || ! is_user_logged_in() );
    }
    public static function ready() {
        if ( ! self::in_scope() ) { return false; }
        static $ready;
        if ( null !== $ready ) { return $ready; }
        $ready = false;
        $file = __DIR__ . '/product-avif-images.json';
        if ( ! is_file( $file ) || is_link( $file ) || hash_file( 'sha256', $file ) !== self::MANIFEST_SHA256 ) { return false; }
        $files = __FILES__;
        foreach ( $files as $name => $hash ) {
            $path = dirname( __DIR__ ) . '/assets/' . $name;
            if ( ! is_file( $path ) || is_link( $path ) || hash_file( 'sha256', $path ) !== $hash ) { return false; }
        }
        $ready = true;
        return true;
    }
    public static function source( $product_id, $url, $role, $asset_base ) {
        if ( ! in_array( $product_id, array( 28, '28' ), true ) || ! is_string( $url )
            || ! in_array( $role, array( 'stage', 'thumbnail' ), true ) || ! self::ready() ) { return ''; }
        if ( ! is_string( $asset_base ) || ! str_ends_with( $asset_base, '/' ) || preg_match( '/[\s,]/', $asset_base )
            || ! filter_var( $asset_base, FILTER_VALIDATE_URL ) ) { return ''; }
        $parts = parse_url( $asset_base );
        if ( ! in_array( $parts['scheme'] ?? '', array( 'http', 'https' ), true ) || isset( $parts['user'] )
            || isset( $parts['pass'] ) || isset( $parts['query'] ) || isset( $parts['fragment'] ) ) { return ''; }
        static $manifest;
        if ( null === $manifest ) { $manifest = json_decode( file_get_contents( __DIR__ . '/product-avif-images.json' ), true ); }
        $image = $manifest['images'][ $url ] ?? null;
        if ( ! is_array( $image ) ) { return ''; }
        $candidates = array();
        foreach ( $image['variants'] as $variant ) { $candidates[] = $asset_base . $variant['path'] . ' ' . $variant['width'] . 'w'; }
        return '<source type="image/avif" srcset="' . esc_attr( implode( ', ', $candidates ) ) . '" sizes="' . esc_attr( $manifest['sizes'][ $role ] ) . '">';
    }
    public static function picture( $image_html, $product_id, $url, $role, $asset_base ) {
        $source = self::source( $product_id, $url, $role, $asset_base );
        if ( '' === $source || ! is_string( $image_html ) || ! preg_match( '/^<img\b[^>]*>$/Ds', $image_html )
            || preg_match( '/\sstyle\s*=/i', $image_html ) ) { return $image_html; }
        // A contents-only wrapper preserves the existing image's layout box.
        // The stage's four original direct-child declarations remain exact.
        if ( 'stage' === $role ) {
            $image_html = substr( $image_html, 0, -1 ) . ' style="display:block;width:100%;height:100%;object-fit:cover">';
        }
        return '<picture style="display:contents">' . $source . $image_html . '</picture>';
    }
}
