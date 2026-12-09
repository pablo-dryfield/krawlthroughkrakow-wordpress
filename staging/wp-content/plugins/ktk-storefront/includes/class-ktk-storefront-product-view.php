<?php
if ( ! defined( 'ABSPATH' ) ) { exit; }

/** Source-bound initial public presentation. Fresh API data still authorises booking. */
final class KTK_Storefront_Product_View {
    const MANIFEST_SHA256 = '518fc1db17dbbf81b020e60a83191e4ab5c24cd53bd80a9423e367aaae7df591';
    const NYE_MANIFEST_SHA256 = 'a7b985a03ff2de3070a90beb0d2f471084b43bd1e0a7baf999767e9c9c9b28e9';

    private static function eligible() {
        if (class_exists('KTK_Storefront_Catalog_View') && is_callable(array('KTK_Storefront_Catalog_View','product_saved_browser_request_eligible'))
            && KTK_Storefront_Catalog_View::product_saved_browser_request_eligible()) { return true; }
        if (class_exists('KTK_Storefront_Catalog_View') && is_callable(array('KTK_Storefront_Catalog_View','product_attribution_request_eligible'))
            && KTK_Storefront_Catalog_View::product_attribution_request_eligible()) { return true; }
        return home_url( '/' ) === 'https://krawlthroughkrakow.com/staging/'
            && site_url( '/' ) === 'https://krawlthroughkrakow.com/staging/'
            && defined( 'KTK_STOREFRONT_URL' )
            && KTK_STOREFRONT_URL === 'https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/'
            && ( $_SERVER['HTTP_HOST'] ?? '' ) === 'krawlthroughkrakow.com'
            && '1' === (string) get_query_var( 'ktk_storefront' )
            && in_array( (string) get_query_var( 'ktk_storefront_path' ), array( 'pub-crawl-28', 'nye-pub-crawl-32' ), true )
            && in_array( $_SERVER['REQUEST_METHOD'] ?? '', array( 'GET', 'HEAD' ), true )
            && in_array( $_SERVER['REQUEST_URI'] ?? '', array( '/staging/store2/' . get_query_var( 'ktk_storefront_path' ), '/staging/store2/' . get_query_var( 'ktk_storefront_path' ) . '/' ), true )
            && '' === ( $_SERVER['QUERY_STRING'] ?? '' )
            && empty( $_GET ) && empty( $_POST ) && empty( $_COOKIE )
            && '' === ( $_SERVER['HTTP_COOKIE'] ?? '' ) && '' === ( $_SERVER['HTTP_AUTHORIZATION'] ?? '' )
            && '' === ( $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '' ) && '' === ( $_SERVER['HTTP_X_WP_NONCE'] ?? '' )
            && '' === ( $_SERVER['PHP_AUTH_USER'] ?? '' ) && '' === ( $_SERVER['PHP_AUTH_PW'] ?? '' )
            && '' === ( $_SERVER['REMOTE_USER'] ?? '' ) && '' === ( $_SERVER['HTTP_ORIGIN'] ?? '' )
            && ( ! function_exists( 'is_admin' ) || ! is_admin() )
            && ( ! function_exists( 'is_user_logged_in' ) || ! is_user_logged_in() );
    }

    private static function file_matches( $path, $hash, $bytes = null, $limit = 1048576 ) {
        return is_string( $hash ) && preg_match( '/^[a-f0-9]{64}$/D', $hash )
            && is_file( $path ) && ! is_link( $path )
            && filesize( $path ) <= $limit && ( null === $bytes || filesize( $path ) === $bytes )
            && hash_equals( $hash, hash_file( 'sha256', $path ) );
    }

    private static function bundle() {
        static $checked = false, $cached = null;
        if ( $checked ) { return $cached; }
        $checked = true;
        $nye = (string) get_query_var( 'ktk_storefront_path' ) === 'nye-pub-crawl-32';
        $prefix = $nye ? 'nye-' : '';
        $product_id = $nye ? 32 : 28;
        $root = dirname( __DIR__ ); $file = __DIR__ . '/' . $prefix . 'product-view-manifest.php';
        if ( ! self::file_matches( $file, $nye ? self::NYE_MANIFEST_SHA256 : self::MANIFEST_SHA256, null, 65536 ) ) { return null; }
        $manifest = require $file;
        $client = $manifest['client'] ?? null;
        if ( ! is_array( $manifest ) || ( $manifest['version'] ?? null ) !== 2
            || ! is_array( $client ) || ( $client['version'] ?? null ) !== 1
            || ! is_string( $client['entry'] ?? null ) || ! preg_match( '/^storefront-product-[a-f0-9]{16}\.js$/D', $client['entry'] )
            || ! is_array( $client['files'] ?? null ) || count( $client['files'] ) !== 2
            || ! isset( $client['files'][$client['entry']] ) || ( $client['initialPhoneOrConfiguratorModules'] ?? null ) !== false
            || array_keys( $manifest['assets'] ?? array() ) !== array_merge( array( 'assets/storefront.js', 'assets/storefront.css', 'assets/' . $prefix . 'product-client.json' ), array_map( static function ( $name ) { return 'assets/' . $name; }, array_keys( $client['files'] ) ) )
            || ( $client['classicSHA256'] ?? '' ) !== ( $manifest['assets']['assets/storefront.js'] ?? null )
            || ( $client['cssSHA256'] ?? '' ) !== ( $manifest['assets']['assets/storefront.css'] ?? null )
            || ( $manifest['data']['file'] ?? '' ) !== $prefix . 'product-view-template.php'
            || ! is_array( $manifest['inputs'] ?? null ) ) { return null; }
        foreach ( array_merge( $manifest['assets'], $manifest['inputs'] ) as $name => $hash ) {
            if ( ! is_string( $name ) || ! preg_match( '~^(?:assets/[a-z0-9.-]+|includes/[a-z0-9.-]+)$~D', $name )
                || ! self::file_matches( $root . '/' . $name, $hash ) ) { return null; }
        }
        foreach ( $client['files'] as $name => $entry ) {
            if ( ! is_string( $name ) || ! preg_match( '/^storefront-(?:product|booking)-[a-f0-9]{16}\.js$/D', $name )
                || ! is_array( $entry ) || ! is_int( $entry['bytes'] ?? null ) || $entry['bytes'] <= 0
                || ! self::file_matches( $root . '/assets/' . $name, $entry['sha256'] ?? null, $entry['bytes'] ) ) { return null; }
        }
        $client_path = $root . '/assets/' . $prefix . 'product-client.json';
        if ( $client !== json_decode( file_get_contents( $client_path ), true )
            || ! self::file_matches( $client_path, $manifest['assets']['assets/' . $prefix . 'product-client.json'] ) ) { return null; }
        $entry = $manifest['data']; $path = __DIR__ . '/' . $prefix . 'product-view-template.php';
        if ( ! self::file_matches( $path, $entry['sha256'] ?? null, $entry['bytes'] ?? null, 524288 ) ) { return null; }
        $data = require $path;
        $json = json_encode( $data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE );
        if ( ! is_string( $json ) || ! self::file_matches( $path, $entry['sha256'], $entry['bytes'], 524288 )
            || ! is_string( $entry['dataSHA256'] ?? null ) || ! hash_equals( $entry['dataSHA256'], hash( 'sha256', $json ) )
            || ! is_array( $data ) || ( $data['version'] ?? null ) !== 1 || ( $data['productId'] ?? null ) !== $product_id
            || ( $data['assetBaseUrl'] ?? '' ) !== KTK_STOREFRONT_URL . 'assets/'
            || array_keys( $data['templates'] ?? array() ) !== array( 'description', 'highlight', 'inclusions', 'meetingHeading', 'meetingAddress', 'meetingInstructions', 'meetingMap', 'meeting', 'importantItem', 'important', 'practical', 'policyItem', 'policyItems', 'policySummary', 'policy', 'gallery', 'thumbnailButton', 'thumbnails', 'view' )
            || ! is_array( $data['media'] ?? null ) || count( $data['media'] ) !== ( $nye ? 14 : 8 )
            || array_keys( $data['fallback'] ?? array() ) !== array( 'stage', 'thumbnail' ) ) { return null; }
        $fragments = array_values( $data['templates'] );
        foreach ( $data['media'] as $url => $images ) {
            if ( ! self::safe_url( $url ) || ! is_array( $images ) || array_keys( $images ) !== array( 'stage', 'thumbnail' ) ) { return null; }
            $fragments = array_merge( $fragments, array_values( $images ) );
        }
        foreach ( array_merge( $fragments, array_values( $data['fallback'] ) ) as $html ) {
            if ( ! is_string( $html ) || strlen( $html ) > 131072 || preg_match( '/<script\b|\bon[a-z]+\s*=/i', $html ) ) { return null; }
        }
        if ( $nye ) {
            if ( ! is_callable( array( 'KTK_Storefront_Public_Content', 'responsive_gallery_configuration' ) )
                || null === KTK_Storefront_Public_Content::responsive_gallery_configuration() ) { return null; }
        } elseif ( ! is_callable( array( 'KTK_Storefront_Public_Content', 'avif_gallery_ready' ) )
            || ! KTK_Storefront_Public_Content::avif_gallery_ready()
            || ! is_callable( array( 'KTK_Storefront', 'product_thumbnail_images' ) )
            || null === KTK_Storefront::product_thumbnail_images() ) { return null; }
        $data['moduleClient'] = $client;
        $cached = $data;
        return $cached;
    }

    public static function client_asset() {
        if ( ! self::eligible() ) { return null; }
        $bundle = self::bundle();
        return null === $bundle ? null : $bundle['moduleClient']['entry'];
    }

    private static function text( $value, $limit = 20000 ) {
        return is_string( $value ) && strlen( $value ) <= $limit && 1 === preg_match( '//u', $value );
    }

    private static function safe_url( $url ) {
        if ( ! self::text( $url, 4096 ) || preg_match( '/[\x00-\x20\x7f]/', $url ) ) { return false; }
        $parts = parse_url( $url );
        return is_array( $parts ) && ( $parts['scheme'] ?? '' ) === 'https' && ! empty( $parts['host'] )
            && ! isset( $parts['user'] ) && ! isset( $parts['pass'] );
    }

    private static function safe_tree( $value, $depth = 0 ) {
        if ( $depth > 20 ) { return false; }
        if ( is_array( $value ) ) {
            foreach ( $value as $key => $child ) {
                if ( in_array( $key, array( '__proto__', 'constructor', 'prototype' ), true ) || ! self::safe_tree( $child, $depth + 1 ) ) { return false; }
            }
        } elseif ( ! is_null( $value ) && ! is_scalar( $value ) ) { return false; }
        return true;
    }

    /** Match React's escaping for source equality; every dynamic value remains text. */
    private static function escape( $text ) {
        return str_replace( array( '&', '"', "'", '<', '>' ), array( '&amp;', '&quot;', '&#x27;', '&lt;', '&gt;' ), (string) $text );
    }

    private static function strings( $values ) {
        if ( ! is_array( $values ) || ! array_is_list( $values ) || count( $values ) > 200 ) { return false; }
        foreach ( $values as $text ) { if ( ! self::text( $text ) ) { return false; } }
        return true;
    }

    private static function product_valid( $data ) {
        if ( ! is_array( $data ) || ( $data['kind'] ?? '' ) !== 'product' || ! is_array( $data['product'] ?? null ) ) { return false; }
        $product = $data['product']; $amount = $product['price']['amount'] ?? null;
        $nye = (string) get_query_var( 'ktk_storefront_path' ) === 'nye-pub-crawl-32';
        return ( $product['id'] ?? null ) === ( $nye ? 32 : 28 ) && ( $product['slug'] ?? '' ) === ( $nye ? 'nye-pub-crawl-32' : 'pub-crawl-28' )
            && self::text( $product['name'] ?? null, 500 ) && '' !== trim( $product['name'] )
            && ( is_int( $amount ) || is_float( $amount ) ) && is_finite( (float) $amount ) && $amount >= 0 && $amount <= 1000000000
            && ( $product['price']['currency'] ?? '' ) === 'PLN'
            && is_array( $product['config'] ?? null ) && ( ! $product['config'] || ! array_is_list( $product['config'] ) )
            && is_array( $product['addons'] ?? null ) && array_is_list( $product['addons'] ) && count( $product['addons'] ) <= 200
            && is_array( $product['images'] ?? null ) && array_is_list( $product['images'] ) && count( $product['images'] ) <= 200
            && self::safe_tree( $data );
    }

    private static function policy( $policy, $t ) {
        if ( null === $policy ) { return ''; }
        if ( ! is_array( $policy ) || ! self::text( $policy['title'] ?? null, 500 )
            || ! self::text( $policy['summary'] ?? '' )
            || ! is_array( $policy['items'] ?? array() ) || ! array_is_list( $policy['items'] ?? array() )
            || count( $policy['items'] ?? array() ) > 200 ) { return null; }
        $items = '';
        foreach ( $policy['items'] ?? array() as $item ) {
            if ( ! is_array( $item ) || ! self::text( $item['title'] ?? null ) || ! self::text( $item['description'] ?? null ) ) { return null; }
            $items .= strtr( $t['policyItem'], array( '__KTK_POLICY_ITEM_TITLE__' => self::escape( $item['title'] ), '__KTK_POLICY_ITEM_DESCRIPTION__' => self::escape( $item['description'] ) ) );
        }
        return strtr( $t['policy'], array(
            '__KTK_POLICY_TITLE__' => self::escape( $policy['title'] ),
            '__KTK_POLICY_SUMMARY_SECTION__' => '' === ( $policy['summary'] ?? '' ) ? '' : strtr( $t['policySummary'], array( '__KTK_POLICY_SUMMARY__' => self::escape( $policy['summary'] ) ) ),
            '__KTK_POLICY_ITEMS_SECTION__' => '' === $items ? '' : strtr( $t['policyItems'], array( '__KTK_POLICY_ITEMS__' => $items ) ),
        ) );
    }

    private static function practical( $content, $t ) {
        $meeting = $content['meetingPoint']; $meeting_html = '';
        if ( null !== $meeting ) {
            if ( ! is_array( $meeting ) ) { return null; }
            $parts = array();
            foreach ( array( 'Heading' => 'name', 'Address' => 'address', 'Instructions' => 'instructions' ) as $part => $key ) {
                if ( ! self::text( $meeting[$key] ?? null ) ) { return null; }
                $token = '__KTK_MEETING_' . strtoupper( $part ) . '__';
                $field_token = '__KTK_MEETING_' . strtoupper( $key ) . '__';
                $parts[$token] = '' === $meeting[$key] ? '' : strtr( $t['meeting' . $part], array( $field_token => self::escape( $meeting[$key] ) ) );
            }
            if ( ! self::text( $meeting['mapUrl'] ?? null ) || ( '' !== $meeting['mapUrl'] && ! self::safe_url( $meeting['mapUrl'] ) ) ) { return null; }
            $parts['__KTK_MEETING_MAP__'] = '' === $meeting['mapUrl'] ? '' : strtr( $t['meetingMap'], array( '__KTK_MAP_URL__' => self::escape( $meeting['mapUrl'] ) ) );
            $meeting_html = strtr( $t['meeting'], $parts );
        }
        $important = '';
        foreach ( $content['importantInformation'] as $item ) { $important .= strtr( $t['importantItem'], array( '__KTK_IMPORTANT_ITEM__' => self::escape( $item ) ) ); }
        return '' === $meeting_html && '' === $important ? '' : strtr( $t['practical'], array(
            '__KTK_MEETING_SECTION__' => $meeting_html,
            '__KTK_IMPORTANT_SECTION__' => '' === $important ? '' : strtr( $t['important'], array( '__KTK_IMPORTANT_ITEMS__' => $important ) ),
        ) );
    }

    private static function image( $url, $role, $name, $bundle ) {
        $template = $bundle['media'][$url][$role] ?? $bundle['fallback'][$role];
        return strtr( $template, array( '__KTK_IMAGE_URL__' => self::escape( $url ), '__KTK_IMAGE_ALT__' => self::escape( $name . ' experience' ) ) );
    }

    private static function gallery( $content, $name, $bundle ) {
        $urls = $content['gallery']; $t = $bundle['templates']; $buttons = '';
        if ( count( $urls ) > 1 ) {
            foreach ( $urls as $index => $url ) {
                $buttons .= strtr( $t['thumbnailButton'], array(
                    '__KTK_THUMB_IMAGE__' => self::image( $url, 'thumbnail', $name, $bundle ),
                    '__KTK_THUMB_CLASS__' => 0 === $index ? 'is-active' : '',
                    '__KTK_THUMB_PRESSED__' => 0 === $index ? 'true' : 'false',
                    '__KTK_THUMB_INDEX__' => (string) ( $index + 1 ),
                ) );
            }
        }
        return strtr( $t['gallery'], array(
            '__KTK_PRODUCT_NAME__' => self::escape( $name ),
            '__KTK_STAGE_IMAGE__' => self::image( $urls[0], 'stage', $name, $bundle ),
            '__KTK_GALLERY_COUNT__' => str_pad( (string) count( $urls ), 2, '0', STR_PAD_LEFT ),
            '__KTK_THUMBNAILS__' => '' === $buttons ? '' : strtr( $t['thumbnails'], array( '__KTK_THUMB_BUTTONS__' => $buttons ) ),
        ) );
    }

    public static function render( $data ) {
        if ( ! self::eligible() || ! self::product_valid( $data ) ) { return null; }
        $bundle = self::bundle(); if ( null === $bundle ) { return null; }
        $product = $data['product']; $content = KTK_Storefront_Public_Content::resolve( $product ); $t = $bundle['templates'];
        if ( ! is_array( $content ) || null !== $content['pastCampaign']
            || ! self::text( $content['summary'] ?? null ) || ! self::text( $content['description'] ?? null )
            || ! self::strings( $content['highlights'] ?? null ) || ! self::strings( $content['importantInformation'] ?? null )
            || ! self::strings( $content['gallery'] ?? null ) || ! $content['gallery'] ) { return null; }
        foreach ( $content['gallery'] as $url ) { if ( ! self::safe_url( $url ) ) { return null; } }
        $policy = self::policy( $data['cancellationPolicy'] ?? null, $t );
        $practical = self::practical( $content, $t );
        if ( null === $policy || null === $practical ) { return null; }
        $highlights = '';
        foreach ( $content['highlights'] as $index => $highlight ) {
            $highlights .= strtr( $t['highlight'], array( '__KTK_HIGHLIGHT_INDEX__' => str_pad( (string) ( $index + 1 ), 2, '0', STR_PAD_LEFT ), '__KTK_HIGHLIGHT__' => self::escape( $highlight ) ) );
        }
        $html = strtr( $t['view'], array(
            '__KTK_PRODUCT_NAME__' => self::escape( $product['name'] ),
            '__KTK_SUMMARY__' => self::escape( $content['summary'] ),
            '__KTK_PRICE__' => 'PLN' . "\xC2\xA0" . number_format( (float) $product['price']['amount'], 2, '.', ',' ),
            '__KTK_STORE_URL__' => self::escape( home_url( '/store2/' ) ),
            '__KTK_CONTACT_URL__' => self::escape( home_url( '/contact/' ) ),
            '__KTK_GALLERY__' => self::gallery( $content, $product['name'], $bundle ),
            '__KTK_DESCRIPTION_SECTION__' => '' === $content['description'] ? '' : strtr( $t['description'], array( '__KTK_DESCRIPTION__' => self::escape( $content['description'] ) ) ),
            '__KTK_INCLUSIONS_SECTION__' => '' === $highlights ? '' : strtr( $t['inclusions'], array( '__KTK_HIGHLIGHTS__' => $highlights ) ),
            '__KTK_PRACTICAL_SECTION__' => $practical,
            '__KTK_POLICY_SECTION__' => $policy,
        ) );
        if ( preg_match( '/__KTK_[A-Z_]+__/', $html ) ) { return null; }
        // Empty PHP objects become arrays after associative JSON decoding. Only
        // the known object-typed config field needs an empty-object restoration.
        $bootstrap_product = $product;
        if ( array() === $bootstrap_product['config'] ) { $bootstrap_product['config'] = new stdClass(); }
        $bootstrap = json_encode( array( 'version' => 1, 'baseUrl' => home_url( '/store2' ), 'path' => $product['slug'], 'product' => $bootstrap_product, 'cancellationPolicy' => $data['cancellationPolicy'] ?? null ), JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT );
        if ( ! is_string( $bootstrap ) || strlen( $bootstrap ) > 1048576 ) { return null; }
        return array( 'html' => $html, 'bootstrap' => '<script id="ktk-storefront-product-bootstrap" type="application/json">' . $bootstrap . '</script>' );
    }
}
