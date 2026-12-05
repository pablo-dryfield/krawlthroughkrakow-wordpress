<?php
/** Optional small thumbnails; every original image and large candidate remains. */
if ( ! defined( 'ABSPATH' ) ) { exit; }
final class KTK_Storefront_Product_Thumbnails {
    public static function data() {
        if ( ! is_callable( array( 'KTK_Storefront_Public_Content', 'avif_gallery_ready' ) )
            || ! KTK_Storefront_Public_Content::avif_gallery_ready() ) { return null; }
        static $data;
        static $checked = false;
        if ( $checked ) { return $data; }
        $checked = true;
        $files = __FILES__;
        foreach ( $files as $name => $hash ) {
            $path = dirname( __DIR__ ) . '/' . $name;
            if ( ! is_file( $path ) || is_link( $path ) || filesize( $path ) > 131072
                || hash_file( 'sha256', $path ) !== $hash ) { return null; }
        }
        $value = json_decode( file_get_contents( __DIR__ . '/product-thumbnail-images.json' ), true );
        if ( ! is_array( $value ) || ( $value['schemaVersion'] ?? null ) !== 1 || ( $value['productId'] ?? null ) !== 28 ) { return null; }
        $data = $value;
        return $data;
    }
}
