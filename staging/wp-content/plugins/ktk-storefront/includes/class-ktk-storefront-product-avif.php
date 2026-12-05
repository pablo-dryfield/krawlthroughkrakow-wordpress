<?php
/** Optional source-bound Pub Crawl pictures; all original images remain fallbacks. */
if ( ! defined( 'ABSPATH' ) ) { exit; }
final class KTK_Storefront_Product_AVIF {
    const MANIFEST_SHA256 = '86df6415df757234921e93c8015592665b8138254ae2aaa317ee77c7fe28670d';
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
        $files = array(
            'product-images/pub-crawl-01-1080-99b420e4fffa.avif' => '99b420e4fffa0cc4797d2c81665ed7c239d703d993ab0918dbba34a5c23fa9a2',
            'product-images/pub-crawl-01-1440-bfedec97859e.avif' => 'bfedec97859ede3a76251ef47af390845dac39cb9befd95d29fefe864788efe6',
            'product-images/pub-crawl-01-360-323c9da70fb0.avif' => '323c9da70fb0835be2fa33282da8dfe36f986df2009e4d86b8e68ad2f4817497',
            'product-images/pub-crawl-01-720-bac596a38487.avif' => 'bac596a38487dab93f7c900fb76ab3a6a468ccdf45bb156f2ed5987273776c1c',
            'product-images/pub-crawl-02-1080-46eff53957d8.avif' => '46eff53957d8b418beb6b3e0fbd54b2351e08baf76e23a745d9d9043e9d1f4c8',
            'product-images/pub-crawl-02-1500-1ff47c47244d.avif' => '1ff47c47244d05b34f9e64691822c04013c6bf118adb24868f51b49cb01596f4',
            'product-images/pub-crawl-02-360-7225c434b62a.avif' => '7225c434b62afdaab27725f35a2f2fd926c15bea39fd2b8b2bfe281d9166e908',
            'product-images/pub-crawl-02-720-18c082390d48.avif' => '18c082390d48220d1f29377942c139cc1ce6226901a78c048f2deff4853f9c0a',
            'product-images/pub-crawl-03-1080-f64bd875640e.avif' => 'f64bd875640e407a0ac78bf54e7fac6d122ae07a8746984d3953e2236b4d7d98',
            'product-images/pub-crawl-03-1500-12e49d346bdb.avif' => '12e49d346bdb2e18d38fb987944cd0f6dcabe04e14642686be5280fbdae47328',
            'product-images/pub-crawl-03-360-ae9841839f39.avif' => 'ae9841839f39a87d6264ec2a7f231821cc9d12b97d6db1d312f8559782d7170f',
            'product-images/pub-crawl-03-720-405f2e763b24.avif' => '405f2e763b2455bf83c35ae9eb3a3b976b5de6f99f2e4e73d98afb6f50d4b374',
            'product-images/pub-crawl-04-1080-d14bbf951366.avif' => 'd14bbf951366a08a8362f737e4c34c955b5bf99720102158962b02cf2089bb35',
            'product-images/pub-crawl-04-1500-659a0d4d0188.avif' => '659a0d4d0188b00255b4d10450cc50a4212bbc637c001d369515cf843017a364',
            'product-images/pub-crawl-04-360-16ff0effb65e.avif' => '16ff0effb65effaba09f6c8f82bec2db9b1dfb4c348ce00a4bb02cb6d9a6596c',
            'product-images/pub-crawl-04-720-b665c404ff5d.avif' => 'b665c404ff5d97b4d3f96744e4ac34077c2c4abd9e4633b9dfdc0085255854e4',
            'product-images/pub-crawl-05-1080-16d4a604472e.avif' => '16d4a604472e61bd1ac3f0459e345c658ee83b0de040d76f025cbca0ac844a35',
            'product-images/pub-crawl-05-1500-f2822dfa2ad1.avif' => 'f2822dfa2ad15c622b05e4c549a62ca395c8463b68b925bd4aec5b87d03ac07e',
            'product-images/pub-crawl-05-360-8ce6dcbfebc7.avif' => '8ce6dcbfebc7e545aaba7ebe13f15d4f34cbc4aeba1e773b4867d1022a1cea01',
            'product-images/pub-crawl-05-720-a9e99d586505.avif' => 'a9e99d586505611bfe1657abd2de87643293033a38b0e666b1edcd109c8278b7',
            'product-images/pub-crawl-06-1080-c8de925e213e.avif' => 'c8de925e213e549bb4091879646b3516f9b24593b31862d97bac93792ce643ca',
            'product-images/pub-crawl-06-1500-f2014bc52cf8.avif' => 'f2014bc52cf85fe6eed70ed2b39aa538ba0f453e79b3ba009ea588f4b8c1df35',
            'product-images/pub-crawl-06-360-4217d00d1bcb.avif' => '4217d00d1bcb6766441b1ffe22d99412e29f1632fc724b630a6537260287cba3',
            'product-images/pub-crawl-06-720-2e15cab2081d.avif' => '2e15cab2081d650a38a613b1c4c63f4b65aa167b84b78ebabd6765b8f29ece78',
        );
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
