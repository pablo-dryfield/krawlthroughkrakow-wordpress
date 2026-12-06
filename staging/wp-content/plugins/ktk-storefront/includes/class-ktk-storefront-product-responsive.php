<?php
/** Optional responsive photos. Unknown contexts and changed assets retain original URLs. */
if ( ! defined( 'ABSPATH' ) ) { exit; }
final class KTK_Storefront_Product_Responsive {
    const MANIFEST_SHA256 = 'dafd14529c7795e83ff69cca9097b1a7e9a4fb8e81e01b0f5e191d1ce8f64a22';

    private static function in_scope() {
        return class_exists( 'KTK_Storefront' ) && KTK_Storefront::public_html_enabled()
            && home_url( '/' ) === 'https://krawlthroughkrakow.com/staging/'
            && site_url( '/' ) === 'https://krawlthroughkrakow.com/staging/'
            && defined( 'KTK_STOREFRONT_URL' ) && KTK_STOREFRONT_URL === 'https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/'
            && get_query_var( 'ktk_storefront_path' ) === 'nye-pub-crawl-32'
            && ( $_SERVER['HTTP_HOST'] ?? '' ) === 'krawlthroughkrakow.com'
            && in_array( $_SERVER['REQUEST_METHOD'] ?? '', array( 'GET', 'HEAD' ), true )
            && in_array( parse_url( $_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH ), array( '/staging/store2/nye-pub-crawl-32/', '/staging/store2/nye-pub-crawl-32' ), true )
            && ! ( function_exists( 'is_admin' ) && is_admin() )
            && ! ( function_exists( 'is_user_logged_in' ) && is_user_logged_in() );
    }

    public static function configuration() {
        if ( ! self::in_scope() ) { return null; }
        static $checked = false, $configuration = null;
        if ( $checked ) { return $configuration; }
        $checked = true;
        $file = __DIR__ . '/product-responsive-32.json';
        if ( ! is_file( $file ) || is_link( $file ) || hash_file( 'sha256', $file ) !== self::MANIFEST_SHA256 ) { return null; }
        $manifest = json_decode( file_get_contents( $file ), true );
        if ( ! is_array( $manifest ) || ( $manifest['schemaVersion'] ?? null ) !== 1 || ( $manifest['productId'] ?? null ) !== 32
            || ! is_array( $manifest['images'] ?? null ) || count( $manifest['images'] ) !== 14 || empty( $manifest['files'] ) ) { return null; }
        foreach ( $manifest['files'] as $name => $entry ) {
            if ( ! preg_match( '#^product-images/nye-32-[0-9]{2}-[0-9]+-[a-f0-9]{12}\.(avif|webp|jpg)$#D', $name ) ) { return null; }
            $path = dirname( __DIR__ ) . '/assets/' . $name;
            if ( ! is_file( $path ) || is_link( $path ) || filesize( $path ) !== $entry['bytes'] || hash_file( 'sha256', $path ) !== $entry['sha256'] ) { return null; }
        }
        unset( $manifest['files'] );
        $configuration = $manifest;
        return $configuration;
    }

    public static function attributes( $product_id, $url, $role, $asset_base ) {
        if ( ! in_array( $product_id, array( 32, '32' ), true ) || ! is_string( $url ) || ! in_array( $role, array( 'stage', 'thumbnail' ), true )
            || ! defined( 'KTK_STOREFRONT_URL' ) || $asset_base !== KTK_STOREFRONT_URL . 'assets/' ) { return null; }
        $manifest = self::configuration();
        $image = $manifest['images'][ $url ] ?? null;
        if ( ! is_array( $image ) ) { return null; }
        $candidates = array();
        foreach ( $image['variants'] as $variant ) { $candidates[] = $asset_base . $variant['path'] . ' ' . $variant['width'] . 'w'; }
        $candidates[] = $url . ' ' . $image['width'] . 'w';
        $attributes = array( 'srcSet' => implode( ', ', $candidates ), 'sizes' => $manifest['sizes'][ $role ], 'width' => $image['width'], 'height' => $image['height'] );
        if ( 'thumbnail' === $role || $image['avifStage'] ) {
            $modern = array();
            foreach ( $image['avif'] as $variant ) { $modern[] = $asset_base . $variant['path'] . ' ' . $variant['width'] . 'w'; }
            $attributes['source'] = array( 'type' => 'image/avif', 'srcSet' => implode( ', ', $modern ), 'sizes' => $manifest['sizes'][ $role ] );
        }
        return $attributes;
    }

    public static function image_attributes( $product_id, $url, $role, $asset_base ) {
        $attributes = self::attributes( $product_id, $url, $role, $asset_base );
        if ( null === $attributes ) { return ''; }
        return ' srcset="' . esc_attr( $attributes['srcSet'] ) . '" sizes="' . esc_attr( $attributes['sizes'] ) . '" width="' . $attributes['width'] . '" height="' . $attributes['height'] . '"';
    }

    public static function picture( $html, $product_id, $url, $role, $asset_base ) {
        $attributes = self::attributes( $product_id, $url, $role, $asset_base );
        if ( empty( $attributes['source'] ) || ! is_string( $html ) || ! preg_match( '/^<img\b[^>]*>$/Ds', $html ) || preg_match( '/\sstyle\s*=/i', $html ) ) { return $html; }
        $source = $attributes['source'];
        if ( 'stage' === $role ) { $html = substr( $html, 0, -1 ) . ' style="display:block;width:100%;height:100%;object-fit:cover">'; }
        return '<picture style="display:contents"><source type="image/avif" srcset="' . esc_attr( $source['srcSet'] ) . '" sizes="' . esc_attr( $source['sizes'] ) . '">' . $html . '</picture>';
    }
}
