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
        $files = array(
            'assets/product-images/pub-crawl-01-thumb-160-5a46436dd38e.avif' => '5a46436dd38e2e06198e1f36d2a28a6e430cdbc609cb0a1ba24e9e5099c102f8',
            'assets/product-images/pub-crawl-01-thumb-240-eebbe635ea00.avif' => 'eebbe635ea009d2aa04d2bebd079a756a79d5058acbea0e0b9656995f844d244',
            'assets/product-images/pub-crawl-01-thumb-480-8f6cac87830c.avif' => '8f6cac87830c7f36897a691e73d0c115604f0ee9a8a42e59c952f1936dd695d2',
            'assets/product-images/pub-crawl-02-thumb-160-77014712980c.avif' => '77014712980ce17ed72fc5dd56096d34c9b472ba168da5309bd7a8c44dc950cd',
            'assets/product-images/pub-crawl-02-thumb-240-31733ebb7908.avif' => '31733ebb79089b61ab0b73a5778648fa183ee4841b0b9f8cf47e2f7fa9569d97',
            'assets/product-images/pub-crawl-02-thumb-480-fc0283d336af.avif' => 'fc0283d336af833802b83ccf0538d791479d7d911476ae2bf96ca206581e5bd1',
            'assets/product-images/pub-crawl-03-thumb-160-2b3a42edbaac.avif' => '2b3a42edbaac28e40dedfee3f6713938577f559bf6f9146726c178e1b81cef20',
            'assets/product-images/pub-crawl-03-thumb-240-4378b80d4679.avif' => '4378b80d4679681ff6118822665181db9c5669c09651ded36b0d26b4494d54c0',
            'assets/product-images/pub-crawl-03-thumb-480-c4ef9380c255.avif' => 'c4ef9380c2551120f71e5cf82685c1f26876d3a4c8a030b2db4160b0d01673de',
            'assets/product-images/pub-crawl-04-thumb-160-8d2b887b2b54.avif' => '8d2b887b2b5466d50a71046f264391134354b3c505a79da2e5915b7eb48349a3',
            'assets/product-images/pub-crawl-04-thumb-240-e734a5fa3526.avif' => 'e734a5fa3526c940ff0caff785ec13057e8987fd6eddbea4d199e9f8ea28873d',
            'assets/product-images/pub-crawl-04-thumb-480-87bae4656fcd.avif' => '87bae4656fcd801c6ba065927062820e3e6f91217a91375fce02f063c8225d98',
            'assets/product-images/pub-crawl-05-thumb-160-9db874b21f7e.avif' => '9db874b21f7e58733d96065390a91191ab08c507d1484fcc8e5789e7c068d98e',
            'assets/product-images/pub-crawl-05-thumb-240-19fafa7abaf0.avif' => '19fafa7abaf02664abe76a71dbfe470e17dcf7967e6697a08ea192d8eb0cd5d4',
            'assets/product-images/pub-crawl-05-thumb-480-7c687d36650f.avif' => '7c687d36650f23f4b258f178ea65463bb579cd740275253d691e9627fb43b3d5',
            'assets/product-images/pub-crawl-06-thumb-160-cdf55c2ea84d.avif' => 'cdf55c2ea84d4c9429a749616a34c2a6c9f65519435bff7b13bce39f135939b8',
            'assets/product-images/pub-crawl-06-thumb-240-fa88d685437c.avif' => 'fa88d685437c5c6f145cf1972f33d73e86cea265d9cbb67dca59438e18d0522f',
            'assets/product-images/pub-crawl-06-thumb-480-2f9bb13afbb2.avif' => '2f9bb13afbb203210a504086de773a615756cb8bdf997b9154f8f936df11c7c1',
            'assets/product-images/pub-crawl-07-thumb-160-7e0f46ec4ed6.webp' => '7e0f46ec4ed6df961ee813d3b65f013bec66de14598e6cdb0d5a9f628b2975ef',
            'assets/product-images/pub-crawl-07-thumb-240-4f0aae5781ba.webp' => '4f0aae5781ba029496fbe0c9364640b763e4feb1c603b6e19b82298da9acd25d',
            'assets/product-images/pub-crawl-07-thumb-480-a978d94d79a3.webp' => 'a978d94d79a3cb783d3a943c296fd792ba143e0b1798b4bc06a4ddfc07616012',
            'assets/product-images/pub-crawl-08-thumb-160-a73d31b97556.webp' => 'a73d31b975566b8ddc8f48e42b083e7cd34c301c4eb056f98e315a78bf5c991c',
            'assets/product-images/pub-crawl-08-thumb-240-0b2742edda91.webp' => '0b2742edda913d991a5c191829a05d6fac002e944febd80d2849b192a657aee7',
            'assets/product-images/pub-crawl-08-thumb-480-551b44973f12.webp' => '551b44973f1268e43d09815b4c51c725348cfb57fcc5f466d5931eea39901bff',
            'includes/product-image-sizes.json' => 'add10f7b74531fa2e253cac04cae647ef0e51bb0aefb9a25d70182c5d0e21bf0',
            'includes/product-thumbnail-images.json' => '268710531587d796eec7c756957180324649bc5cff54e52db289bee97a4af706',
        );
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
