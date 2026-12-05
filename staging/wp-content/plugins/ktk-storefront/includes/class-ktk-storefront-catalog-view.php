<?php
if ( ! defined( 'ABSPATH' ) ) { exit; }

/** Staging-only, source-bound initial catalogue. Booking continues in the existing app. */
final class KTK_Storefront_Catalog_View {
    private static function templates() {
        static $cache = false;
        if ( false !== $cache ) { return $cache; }
        $cache = null;
        $root = dirname( __DIR__ );
        $file = __DIR__ . '/catalog-view-manifest.php';
        if ( ! is_file( $file ) || is_link( $file ) || filesize( $file ) > 65536 ) { return null; }
        try {
            $manifest = require $file;
            if ( ! is_array( $manifest ) || ( $manifest['version'] ?? null ) !== 1
                || ( $manifest['featuredNames'] ?? null ) !== array( 'Pub Crawl', 'Boat Party', 'Food Tour Krakow' )
                || array_keys( $manifest['assets'] ?? array() ) !== array( 'assets/storefront.js', 'assets/storefront.css' )
                || array_keys( $manifest['templates'] ?? array() ) !== array( 'view', 'card', 'feature' ) ) { return null; }
            foreach ( $manifest['assets'] as $name => $hash ) {
                $asset = $root . '/' . $name;
                if ( ! is_string( $hash ) || ! preg_match( '/^[a-f0-9]{64}$/D', $hash ) || ! is_file( $asset ) || is_link( $asset ) || ! hash_equals( $hash, hash_file( 'sha256', $asset ) ) ) { return null; }
            }
            $templates = array();
            foreach ( $manifest['templates'] as $name => $entry ) {
                if ( ( $entry['file'] ?? '' ) !== 'catalog-' . $name . '-template.php'
                    || ! is_string( $entry['sha256'] ?? null ) || ! preg_match( '/^[a-f0-9]{64}$/D', $entry['sha256'] )
                    || ! is_string( $entry['htmlSHA256'] ?? null ) || ! preg_match( '/^[a-f0-9]{64}$/D', $entry['htmlSHA256'] ) ) { return null; }
                $path = __DIR__ . '/' . $entry['file'];
                if ( ! is_file( $path ) || is_link( $path ) || filesize( $path ) !== ( $entry['bytes'] ?? null ) || filesize( $path ) > 131072 || ! hash_equals( $entry['sha256'], hash_file( 'sha256', $path ) ) ) { return null; }
                $html = require $path;
                if ( ! is_string( $html ) || ! hash_equals( $entry['htmlSHA256'], hash( 'sha256', $html ) ) || preg_match( '/<script\b|\bon[a-z]+\s*=/i', $html ) ) { return null; }
                $templates[$name] = $html;
            }
            $cache = array( 'templates' => $templates, 'featuredNames' => $manifest['featuredNames'], 'inlineFont' => $manifest['inlineFont'] ?? null, 'initialStyles' => $manifest['initialStyles'] ?? null );
        } catch ( Throwable $error ) { return null; }
        return $cache;
    }

    private static function cover( $product ) {
        if ( ! is_array( $product ) ) { return ''; }
        if ( ! empty( $product['imageUrl'] ) && is_string( $product['imageUrl'] ) ) { return $product['imageUrl']; }
        foreach ( is_array( $product['images'] ?? null ) ? $product['images'] : array() as $image ) {
            $url = is_string( $image ) ? $image : ( is_array( $image ) ? ( $image['url'] ?? '' ) : '' );
            if ( is_string( $url ) && '' !== $url ) { return $url; }
        }
        return '';
    }

    private static function amount( $product ) {
        return 'PLN' . "\xC2\xA0" . number_format( (float) $product['price']['amount'], 2, '.', ',' );
    }

    private static function href( $product ) {
        return home_url( '/store2/' . $product['slug'] . '/' );
    }

    private static function media( $product, $index, $asset_base ) {
        $url = self::cover( $product );
        $attrs = KTK_Storefront_Public_Content::catalog_image_attributes( $product, $url, $index, $asset_base );
        // The client has no intrinsic-size attributes for unregistered photos.
        if ( ! str_contains( $attrs, ' srcset=' ) ) { $attrs = ''; }
        return '<a class="ktk-product-card__media" href="' . esc_url( self::href( $product ) ) . '" aria-label="' . esc_attr( $product['name'] ) . '"><img src="' . esc_url( $url ) . '"' . $attrs
            . ' alt="' . esc_attr( $product['name'] . ' experience in Krakow' ) . '" loading="' . ( 0 === $index ? 'eager' : 'lazy' ) . '"'
            . ( 0 === $index ? ' fetchpriority="high"' : '' ) . ' decoding="async" data-no-lazy="1"><span>' . esc_html( $product['productType']['name'] ) . '</span></a>';
    }

    private static function request_eligible() {
        return ! ( home_url( '/' ) !== 'https://krawlthroughkrakow.com/staging/' || site_url( '/' ) !== 'https://krawlthroughkrakow.com/staging/'
            || '1' !== (string) get_query_var( 'ktk_storefront' ) || '' !== trim( (string) get_query_var( 'ktk_storefront_path' ), '/' )
            || ! in_array( $_SERVER['REQUEST_METHOD'] ?? '', array( 'GET', 'HEAD' ), true ) || ! empty( $_SERVER['QUERY_STRING'] )
            || ! in_array( parse_url( $_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH ), array( '/staging/store2', '/staging/store2/' ), true )
            || ! defined( 'KTK_STOREFRONT_URL' ) || KTK_STOREFRONT_URL !== 'https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/' );
    }

    public static function native_images( $enabled ) {
        // Rocket removes loading="lazy" from excluded images. This exact
        // catalogue already supplies native hints; other requests stay intact.
        return self::request_eligible() && null !== self::templates() ? false : $enabled;
    }

    public static function font_style() {
        if ( ! self::request_eligible() ) { return ''; }
        $bundle = self::templates(); $entry = $bundle['inlineFont'] ?? null;
        if ( ! is_array( $entry ) || ( $entry['file'] ?? '' ) !== 'catalog-font-template.php'
            || ( $entry['source'] ?? '' ) !== 'assets/storefront-oswald-latin.woff2'
            || ( $entry['sourceSHA256'] ?? '' ) !== '571f3457dab507b6f2ce5394d593ca015251b69fea81ab7a546bd2368e9fc3ed'
            || ( $entry['sourceBytes'] ?? null ) !== 21472 ) { return ''; }
        foreach ( array( 'sha256', 'cssSHA256' ) as $key ) { if ( ! is_string( $entry[$key] ?? null ) || ! preg_match( '/^[a-f0-9]{64}$/D', $entry[$key] ) ) { return ''; } }
        $path = __DIR__ . '/catalog-font-template.php'; $font = dirname( __DIR__ ) . '/' . $entry['source'];
        if ( ! is_file( $path ) || is_link( $path ) || filesize( $path ) !== ( $entry['bytes'] ?? null ) || filesize( $path ) > 65536 || ! hash_equals( $entry['sha256'], hash_file( 'sha256', $path ) )
            || ! is_file( $font ) || is_link( $font ) || filesize( $font ) !== 21472 || ! hash_equals( $entry['sourceSHA256'], hash_file( 'sha256', $font ) ) ) { return ''; }
        try { $css = require $path; } catch ( Throwable $error ) { return ''; }
        if ( ! is_string( $css ) || ! hash_equals( $entry['cssSHA256'], hash( 'sha256', $css ) ) || ! preg_match( '~^@font-face\{font-family:Oswald;[^{}]*\}$~D', $css ) || str_contains( $css, '<' ) || substr_count( $css, '__KTK_FONT_URL__' ) !== 1
            || ! preg_match( '~data:font/woff2;base64,([A-Za-z0-9+/=]+)\)~', $css, $match ) || ! hash_equals( $entry['sourceSHA256'], hash( 'sha256', base64_decode( $match[1], true ) ?: '' ) ) ) { return ''; }
        $css = str_replace( '__KTK_FONT_URL__', esc_url( KTK_STOREFRONT_URL . $entry['source'] ), $css );
        return '<style id="ktk-catalog-oswald" data-no-minify="1" data-no-optimize="1" nowprocket>' . $css . '</style>';
    }

    /** Inline the same app CSS and remove only source-proved unreachable theme selectors. */
    public static function initial_head( $html ) {
        if ( ! is_string( $html ) || ! self::request_eligible() || ! class_exists( 'WP_HTML_Tag_Processor' ) || ! function_exists( 'get_body_class' )
            || ( function_exists( 'is_user_logged_in' ) && is_user_logged_in() ) || '' === self::font_style() ) { return $html; }
        if ( substr_count( $html, self::font_style() ) !== 1 || substr_count( $html, 'id="ktk-catalog-oswald-preload"' ) !== 1 ) { return $html; }
        return self::initial_styles_head( $html, 'ktk-catalog-initial-css' );
    }

    /** Shared source validation; callers retain their separate request/font guards. */
    private static function initial_styles_head( $html, $inline_id, $after_css = '' ) {
        if ( ! in_array( $inline_id, array( 'ktk-catalog-initial-css', 'ktk-product-initial-css' ), true ) ) { return $html; }
        $bundle = self::templates(); $entry = $bundle['initialStyles'] ?? null;
        if ( ! is_array( $entry ) || ( $entry['file'] ?? '' ) !== 'catalog-initial-styles-template.php' ) { return $html; }
        foreach ( array( 'sha256', 'dataSHA256' ) as $key ) { if ( ! is_string( $entry[$key] ?? null ) || ! preg_match( '/^[a-f0-9]{64}$/D', $entry[$key] ) ) { return $html; } }
        $path = __DIR__ . '/catalog-initial-styles-template.php';
        if ( ! is_file( $path ) || is_link( $path ) || filesize( $path ) !== ( $entry['bytes'] ?? null ) || filesize( $path ) > 262144 || ! hash_equals( $entry['sha256'], hash_file( 'sha256', $path ) ) ) { return $html; }
        try { $data = require $path; } catch ( Throwable $error ) { return $html; }
        if ( ! is_array( $data ) || ( $data['version'] ?? null ) !== 1 || ! hash_equals( $entry['dataSHA256'], hash( 'sha256', json_encode( $data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE ) ?: '' ) )
            || ! is_array( $data['diviBodyClasses'] ?? null ) || ! is_string( $data['stylesheetLink'] ?? null ) || ! is_string( $data['inlineCSS'] ?? null )
            || ! is_array( $data['styles'] ?? null ) || count( $data['styles'] ) !== 3 ) { return $html; }
        $classes = get_body_class();
        if ( ! is_array( $classes ) || ! in_array( 'ktk-storefront-page', $classes, true ) || count( array_filter( $classes, 'is_string' ) ) !== count( $classes ) ) { return $html; }
        $divi = array_values( array_unique( array_filter( $classes, static function ( $name ) { return (bool) preg_match( '/^et[-_]/D', $name ); } ) ) ); sort( $divi, SORT_STRING );
        if ( $divi !== $data['diviBodyClasses'] ) { return $html; }
        $css = dirname( __DIR__ ) . '/assets/storefront.css';
        $base = 'https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/assets/';
        if ( ! is_string( $data['cssSHA256'] ?? null ) || ! preg_match( '/^[a-f0-9]{64}$/D', $data['cssSHA256'] )
            || ! hash_equals( $data['cssSHA256'], hash_file( 'sha256', $css ) )
            || ! hash_equals( $data['cssSHA256'], hash( 'sha256', str_replace( $base, './', $data['inlineCSS'] ) ) )
            || substr_count( $data['inlineCSS'], $base ) !== 4 || preg_match( '~</style\b|<script\b~i', $data['inlineCSS'] )
            || substr_count( $html, $data['stylesheetLink'] ) !== 1 ) { return $html; }
        $ids = array( 'divi-style-inline-inline-css', 'divi-dynamic-critical-inline-css', 'et-divi-customizer-global-cached-inline-styles' );
        // Only actual HTML elements count. Identical strings inside scripts or
        // comments cannot satisfy a missing dependency or receive a CSS edit.
        $expected_tags = array_fill_keys( $ids, 'STYLE' ); $expected_tags['ktk-storefront-css'] = 'LINK';
        $seen = array_fill_keys( array_keys( $expected_tags ), 0 );
        $tags = new WP_HTML_Tag_Processor( $html );
        while ( $tags->next_tag() ) {
            $id = $tags->get_attribute( 'id' );
            if ( ! is_string( $id ) || ! isset( $seen[$id] ) ) { continue; }
            if ( $tags->get_tag() !== $expected_tags[$id] ) { return $html; }
            $seen[$id]++;
        }
        if ( array_values( $seen ) !== array( 1, 1, 1, 1 ) ) { return $html; }
        $replacements = array();
        foreach ( $data['styles'] as $index => $style ) {
            if ( ! is_array( $style ) || ( $style['id'] ?? '' ) !== $ids[$index] || ! is_string( $style['css'] ?? null )
                || ! is_string( $style['beforeSHA256'] ?? null ) || ! preg_match( '/^[a-f0-9]{64}$/D', $style['beforeSHA256'] )
                || preg_match( '~</style\b|<script\b~i', $style['css'] ) ) { return $html; }
            $pattern = '~(<style\b[^>]*\bid="' . preg_quote( $style['id'], '~' ) . '"[^>]*>)(.*?)</style>~is';
            if ( 1 !== preg_match_all( $pattern, $html, $matches, PREG_SET_ORDER )
                || ! hash_equals( $style['beforeSHA256'], hash( 'sha256', $matches[0][2] ) ) ) { return $html; }
            $replacements[$matches[0][0]] = $matches[0][1] . $style['css'] . '</style>';
        }
        // Validate every dependency before replacing anything; unknown heads stay exact.
        $replacements[$data['stylesheetLink']] = '<style id="' . $inline_id . '" data-no-minify="1" data-no-optimize="1" nowprocket>' . $data['inlineCSS'] . '</style>' . $after_css;
        return strtr( $html, $replacements );
    }


    /** Only the reviewed public Pub Crawl presentation, never a transactional URL. */
    public static function product_request_eligible() {
        return home_url( '/' ) === 'https://krawlthroughkrakow.com/staging/' && site_url( '/' ) === 'https://krawlthroughkrakow.com/staging/'
            && '1' === (string) get_query_var( 'ktk_storefront' ) && 'pub-crawl-28' === trim( (string) get_query_var( 'ktk_storefront_path' ), '/' )
            && in_array( $_SERVER['REQUEST_METHOD'] ?? '', array( 'GET', 'HEAD' ), true ) && empty( $_SERVER['QUERY_STRING'] )
            && in_array( parse_url( $_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH ), array( '/staging/store2/pub-crawl-28', '/staging/store2/pub-crawl-28/' ), true )
            && defined( 'KTK_STOREFRONT_URL' ) && KTK_STOREFRONT_URL === 'https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/'
            && ! ( function_exists( 'is_admin' ) && is_admin() ) && ! ( function_exists( 'is_user_logged_in' ) && is_user_logged_in() );
    }

    /** Original faces, outlines and combined character coverage; source-bound delivery. */
    private static function product_font_data() {
        if ( ! self::product_request_eligible() || null === self::templates() ) { return null; }
        $root = dirname( __DIR__ ); $css_file = $root . '/assets/storefront.css';
        if ( ! is_file( $css_file ) || is_link( $css_file ) || filesize( $css_file ) > 131072
            || hash_file( 'sha256', $css_file ) !== '8ba96a4e70fe4d62b73cc40cb48144bf7a611c4bc47f3f7c576cae3105859eef' ) { return null; }
        $css = file_get_contents( $css_file );
        $fonts = array( 'montserrat' => array( 'storefront-montserrat-latin.woff2', '06b16db7a969135d48d38c49183be7fb88d4452e2a3011957c7851941f4e4879' ),
            'oswald' => array( 'storefront-oswald-latin.woff2', '571f3457dab507b6f2ce5394d593ca015251b69fea81ab7a546bd2368e9fc3ed' ) );
        $preloads = array(); $sources = array(); $urls = array();
        preg_match_all( '~@font-face\{[^{}]*\}~', $css, $matches );
        foreach ( $fonts as $name => $entry ) {
            list( $file, $hash ) = $entry; $path = $root . '/assets/' . $file;
            if ( ! is_file( $path ) || is_link( $path ) || filesize( $path ) > 65536 || hash_file( 'sha256', $path ) !== $hash ) { return null; }
            $source = 'url(./' . $file . ') format("woff2")'; $selected = array_values( array_filter( $matches[0], static function ( $face ) use ( $source ) { return str_contains( $face, $source ); } ) );
            if ( count( $selected ) !== 1 || substr_count( $selected[0], $source ) !== 1 ) { return null; }
            $url = KTK_STOREFRONT_URL . 'assets/' . $file; $data = 'data:font/woff2;base64,' . base64_encode( file_get_contents( $path ) );
            $old = '<link rel="preload" href="' . esc_url( $url ) . '" as="font" type="font/woff2" crossorigin>';
            // Keep early decoding while registering each range only once.
            $preloads[$old] = '<link id="ktk-product-' . $name . '-preload" rel="preload" href="' . $data . '" as="font" type="font/woff2" crossorigin>';
            $sources['url(' . $url . ') format("woff2")'] = 'url(' . $data . ') format("woff2"),url(' . $url . ') format("woff2")';
            $urls[] = $url;
        }
        $original = str_replace( 'url(./', 'url(' . KTK_STOREFRONT_URL . 'assets/', $css );
        foreach ( $sources as $old => $new ) { if ( substr_count( $original, $old ) !== 1 ) { return null; } }
        $inline = strtr( $original, $sources );
        // Keep the full extended face for every other character. The two used
        // Polish/annotation glyphs retain their original variable outlines.
        $extended = $root . '/assets/storefront-montserrat-latin-ext.woff2';
        $subset = $root . '/assets/storefront-montserrat-polish.woff2';
        if ( ! is_file( $extended ) || is_link( $extended ) || filesize( $extended ) > 131072
            || hash_file( 'sha256', $extended ) !== '54d9a78b7ff60b689ad9f3017ffac8547b5d871afec733f6c1c3ae36577ee504'
            || ! is_file( $subset ) || is_link( $subset ) || filesize( $subset ) > 8192
            || hash_file( 'sha256', $subset ) !== '53e931d38780aeac2231a1dc384a292dc6da840a7fef6bde54ce388907054eda' ) { return null; }
        $extended_url = KTK_STOREFRONT_URL . 'assets/storefront-montserrat-latin-ext.woff2';
        $faces = array_values( array_filter( $matches[0], static function ( $face ) { return str_contains( $face, 'url(./storefront-montserrat-latin-ext.woff2)' ); } ) );
        if ( count( $faces ) !== 1 || substr_count( $faces[0], 'U+0100-02BA' ) !== 1 || substr_count( $faces[0], ',U+2020,' ) !== 1 ) { return null; }
        $face = str_replace( 'url(./', 'url(' . KTK_STOREFRONT_URL . 'assets/', $faces[0] );
        $remaining = str_replace( array( 'U+0100-02BA', ',U+2020,' ), array( 'U+0100-0141,U+0143-02BA', ',' ), $face );
        $specific = preg_replace( '/unicode-range:[^}]+/', 'unicode-range:U+0142,U+2020', $face );
        $subset_url = KTK_STOREFRONT_URL . 'assets/storefront-montserrat-polish.woff2';
        $specific = str_replace( 'url(' . $extended_url . ') format("woff2")', 'url(data:font/woff2;base64,' . base64_encode( file_get_contents( $subset ) ) . ') format("woff2"),url(' . $subset_url . ') format("woff2")', $specific );
        if ( ! is_string( $specific ) || substr_count( $inline, $face ) !== 1 ) { return null; }
        $inline = str_replace( $face, $remaining . $specific, $inline );
        $open = '<style id="ktk-product-initial-css" data-no-minify="1" data-no-optimize="1" nowprocket>';
        return array( 'preloads' => $preloads, 'urls' => $urls, 'originalCSS' => $original, 'inlineCSS' => $inline,
            'originalStyle' => $open . $original . '</style>', 'style' => $open . $inline . '</style>' );
    }

    /** Invert only the complete known stylesheet and its exact original font sources. */
    public static function product_css_original( $css ) {
        $fonts = self::product_font_data();
        return null !== $fonts && is_string( $css ) && $css === $fonts['inlineCSS'] ? $fonts['originalCSS'] : null;
    }

    /** Late cache passes may remove restored unused fonts only with an exact real style. */
    public static function product_fonts_in_head( $html ) {
        if ( ! is_string( $html ) || ! class_exists( 'WP_HTML_Tag_Processor' ) ) { return false; }
        $fonts = self::product_font_data(); if ( null === $fonts ) { return false; }
        $ids = array( 'ktk-product-initial-css' => 'STYLE', 'ktk-product-montserrat-preload' => 'LINK', 'ktk-product-oswald-preload' => 'LINK' );
        foreach ( array_merge( array( $fonts['style'] ), array_values( $fonts['preloads'] ) ) as $tag ) { if ( substr_count( $html, $tag ) !== 1 ) { return false; } }
        foreach ( $ids as $id => $type ) { if ( substr_count( $html, 'id="' . $id . '"' ) !== 1 ) { return false; } }
        $seen = array_fill_keys( array_keys( $ids ), 0 ); $tags = new WP_HTML_Tag_Processor( $html );
        while ( $tags->next_tag() ) { $id = $tags->get_attribute( 'id' ); if ( ! isset( $ids[$id] ) ) { continue; } if ( $tags->get_tag() !== $ids[$id] ) { return false; } $seen[$id]++; }
        return array_values( $seen ) === array( 1, 1, 1 );
    }

    /** Complete source checks precede every edit; unknown heads keep all original bytes. */
    public static function product_initial_head( $html ) {
        if ( ! is_string( $html ) || ! self::product_request_eligible() || ! class_exists( 'WP_HTML_Tag_Processor' ) || ! function_exists( 'get_body_class' ) ) { return $html; }
        $fonts = self::product_font_data(); if ( null === $fonts ) { return $html; }
        foreach ( $fonts['preloads'] as $old => $new ) { if ( substr_count( $html, $old ) !== 1 ) { return $html; } }
        $seen = array_fill_keys( $fonts['urls'], 0 ); $tags = new WP_HTML_Tag_Processor( $html );
        while ( $tags->next_tag( 'LINK' ) ) {
            $href = $tags->get_attribute( 'href' );
            if ( ! is_string( $href ) || ! array_key_exists( $href, $seen ) ) { continue; }
            if ( $tags->get_attribute( 'rel' ) !== 'preload' || $tags->get_attribute( 'as' ) !== 'font' || $tags->get_attribute( 'type' ) !== 'font/woff2' ) { return $html; }
            $seen[$href]++;
        }
        if ( array_values( $seen ) !== array( 1, 1 ) ) { return $html; }
        $result = self::initial_styles_head( $html, 'ktk-product-initial-css' );
        if ( $result === $html || substr_count( $result, $fonts['originalStyle'] ) !== 1 ) { return $html; }
        $result = str_replace( $fonts['originalStyle'], $fonts['style'], $result );
        return strtr( $result, $fonts['preloads'] );
    }

    public static function render( $data ) {
        if ( ! self::request_eligible() || ! is_array( $data ) || ( $data['kind'] ?? '' ) !== 'catalog' || ! is_array( $data['products'] ?? null ) || ! $data['products'] || count( $data['products'] ) > 200 ) { return null; }
        $bundle = self::templates();
        if ( null === $bundle ) { return null; }
        $products = array_values( $data['products'] ); $ids = array(); $slugs = array();
        foreach ( $products as $product ) {
            $cover = self::cover( $product ); $parts = parse_url( $cover );
            if ( ! is_array( $product ) || ! is_int( $product['id'] ?? null ) || $product['id'] <= 0 || isset( $ids[$product['id']] )
                || ! is_string( $product['slug'] ?? null ) || ! preg_match( '/^[a-z0-9]+(?:-[a-z0-9]+)*$/D', $product['slug'] ) || isset( $slugs[$product['slug']] )
                || ! is_string( $product['name'] ?? null ) || '' === trim( $product['name'] ) || strlen( $product['name'] ) > 1000
                || ! is_string( $product['productType']['name'] ?? null ) || '' === $product['productType']['name']
                || ! ( is_int( $product['price']['amount'] ?? null ) || is_float( $product['price']['amount'] ?? null ) ) || ! is_finite( (float) $product['price']['amount'] ) || $product['price']['amount'] < 0 || ( $product['price']['currency'] ?? '' ) !== 'PLN'
                || ! is_array( $parts ) || ( $parts['scheme'] ?? '' ) !== 'https' || empty( $parts['host'] ) || isset( $parts['user'] ) || isset( $parts['pass'] ) ) { return null; }
            $ids[$product['id']] = true; $slugs[$product['slug']] = true;
        }
        $features = array();
        foreach ( $bundle['featuredNames'] as $name ) {
            foreach ( $products as $product ) { if ( $product['name'] === $name ) { $features[] = $product; break; } }
        }
        $first = $features[0] ?? $products[0]; $feature_html = '';
        foreach ( $features as $index => $product ) {
            $positive = $product['price']['amount'] > 0;
            $feature_html .= strtr( $bundle['templates']['feature'], array(
                '__KTK_FEATURE_INDEX__' => (string) ( $index + 1 ), '__KTK_FEATURE_HREF__' => esc_url( self::href( $product ) ),
                '__KTK_FEATURE_NAME__' => esc_html( $product['name'] ), '__KTK_FEATURE_TYPE__' => esc_html( $product['productType']['name'] ),
                '__KTK_FEATURE_PRICE_PREFIX__' => $positive ? 'from' : 'open', '__KTK_FEATURE_PRICE__' => esc_html( $positive ? self::amount( $product ) : 'See options' ),
            ) );
        }
        $cards = '';
        foreach ( $products as $index => $product ) {
            $price = KTK_Storefront_Public_Content::past_campaign( $product ) ? 'Past event - next dates TBA' : 'From ' . self::amount( $product );
            $cards .= strtr( $bundle['templates']['card'], array(
                '__KTK_CARD_HREF__' => esc_url( self::href( $product ) ), '__KTK_CARD_NAME__' => esc_html( $product['name'] ),
                '__KTK_CARD_TYPE__' => esc_html( $product['productType']['name'] ), '__KTK_CARD_PRICE_TEXT__' => esc_html( $price ),
                '__KTK_CARD_MEDIA__' => self::media( $product, $index, KTK_STOREFRONT_URL . 'assets/' ),
            ) );
        }
        $html = strtr( $bundle['templates']['view'], array( '__KTK_CATALOG_COUNT__' => (string) count( $products ), '__KTK_FIRST_HREF__' => esc_url( self::href( $first ) ), '__KTK_FEATURE_TICKETS__' => $feature_html, '__KTK_CARDS__' => $cards ) );
        return preg_match( '/__KTK_[A-Z_]+__/', $html ) || strlen( $html ) > 1048576 ? null : $html;
    }
}
