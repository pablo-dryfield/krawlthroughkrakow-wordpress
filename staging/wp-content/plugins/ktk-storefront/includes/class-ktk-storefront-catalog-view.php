<?php
if ( ! defined( 'ABSPATH' ) ) { exit; }

/** Staging-only, source-bound initial catalogue. Booking continues in the existing app. */
final class KTK_Storefront_Catalog_View {
    private const SAVED_BROWSER_SHA256 = 'd1c88be8a6f5e66156b3ed44e4397f349755fd3327ddf67c0cf769af670c4f43'; // Generated saved-browser binding.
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
        $image = '<img src="' . esc_url( $url ) . '"' . $attrs
            . ' alt="' . esc_attr( $product['name'] . ' experience in Krakow' ) . '" loading="' . ( 0 === $index ? 'eager' : 'lazy' ) . '"'
            . ( 0 === $index ? ' fetchpriority="high"' : '' ) . ' decoding="async" data-no-lazy="1">';
        $picture = is_callable( array( 'KTK_Storefront_Public_Content', 'catalog_avif_picture' ) )
            ? KTK_Storefront_Public_Content::catalog_avif_picture( $image, $product, $url, $asset_base ) : $image;
        return '<a class="ktk-product-card__media" href="' . esc_url( self::href( $product ) ) . '" aria-label="' . esc_attr( $product['name'] ) . '">' . $picture . '<span>' . esc_html( $product['productType']['name'] ) . '</span></a>';
    }

    private static function request_eligible() {
        return ! ( home_url( '/' ) !== 'https://krawlthroughkrakow.com/staging/' || site_url( '/' ) !== 'https://krawlthroughkrakow.com/staging/'
            || '1' !== (string) get_query_var( 'ktk_storefront' ) || '' !== trim( (string) get_query_var( 'ktk_storefront_path' ), '/' )
            || ! in_array( $_SERVER['REQUEST_METHOD'] ?? '', array( 'GET', 'HEAD' ), true ) || ! empty( $_SERVER['QUERY_STRING'] )
            || ! in_array( parse_url( $_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH ), array( '/staging/store2', '/staging/store2/' ), true )
            || ! defined( 'KTK_STOREFRONT_URL' ) || KTK_STOREFRONT_URL !== 'https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/' );
    }


    /** Source-reviewed Pub Crawl supplies native media hints; retain existing filter values elsewhere. */
    public static function product_native_loading( $enabled ) {
        if ( true !== $enabled ) { return $enabled; }
        try {
            $tracked = self::product_attribution_request_eligible();
            $saved = self::product_saved_browser_request_eligible();
            if ( ! ( self::product_request_eligible() || $tracked || $saved ) || ( $_SERVER['HTTP_HOST'] ?? '' ) !== 'krawlthroughkrakow.com'
                || ! in_array( ( ( $tracked || $saved ) ? parse_url( $_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH ) : ( $_SERVER['REQUEST_URI'] ?? '' ) ), array( '/staging/store2/pub-crawl-28', '/staging/store2/pub-crawl-28/' ), true )
                || ( ! ( $tracked || $saved ) && ! empty( $_GET ) ) || ( ! $saved && ! empty( $_COOKIE ) ) || ! function_exists( 'ktk_consent_bundle_ready' )
                || true !== ktk_consent_bundle_ready() || null === self::templates() ) { return $enabled; }
            foreach ( array( 'QUERY_STRING', 'HTTP_COOKIE', 'HTTP_AUTHORIZATION', 'REDIRECT_HTTP_AUTHORIZATION', 'HTTP_X_WP_NONCE', 'HTTP_ORIGIN' ) as $header ) {
                if ( ( $_SERVER[$header] ?? '' ) !== '' && ! ( ( $tracked || $saved ) && $header === 'QUERY_STRING' ) && ! ( $saved && $header === 'HTTP_COOKIE' ) ) { return $enabled; }
            }
            // These sources own every current gallery/description/media path on this route.
            $root = dirname( __DIR__ );
            $sources = array(
                '/assets/storefront.js' => array( 281526, '87a91030acbabd3e5e92f65b14735af6ae127816e9b3fe75574cd419dd24496d' ),
                '/assets/storefront.css' => array( 87008, '8ba96a4e70fe4d62b73cc40cb48144bf7a611c4bc47f3f7c576cae3105859eef' ),
                '/includes/class-ktk-storefront-public-content.php' => array( 18737, 'c0afbce595e9be42fe5859b845a007250a6c14c213cea76504fe6073f3304e88' ),
            );
            foreach ( $sources as $name => $entry ) {
                $file = $root . $name;
                if ( ! is_file( $file ) || is_link( $file ) || filesize( $file ) !== $entry[0] || hash_file( 'sha256', $file ) !== $entry[1] ) { return $enabled; }
            }
            return false;
        } catch ( Throwable $error ) { return $enabled; }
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

    private static function stylesheet_link_span($html, $expected_tag) {
        if (!is_string($html) || strlen($html)>2097152 || !is_string($expected_tag) || strlen($expected_tag)>4096
            || !class_exists('WP_HTML_Tag_Processor') || str_contains($html,'data-ktk-style-witness')) { return null; }
        foreach (array('get_attribute_names_with_prefix','set_attribute','get_updated_html') as $method) {
            if (!method_exists('WP_HTML_Tag_Processor',$method)) { return null; }
        }
        $expected=new WP_HTML_Tag_Processor($expected_tag);
        if (!$expected->next_tag('LINK') || $expected->get_attribute('id')!=='ktk-storefront-css') { return null; }
        $names=$expected->get_attribute_names_with_prefix(''); if (!is_array($names)) { return null; }
        sort($names,SORT_STRING);
        if ($names!==array('data-no-minify','href','id','media','rel')) { return null; }
        $attributes=array(); foreach ($names as $name) {
            $value=$expected->get_attribute($name); if (!is_string($value)) { return null; }
            $attributes[$name]=$value;
        }
        if ($attributes['data-no-minify']!=='1' || $attributes['rel']!=='stylesheet' || $attributes['media']!=='all'
            || $expected->next_tag()) { return null; }
        $tags=new WP_HTML_Tag_Processor($html);$count=0;
        while ($tags->next_tag()) {
            if ($tags->get_attribute('id')!=='ktk-storefront-css') { continue; }
            if (++$count!==1 || $tags->get_tag()!=='LINK') { return null; }
            $actual_names=$tags->get_attribute_names_with_prefix('');
            if (!is_array($actual_names)) { return null; }sort($actual_names,SORT_STRING);
            if ($actual_names!==$names) { return null; }
            foreach ($attributes as $name=>$value) { if ($tags->get_attribute($name)!==$value) { return null; } }
            if (!$tags->set_attribute('data-ktk-style-witness','1')) { return null; }
        }
        if ($count!==1) { return null; }
        $marked=$tags->get_updated_html();$addition=' data-ktk-style-witness="1"';
        if (substr_count($marked,$addition)!==1 || str_replace($addition,'',$marked)!==$html) { return null; }
        if (preg_match_all('~<link\b[^>]*\bdata-ktk-style-witness="1"[^>]*>~i',$marked,$matches,PREG_OFFSET_CAPTURE)!==1) { return null; }
        list($tag,$start)=$matches[0][0];$offset=5;$lexed=array();
        $pattern=<<<'REGEX'
~\G\s+([A-Za-z_:][A-Za-z0-9_:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>\x60]+))~
REGEX;
        while (preg_match($pattern,$tag,$match,PREG_UNMATCHED_AS_NULL,$offset)===1) {
            $name=strtolower($match[1]);if (array_key_exists($name,$lexed)) { return null; }
            $value=$match[2]??$match[3]??$match[4];$lexed[$name]=html_entity_decode($value,ENT_QUOTES|ENT_HTML5,'UTF-8');
            $offset+=strlen($match[0]);
        }
        if (!preg_match('~^\s*/?>$~D',substr($tag,$offset))) { return null; }
        $lexical_expected=$attributes;$lexical_expected['data-ktk-style-witness']='1';ksort($lexical_expected);ksort($lexed);
        if ($lexed!==$lexical_expected) { return null; }
        $original_tag=str_replace($addition,'',$tag);
        if (substr($html,$start,strlen($original_tag))!==$original_tag) { return null; }
        return array('start'=>$start,'length'=>strlen($original_tag),'tag'=>$original_tag);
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
            ) { return $html; }
        $link = self::stylesheet_link_span( $html, $data['stylesheetLink'] );
        if ( null === $link ) { return $html; }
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
        $replacement = '<style id="' . $inline_id . '" data-no-minify="1" data-no-optimize="1" nowprocket>' . $data['inlineCSS'] . '</style>' . $after_css;
        // Replace the parser-identified real link, then the independently validated style blocks.
        return strtr( substr_replace( $html, $replacement, $link['start'], $link['length'] ), $replacements );
    }


    /** Reviewed public product presentation only, never a transactional URL. */
    /** Additional public product presentation only; media/form eligibility stays separate. */
    public static function product_presentation_eligible() {
        if (self::product_saved_browser_request_eligible()) { return true; }
        if (self::product_attribution_request_eligible()) { return true; }
        if (self::product_request_eligible()) { return true; }
        $path=trim((string)get_query_var('ktk_storefront_path'),'/');
        if(home_url('/')!=='https://krawlthroughkrakow.com/staging/'||site_url('/')!=='https://krawlthroughkrakow.com/staging/'
            ||'1'!==(string)get_query_var('ktk_storefront')||!in_array($path,array('airport-transfer-42','beauty-the-beast-stag-45','boat-party-41','bottomless-brunch-29','brewery-tour-40','bubble-football-43','cycle-tour-50','dwarf-arrest-38','food-tour-krakow-48','go-karting-30','halloween-pub-crawl-51','kazimierz-pub-crawl-33','kidnapping-stag-prank-39','krakow-late-night-bites-polish-street-food-and-drinks-tour-49','life-drawing-session-37','morning-wake-up-47','paintball-35','party-bus-46','polish-vodka-tasting-44','private-pub-crawl-31','shooting-range-34','strip-club-36'),true)
            ||($_SERVER['HTTP_HOST']??'')!=='krawlthroughkrakow.com'
            ||!in_array($_SERVER['REQUEST_METHOD']??'',array('GET','HEAD'),true)
            ||!in_array($_SERVER['REQUEST_URI']??'',array('/staging/store2/'.$path,'/staging/store2/'.$path.'/'),true)
            ||!empty($_GET)||(function_exists('is_admin')&&is_admin())||(function_exists('is_user_logged_in')&&is_user_logged_in())
            ||!defined('KTK_STOREFRONT_URL')||KTK_STOREFRONT_URL!=='https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/') { return false; }
        foreach(array('QUERY_STRING','HTTP_AUTHORIZATION','REDIRECT_HTTP_AUTHORIZATION','HTTP_X_WP_NONCE','HTTP_ORIGIN')as$key){if(($_SERVER[$key]??'')!==''){return false;}}
        return true;
    }


    /** Public campaign aliases: validate the original request without changing attribution globals. */
    public static function product_attribution_request_eligible() {
        if (home_url('/')!=='https://krawlthroughkrakow.com/staging/' || site_url('/')!=='https://krawlthroughkrakow.com/staging/'
            || !defined('KTK_STOREFRONT_URL') || KTK_STOREFRONT_URL!=='https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/'
            || ($_SERVER['HTTP_HOST']??'')!=='krawlthroughkrakow.com' || (string)get_query_var('ktk_storefront')!=='1'
            || (string)get_query_var('ktk_storefront_path')!=='pub-crawl-28'
            || !in_array($_SERVER['REQUEST_METHOD']??'',array('GET','HEAD'),true)
            || !empty($_POST) || !empty($_COOKIE) || (function_exists('is_admin')&&is_admin())
            || (function_exists('is_user_logged_in')&&is_user_logged_in())) { return false; }
        foreach(array('HTTP_COOKIE','HTTP_AUTHORIZATION','REDIRECT_HTTP_AUTHORIZATION','HTTP_X_WP_NONCE','PHP_AUTH_USER','PHP_AUTH_PW','REMOTE_USER','HTTP_ORIGIN') as $key) {
            if (($_SERVER[$key]??'')!=='') { return false; }
        }
        $raw=$_SERVER['QUERY_STRING']??''; $uri=$_SERVER['REQUEST_URI']??'';
        if (!is_string($raw) || $raw==='' || strlen($raw)>4096 || !is_string($uri)
            || preg_match('/[\x00-\x20\x7f#;]/',$raw) || preg_match('/%(?![0-9a-f]{2})/i',$raw)) { return false; }
        $parts=explode('?',$uri,2);
        if (count($parts)!==2 || $parts[1]!==$raw
            || !in_array($parts[0],array('/staging/store2/pub-crawl-28','/staging/store2/pub-crawl-28/'),true)) { return false; }
        $keys=array('utm_source','utm_medium','utm_campaign','utm_id','utm_term','utm_content','ad_id','gclid','gbraid','wbraid','fbclid');
        $decoded=array();
        foreach(explode('&',$raw) as $pair) {
            $item=explode('=',$pair,2);$key=$item[0];
            if (count($item)!==2 || !in_array($key,$keys,true) || array_key_exists($key,$decoded)) { return false; }
            $value=urldecode($item[1]);
            if (strlen($value)>1024 || preg_match('/[\x00-\x1f\x7f]/',$value) || preg_match('//u',$value)!==1) { return false; }
            $decoded[$key]=$value;
        }
        $get=function_exists('wp_unslash')?wp_unslash($_GET):$_GET;
        if (!is_array($get)) { return false; }
        ksort($get,SORT_STRING);ksort($decoded,SORT_STRING);
        return $get===$decoded;
    }

    /** Existing browser choices affect presentation only; never grant consent or shared-cache eligibility. */
    public static function product_saved_browser_request_eligible() {
        try {
            if (empty($_COOKIE) || !is_string($_SERVER['HTTP_COOKIE'] ?? null) || $_SERVER['HTTP_COOKIE'] === '') { return false; }
            if (home_url('/') !== 'https://krawlthroughkrakow.com/staging/' || site_url('/') !== 'https://krawlthroughkrakow.com/staging/'
                || !defined('KTK_STOREFRONT_URL') || KTK_STOREFRONT_URL !== 'https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/'
                || (string)get_query_var('ktk_storefront') !== '1' || (string)get_query_var('ktk_storefront_path') !== 'pub-crawl-28'
                || !defined('KTK_FIRST_PARTY_CONSENT') || KTK_FIRST_PARTY_CONSENT !== true
                || !function_exists('ktk_consent_bundle_ready') || ktk_consent_bundle_ready() !== true
                || (function_exists('is_admin') && is_admin()) || (function_exists('is_user_logged_in') && is_user_logged_in())) { return false; }
            foreach (array('DOING_AJAX', 'REST_REQUEST', 'WP_ADMIN') as $flag) {
                if (defined($flag) && constant($flag)) { return false; }
            }
            $file = __DIR__ . '/class-ktk-storefront-saved-browser-context.php';
            if (!is_file($file) || is_link($file) || filesize($file) > 16384 || !hash_equals(self::SAVED_BROWSER_SHA256, hash_file('sha256', $file))) { return false; }
            if (!class_exists('KTK_Storefront_Saved_Browser_Context', false)) { require_once $file; }
            if (!class_exists('KTK_Storefront_Saved_Browser_Context', false)
                || str_replace('\\', '/', (string)(new ReflectionClass('KTK_Storefront_Saved_Browser_Context'))->getFileName()) !== str_replace('\\', '/', (string)realpath($file))) { return false; }
            $get = function_exists('wp_unslash') ? wp_unslash($_GET) : $_GET;
            $cookies = function_exists('wp_unslash') ? wp_unslash($_COOKIE) : $_COOKIE;
            return KTK_Storefront_Saved_Browser_Context::allows($_SERVER, $get, $cookies, $_POST);
        } catch (Throwable $error) { return false; }
    }

    /** Never let an unsupported query populate the clean product's shared cache bucket. */
    public static function product_query_cache_bypass() {
        return home_url('/')==='https://krawlthroughkrakow.com/staging/' && site_url('/')==='https://krawlthroughkrakow.com/staging/'
            && ($_SERVER['HTTP_HOST']??'')==='krawlthroughkrakow.com' && (string)get_query_var('ktk_storefront')==='1'
            && (string)get_query_var('ktk_storefront_path')==='pub-crawl-28'
            && in_array($_SERVER['REQUEST_METHOD']??'',array('GET','HEAD'),true)
            && in_array(parse_url($_SERVER['REQUEST_URI']??'',PHP_URL_PATH),array('/staging/store2/pub-crawl-28','/staging/store2/pub-crawl-28/'),true)
            && (($_SERVER['QUERY_STRING']??'')!=='' || !empty($_GET) || str_contains($_SERVER['REQUEST_URI']??'','?')) && !self::product_attribution_request_eligible();
    }

    public static function product_request_eligible() {
        $path = trim( (string) get_query_var( 'ktk_storefront_path' ), '/' );
        return home_url( '/' ) === 'https://krawlthroughkrakow.com/staging/' && site_url( '/' ) === 'https://krawlthroughkrakow.com/staging/'
            && '1' === (string) get_query_var( 'ktk_storefront' ) && in_array( $path, array( 'pub-crawl-28', 'nye-pub-crawl-32' ), true )
            && in_array( $_SERVER['REQUEST_METHOD'] ?? '', array( 'GET', 'HEAD' ), true ) && empty( $_SERVER['QUERY_STRING'] )
            && in_array( parse_url( $_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH ), array( '/staging/store2/' . $path, '/staging/store2/' . $path . '/' ), true )
            && defined( 'KTK_STOREFRONT_URL' ) && KTK_STOREFRONT_URL === 'https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/'
            && ! ( function_exists( 'is_admin' ) && is_admin() ) && ! ( function_exists( 'is_user_logged_in' ) && is_user_logged_in() );
    }

    /** Reviewed complete cached Pub Crawl only; retain theme reset/customizer and all functional sources. */
    public static function product_theme_styles_head( $html ) {
        try {
            if ( ! is_string( $html ) || strlen( $html ) > 2097152 || ! self::product_presentation_eligible()
                || ( $_SERVER['HTTP_HOST'] ?? '' ) !== 'krawlthroughkrakow.com'
                || ! in_array( ( ( self::product_attribution_request_eligible() || self::product_saved_browser_request_eligible() ) ? parse_url( $_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH ) : ( $_SERVER['REQUEST_URI'] ?? '' ) ), array( '/staging/store2/' . trim( (string) get_query_var( 'ktk_storefront_path' ), '/' ), '/staging/store2/' . trim( (string) get_query_var( 'ktk_storefront_path' ), '/' ) . '/' ), true )
                || ! self::product_fonts_in_head( $html ) || substr_count( $html, '<head>' ) !== 1
                || substr_count( $html, '</head>' ) !== 1 || substr_count( $html, '</body>' ) !== 1
                || substr_count( $html, 'id="ktk-product-consent-font-reuse"' ) !== 1
                || ! function_exists( 'ktk_consent_bundle_ready' ) || ! ktk_consent_bundle_ready() ) { return $html; }
            // A newer client may introduce block/theme-dependent markup. Keep its original head until reviewed.
            $client = dirname( __DIR__ ) . '/assets/storefront.js';
            if ( ! is_file( $client ) || is_link( $client ) || filesize( $client ) !== 281526
                || hash_file( 'sha256', $client ) !== '87a91030acbabd3e5e92f65b14735af6ae127816e9b3fe75574cd419dd24496d' ) { return $html; }
            $known = array(
                'wp-block-library-inline-css' => 'c76f9234817c5139f28bac9eba69557195846475369163956aa72539ae57796c',
                'global-styles-inline-css' => '8e7f80d723d8ad297e46ef4843f796342c0cb54b3885c4058e56c6ad2405756b',
                'divi-dynamic-critical-inline-css' => 'ca00a281612f3be615bd7b8030920f861e82e73cef0b5c4ab722108086ffe455',
            );
            $expected = array_fill_keys( array_keys( $known ), 'STYLE' );
            $expected['ktk-product-consent-font-reuse'] = 'STYLE'; $expected['ktk-storefront-root'] = 'DIV';
            $seen = array_fill_keys( array_keys( $expected ), 0 ); $tags = new WP_HTML_Tag_Processor( $html );
            while ( $tags->next_tag() ) {
                $id = $tags->get_attribute( 'id' );
                if ( ! is_string( $id ) || ! isset( $expected[$id] ) ) { continue; }
                if ( $tags->get_tag() !== $expected[$id] ) { return $html; }
                $seen[$id]++;
            }
            foreach ( $seen as $count ) { if ( $count !== 1 ) { return $html; } }
            $head_start = strpos( $html, '<head>' ); $head_end = strpos( $html, '</head>' ); $remove = array();
            foreach ( $known as $id => $hash ) {
                $pattern = '~<style\b[^>]*\bid="' . preg_quote( $id, '~' ) . '"[^>]*>.*?</style>~is';
                if ( preg_match_all( $pattern, $html, $matches, PREG_OFFSET_CAPTURE ) !== 1 ) { return $html; }
                list( $block, $start ) = $matches[0][0];
                if ( $start < $head_start || $start + strlen( $block ) > $head_end
                    || hash( 'sha256', $block ) !== $hash ) { return $html; }
                $remove[$block] = '';
            }
            // Validate all three actual head elements before one atomic replacement.
            return self::product_original_cover_preload_head( self::product_cover_preload_head( strtr( $html, $remove ) ) );
        } catch ( Throwable $error ) { return $html; }
    }

    /** Match the reviewed NYE picture source; never preload an original plus its AVIF alternative. */
    public static function product_cover_preload_head( $html ) {
        try {
            if ( ! is_string( $html ) || strlen( $html ) > 2097152 || ! self::product_request_eligible()
                || ! in_array( $_SERVER['REQUEST_URI'] ?? '', array( '/staging/store2/nye-pub-crawl-32', '/staging/store2/nye-pub-crawl-32/' ), true )
                || ( $_SERVER['HTTP_HOST'] ?? '' ) !== 'krawlthroughkrakow.com' || ! empty( $_GET ) || ! empty( $_COOKIE )
                || ! function_exists( 'ktk_consent_bundle_ready' ) || ! ktk_consent_bundle_ready()
                || ! self::product_fonts_in_head( $html ) || ! is_callable( array( 'KTK_Storefront_Public_Content', 'responsive_gallery_configuration' ) )
                || substr_count( $html, '<head>' ) !== 1 || substr_count( $html, '</head>' ) !== 1
                || substr_count( $html, '</body>' ) !== 1 || str_contains( $html, 'ktk-nye-cover-preload' ) ) { return $html; }
            foreach ( array( 'QUERY_STRING', 'HTTP_COOKIE', 'HTTP_AUTHORIZATION', 'REDIRECT_HTTP_AUTHORIZATION', 'HTTP_X_WP_NONCE', 'HTTP_ORIGIN' ) as $header ) {
                if ( ( $_SERVER[$header] ?? '' ) !== '' ) { return $html; }
            }
            foreach ( array(
                '/assets/storefront.js' => array( 281526, '87a91030acbabd3e5e92f65b14735af6ae127816e9b3fe75574cd419dd24496d' ),
                '/assets/storefront.css' => array( 87008, '8ba96a4e70fe4d62b73cc40cb48144bf7a611c4bc47f3f7c576cae3105859eef' ),
                '/includes/class-ktk-storefront-public-content.php' => array( 18737, 'c0afbce595e9be42fe5859b845a007250a6c14c213cea76504fe6073f3304e88' ),
            ) as $name => $entry ) {
                $file = dirname( __DIR__ ) . $name;
                if ( ! is_file( $file ) || is_link( $file ) || filesize( $file ) !== $entry[0] || hash_file( 'sha256', $file ) !== $entry[1] ) { return $html; }
            }
            $config = KTK_Storefront_Public_Content::responsive_gallery_configuration();
            if ( ! is_array( $config ) || empty( $config['images'] ) ) { return $html; }
            $cover = array_key_first( $config['images'] ); $image = $config['images'][$cover];
            if ( empty( $image['avifStage'] ) || empty( $image['avif'] ) ) { return $html; }
            $base = KTK_STOREFRONT_URL . 'assets/'; $candidates = array();
            foreach ( $image['avif'] as $variant ) { $candidates[] = $base . $variant['path'] . ' ' . $variant['width'] . 'w'; }
            $srcset = implode( ', ', $candidates ); $sizes = $config['sizes']['stage'];
            $source = '<source type="image/avif" srcset="' . esc_attr( $srcset ) . '" sizes="' . esc_attr( $sizes ) . '">';
            $stage = '<div class="ktk-gallery__stage"><picture style="display:contents">' . $source;
            $charset = '<meta charset="UTF-8">';
            if ( preg_match_all( '~<meta\b[^>]*\bname="viewport"[^>]*>~i', $html, $viewports, PREG_OFFSET_CAPTURE ) !== 1 ) { return $html; }
            list( $viewport, $viewport_start ) = $viewports[0][0];
            $original = '<link rel="preload" data-rocket-preload as="image" href="' . esc_attr( $cover ) . '" fetchpriority="high">';
            if ( substr_count( $html, $stage ) !== 1 || substr_count( $html, $charset ) !== 1 || substr_count( $html, $source ) !== 1 ) { return $html; }
            $head_start = strpos( $html, '<head>' ); $head_end = strpos( $html, '</head>' ); $charset_start = strpos( $html, $charset );
            if ( $charset_start < $head_start || $charset_start + strlen( $charset ) > $head_end || $charset_start >= 1024
                || $viewport_start <= $charset_start || $viewport_start + strlen( $viewport ) > $head_end
                || strpos( $html, $stage ) < $head_end ) { return $html; }
            // Confirm real elements as well as exact byte witnesses; comments/scripts cannot satisfy these counts.
            $seen = array( 'charset' => 0, 'stage' => 0, 'source' => 0, 'cover' => 0, 'root' => 0, 'original' => 0, 'viewport' => 0 );
            $tags = new WP_HTML_Tag_Processor( $html );
            while ( $tags->next_tag() ) {
                $tag = $tags->get_tag();
                if ( 'META' === $tag && $tags->get_attribute( 'charset' ) !== null ) {
                    if ( $tags->get_attribute( 'charset' ) !== 'UTF-8' ) { return $html; } $seen['charset']++;
                }
                if ( 'META' === $tag && $tags->get_attribute( 'name' ) === 'viewport' ) {
                    $content = $tags->get_attribute( 'content' );
                    if ( ! is_string( $content ) || ! preg_match( '~(?:^|,)\s*width=device-width\s*(?:,|$)~', $content ) ) { return $html; }
                    $seen['viewport']++;
                }
                if ( 'DIV' === $tag && $tags->get_attribute( 'class' ) === 'ktk-gallery__stage' ) { $seen['stage']++; }
                if ( 'DIV' === $tag && $tags->get_attribute( 'id' ) === 'ktk-storefront-public-content' ) { $seen['root']++; }
                if ( 'SOURCE' === $tag && $tags->get_attribute( 'type' ) === 'image/avif' && $tags->get_attribute( 'srcset' ) === $srcset && $tags->get_attribute( 'sizes' ) === $sizes ) { $seen['source']++; }
                if ( 'IMG' === $tag && $tags->get_attribute( 'src' ) === $cover ) { $seen['cover']++; }
                if ( 'LINK' === $tag && $tags->get_attribute( 'rel' ) === 'preload' && $tags->get_attribute( 'as' ) === 'image' && $tags->get_attribute( 'href' ) === $cover ) { $seen['original']++; }
            }
            foreach ( array( 'charset', 'stage', 'source', 'cover', 'root', 'viewport' ) as $key ) { if ( $seen[$key] !== 1 ) { return $html; } }
            $original_count = substr_count( $html, $original );
            if ( $original_count !== $seen['original'] || $original_count > 1 ) { return $html; }
            if ( $original_count === 1 && ( strpos( $html, $original ) < $head_start || strpos( $html, $original ) + strlen( $original ) > $head_end ) ) { return $html; }
            $largest = $image['avif'][count( $image['avif'] ) - 1];
            $preload = '<link id="ktk-nye-cover-preload" rel="preload" as="image" type="image/avif" href="' . esc_attr( $base . $largest['path'] ) . '" imagesrcset="' . esc_attr( $srcset ) . '" imagesizes="' . esc_attr( $sizes ) . '" fetchpriority="high">';
            // Declare the unchanged viewport before responsive selection. Charset, consent, body and all other tags stay exact.
            return str_replace( $viewport, $viewport . $preload, str_replace( $original, '', $html ) );
        } catch ( Throwable $error ) { return $html; }
    }

    /** Only the existing original Airport cover, earlier in the validated public head. */
    public static function product_original_cover_preload_head( $html ) {
        try {
            if ( ! is_string( $html ) || strlen( $html ) > 2097152 || ! self::product_presentation_eligible()
                || trim( (string) get_query_var( 'ktk_storefront_path' ), '/' ) !== 'airport-transfer-42'
                || ( $_SERVER['HTTP_COOKIE'] ?? '' ) !== '' || ! empty( $_COOKIE )
                || ! class_exists( 'WP_HTML_Tag_Processor' )
                || substr_count( $html, '<head>' ) !== 1 || substr_count( $html, '</head>' ) !== 1
                || substr_count( $html, '</body>' ) !== 1 || str_contains( $html, 'ktk-original-product-cover-preload' ) ) { return $html; }
            $head_start = strpos( $html, '<head>' ); $head_end = strpos( $html, '</head>' );
            if ( preg_match_all( '~<meta\b[^>]*\bname="viewport"[^>]*>~i', $html, $viewports, PREG_OFFSET_CAPTURE ) !== 1 ) { return $html; }
            list( $viewport, $offset ) = $viewports[0][0];
            if ( $offset <= $head_start || $offset + strlen( $viewport ) > $head_end ) { return $html; }
            $seen = array( 'charset' => 0, 'viewport' => 0, 'fallback' => 0, 'root' => 0, 'stage' => 0, 'cover' => 0, 'preload' => 0 );
            $cover = ''; $after_stage = false; $tags = new WP_HTML_Tag_Processor( $html );
            while ( $tags->next_tag() ) {
                $tag = $tags->get_tag();
                if ( 'META' === $tag && $tags->get_attribute( 'charset' ) !== null ) {
                    if ( strtolower( (string) $tags->get_attribute( 'charset' ) ) !== 'utf-8' ) { return $html; }
                    $seen['charset']++;
                }
                if ( 'META' === $tag && strtolower( (string) $tags->get_attribute( 'name' ) ) === 'viewport' ) {
                    if ( ! preg_match( '~(?:^|,)\s*width=device-width\s*(?:,|$)~', (string) $tags->get_attribute( 'content' ) ) ) { return $html; }
                    $seen['viewport']++;
                }
                if ( 'DIV' === $tag && $tags->get_attribute( 'id' ) === 'ktk-storefront-public-content' ) { $seen['fallback']++; }
                if ( 'DIV' === $tag && $tags->get_attribute( 'id' ) === 'ktk-storefront-root' ) { $seen['root']++; }
                if ( $after_stage ) {
                    if ( 'IMG' !== $tag || $tags->get_attribute( 'srcset' ) !== null || $tags->get_attribute( 'sizes' ) !== null
                        || $tags->get_attribute( 'fetchpriority' ) !== 'high' || $tags->get_attribute( 'data-no-lazy' ) !== '1' ) { return $html; }
                    $cover = $tags->get_attribute( 'src' ); $parts = is_string( $cover ) ? parse_url( $cover ) : false;
                    if ( ! is_array( $parts ) || ( $parts['scheme'] ?? '' ) !== 'https'
                        || ( $parts['host'] ?? '' ) !== 'media.krawlthroughkrakow.com'
                        || array_intersect( array_keys( $parts ), array( 'user', 'pass', 'port', 'query', 'fragment' ) )
                        || ! preg_match( '~^/products/42/[A-Za-z0-9._-]+\.(?:webp|jpg|jpeg|png|avif)$~Di', $parts['path'] ?? '' ) ) { return $html; }
                    $seen['cover']++; $after_stage = false;
                }
                if ( 'DIV' === $tag && $tags->get_attribute( 'class' ) === 'ktk-gallery__stage' ) { $seen['stage']++; $after_stage = true; }
            }
            foreach ( array( 'charset', 'viewport', 'fallback', 'root', 'stage', 'cover' ) as $key ) { if ( $seen[$key] !== 1 ) { return $html; } }
            if ( $after_stage ) { return $html; }
            $tags = new WP_HTML_Tag_Processor( $html );
            while ( $tags->next_tag( 'LINK' ) ) {
                if ( $tags->get_attribute( 'rel' ) === 'preload' && $tags->get_attribute( 'as' ) === 'image' && $tags->get_attribute( 'href' ) === $cover ) { $seen['preload']++; }
            }
            $original = '<link rel="preload" data-rocket-preload as="image" href="' . esc_attr( $cover ) . '" fetchpriority="high">';
            if ( $seen['preload'] > 1 || substr_count( $html, $original ) !== $seen['preload'] ) { return $html; }
            if ( $seen['preload'] === 1 && ( strpos( $html, $original ) < $head_start || strpos( $html, $original ) + strlen( $original ) > $head_end ) ) { return $html; }
            $preload = '<link id="ktk-original-product-cover-preload" rel="preload" as="image" href="' . esc_attr( $cover ) . '" fetchpriority="high">';
            return str_replace( $viewport, $viewport . $preload, str_replace( $original, '', $html ) );
        } catch ( Throwable $error ) { return $html; }
    }

    /** Original faces, outlines and combined character coverage; source-bound delivery. */
    private static function product_font_data() {
        if ( ! self::product_presentation_eligible() || null === self::templates() ) { return null; }
        $root = dirname( __DIR__ ); $css_file = $root . '/assets/storefront.css';
        if ( ! is_file( $css_file ) || is_link( $css_file ) || filesize( $css_file ) > 131072
            || hash_file( 'sha256', $css_file ) !== '8ba96a4e70fe4d62b73cc40cb48144bf7a611c4bc47f3f7c576cae3105859eef' ) { return null; }
        $css = file_get_contents( $css_file );
        $fonts = array( 'montserrat' => array( 'storefront-montserrat-latin.woff2', '06b16db7a969135d48d38c49183be7fb88d4452e2a3011957c7851941f4e4879' ),
            'oswald' => array( 'storefront-oswald-latin.woff2', '571f3457dab507b6f2ce5394d593ca015251b69fea81ab7a546bd2368e9fc3ed' ) );
        $preloads = array(); $sources = array(); $urls = array(); $oswald_core = '';
        preg_match_all( '~@font-face\{[^{}]*\}~', $css, $matches );
        foreach ( $fonts as $name => $entry ) {
            list( $file, $hash ) = $entry; $path = $root . '/assets/' . $file;
            if ( ! is_file( $path ) || is_link( $path ) || filesize( $path ) > 65536 || hash_file( 'sha256', $path ) !== $hash ) { return null; }
            $source = 'url(./' . $file . ') format("woff2")'; $selected = array_values( array_filter( $matches[0], static function ( $face ) use ( $source ) { return str_contains( $face, $source ); } ) );
            if ( count( $selected ) !== 1 || substr_count( $selected[0], $source ) !== 1 ) { return null; }
            $url = KTK_STOREFRONT_URL . 'assets/' . $file; $data = 'data:font/woff2;base64,' . base64_encode( file_get_contents( $path ) );
            // Only the source-proved Pub Crawl face; missing/changed data retains the full original.
            if ( 'oswald' === $name ) {
                $core = $root . '/assets/storefront-oswald-core.woff2';
                if ( is_file( $core ) && ! is_link( $core ) && filesize( $core ) === 14492
                    && hash_file( 'sha256', $core ) === '75b3c290042903699655c00422c0cf43044c45f8e2a606c61393a82087918ac7' ) {
                    $data = 'data:font/woff2;base64,' . base64_encode( file_get_contents( $core ) );
                    $face = preg_replace( '/unicode-range:[^}]+/', 'unicode-range:U+0020,U+0021,U+0022,U+0023,U+0024,U+0025,U+0026,U+0027,U+0028,U+0029,U+002A,U+002B,U+002C,U+002D,U+002E,U+002F,U+0030,U+0031,U+0032,U+0033,U+0034,U+0035,U+0036,U+0037,U+0038,U+0039,U+003A,U+003B,U+003C,U+003D,U+003E,U+003F,U+0040,U+0041,U+0042,U+0043,U+0044,U+0045,U+0046,U+0047,U+0048,U+0049,U+004A,U+004B,U+004C,U+004D,U+004E,U+004F,U+0050,U+0051,U+0052,U+0053,U+0054,U+0055,U+0056,U+0057,U+0058,U+0059,U+005A,U+005B,U+005C,U+005D,U+005E,U+005F,U+0060,U+0061,U+0062,U+0063,U+0064,U+0065,U+0066,U+0067,U+0068,U+0069,U+006A,U+006B,U+006C,U+006D,U+006E,U+006F,U+0070,U+0071,U+0072,U+0073,U+0074,U+0075,U+0076,U+0077,U+0078,U+0079,U+007A,U+007B,U+007C,U+007D,U+007E,U+00A0,U+00A3,U+00A9,U+00AE,U+00B0,U+00D7,U+2013,U+2014,U+2018,U+2019,U+201A,U+201C,U+201D,U+201E,U+2022,U+2026,U+2032,U+2033,U+20AC,U+2122,U+2212,U+2215', $selected[0] );
                    $oswald_core = str_replace( $source, 'url(' . $data . ') format("woff2"),url(' . $url . ') format("woff2")', $face );
                }
            }
            $old = '<link rel="preload" href="' . esc_url( $url ) . '" as="font" type="font/woff2" crossorigin>';
            // Keep early decoding while registering each range only once.
            $preloads[$old] = '<link id="ktk-product-' . $name . '-preload" rel="preload" href="' . $data . '" as="font" type="font/woff2" crossorigin>';
            $sources['url(' . $url . ') format("woff2")'] = 'oswald' === $name && '' !== $oswald_core
                ? 'url(' . $url . ') format("woff2")'
                : 'url(' . $data . ') format("woff2"),url(' . $url . ') format("woff2")';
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
        $inline .= $oswald_core;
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
        if ( ! is_string( $html ) || ! self::product_presentation_eligible() || ! class_exists( 'WP_HTML_Tag_Processor' ) || ! function_exists( 'get_body_class' ) ) { return $html; }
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
