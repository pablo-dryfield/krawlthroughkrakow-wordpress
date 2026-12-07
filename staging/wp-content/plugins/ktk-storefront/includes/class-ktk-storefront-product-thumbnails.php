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
            'assets/product-images/pub-crawl-01-thumb-160-69640ab348ed.avif' => '69640ab348eddcdae1359df2e4eb80a9d7cb1ce9f20b5c02ba27e6ac3c8561f5',
            'assets/product-images/pub-crawl-01-thumb-240-eebb53df10c0.avif' => 'eebb53df10c033650b3fef85f9ade9051636615308788af44a5c3495baa6d034',
            'assets/product-images/pub-crawl-01-thumb-480-c3bb87afb2d0.avif' => 'c3bb87afb2d0ac283da3e0e8ee5e4655f05c8ddcfe26ed441873bf57e4d75cd9',
            'assets/product-images/pub-crawl-02-thumb-160-e5c82c5dba5b.avif' => 'e5c82c5dba5bb19d541df3d6a7a3708c20c126bda723712d28a29de54fd8ab54',
            'assets/product-images/pub-crawl-02-thumb-240-ae4111168768.avif' => 'ae4111168768e48ebe85db1b4242b06f0205d14d140d9fa779c8718abf6549ea',
            'assets/product-images/pub-crawl-02-thumb-480-753b684f2bc5.avif' => '753b684f2bc5952f57be48e6c90c9a740905bd3474cbc61882d20705ad5e9884',
            'assets/product-images/pub-crawl-03-thumb-160-597b0bf9f01e.avif' => '597b0bf9f01eabd16b67264048c29440ffd2a6a89715264c560befff91f72f23',
            'assets/product-images/pub-crawl-03-thumb-240-b74957f5562e.avif' => 'b74957f5562e0846b033f2df2ac5f2e3e00c1e0763d2a6285bae68dd5745b5a9',
            'assets/product-images/pub-crawl-03-thumb-480-c2e1a813a8de.avif' => 'c2e1a813a8de48806814497f5a46d8d2235d43c84aa20ca78bfeed0f0e51f52c',
            'assets/product-images/pub-crawl-04-thumb-160-511d19b99190.avif' => '511d19b99190bec14f831017dccaa99751181a83f268e1ff38d76a84d5d3bea9',
            'assets/product-images/pub-crawl-04-thumb-240-2c25516b58f6.avif' => '2c25516b58f6fdf4c419f5b2ca2fcdf29bf03a6af3756012a7f7838993afb6b0',
            'assets/product-images/pub-crawl-04-thumb-480-3e6badc85600.avif' => '3e6badc856009875b9ab29bb3876df67010ba30ffafb650227c044ff717a7d8d',
            'assets/product-images/pub-crawl-05-thumb-160-2613d9dae500.avif' => '2613d9dae500c9004e0c4b0af4173d5f308599a850a16de7d0a83b39c6891e98',
            'assets/product-images/pub-crawl-05-thumb-240-b207cabbf141.avif' => 'b207cabbf14196b0f9e68b56c0d4e96cdb0c6e9c8c8b05715486ab8eb7c0e928',
            'assets/product-images/pub-crawl-05-thumb-480-03e4df1f56f2.avif' => '03e4df1f56f2586d44e5956accac583abe08f7f3ac2ef3bff8f7f40ecf5dc5a4',
            'assets/product-images/pub-crawl-06-thumb-160-e31a0aeed007.avif' => 'e31a0aeed007a7b562c6693af79e1e215f684d2633c31d005f4e9cbbf92ada97',
            'assets/product-images/pub-crawl-06-thumb-240-23a52f9213a7.avif' => '23a52f9213a72c0b8051a15088aa17cc9df5141c2142dc33f262107023ca18fe',
            'assets/product-images/pub-crawl-06-thumb-480-4036eedf33c7.avif' => '4036eedf33c7e4f303552b657a58cc7ab3bc4542495010e6f92014ecbb6beb19',
            'assets/product-images/pub-crawl-07-thumb-160-652bb7599647.avif' => '652bb7599647bdb3ff2a8b1334deb54060cf3653a64a65d3471ac4c01cef68d5',
            'assets/product-images/pub-crawl-07-thumb-160-7e0f46ec4ed6.webp' => '7e0f46ec4ed6df961ee813d3b65f013bec66de14598e6cdb0d5a9f628b2975ef',
            'assets/product-images/pub-crawl-07-thumb-240-4f0aae5781ba.webp' => '4f0aae5781ba029496fbe0c9364640b763e4feb1c603b6e19b82298da9acd25d',
            'assets/product-images/pub-crawl-07-thumb-240-ad8630b12f0d.avif' => 'ad8630b12f0ddba4c00e7e64b7dfcdfc5f91c12ac764e44dc8c0334a6bbd9011',
            'assets/product-images/pub-crawl-07-thumb-360-904b44ac9fca.avif' => '904b44ac9fca0d458c9bde8932c76e6b9c0f3bbc1619b7559efcb131696d29fd',
            'assets/product-images/pub-crawl-07-thumb-480-8db5a5456622.avif' => '8db5a5456622afa7a60fed7786d403e780e246dff4bb66ca28d7c3019eee8794',
            'assets/product-images/pub-crawl-07-thumb-480-a978d94d79a3.webp' => 'a978d94d79a3cb783d3a943c296fd792ba143e0b1798b4bc06a4ddfc07616012',
            'assets/product-images/pub-crawl-08-thumb-160-3b5bedde1a8c.avif' => '3b5bedde1a8c0e5013e5efa152b9b5ee9276113ac2455db8145dfec8698b35ff',
            'assets/product-images/pub-crawl-08-thumb-160-a73d31b97556.webp' => 'a73d31b975566b8ddc8f48e42b083e7cd34c301c4eb056f98e315a78bf5c991c',
            'assets/product-images/pub-crawl-08-thumb-240-0b2742edda91.webp' => '0b2742edda913d991a5c191829a05d6fac002e944febd80d2849b192a657aee7',
            'assets/product-images/pub-crawl-08-thumb-240-93e77b35ba87.avif' => '93e77b35ba87f8abc978ba9cf2dbd2b79ee653328a38a1b2383cdbe4f5c89dea',
            'assets/product-images/pub-crawl-08-thumb-360-22f83ba7e9cc.avif' => '22f83ba7e9cc8f8296bf175ca48d737747dd94fe041de56989cb77eeebfd9d2e',
            'assets/product-images/pub-crawl-08-thumb-480-2b4431c9643d.avif' => '2b4431c9643d0304f7db05c4248624cc39159cb5d29dc5ebf7600d2d087d26a5',
            'assets/product-images/pub-crawl-08-thumb-480-551b44973f12.webp' => '551b44973f1268e43d09815b4c51c725348cfb57fcc5f466d5931eea39901bff',
            'includes/product-image-sizes.json' => 'add10f7b74531fa2e253cac04cae647ef0e51bb0aefb9a25d70182c5d0e21bf0',
            'includes/product-thumbnail-images.json' => '2d1f57feb816c2f6cada9d357444e4eff99dfd71cbd3cf903d259c0d0a482dca',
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
