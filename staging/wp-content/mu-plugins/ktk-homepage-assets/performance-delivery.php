<?php
/** Staging homepage presentation only. Unknown requests/sources keep the original head. */
if ( ! defined( 'ABSPATH' ) ) { exit; }

function ktk_homepage_performance_public_query($uri,$query,$parameters,$path) {
    if (!is_string($uri)||!is_string($query)||!is_array($parameters)||!is_string($path)||strlen($uri)>8192||strlen($query)>4096||str_contains($query,';')||preg_match('/[\x00-\x20\x7f]/',$uri)) { return false; }
    $parts=parse_url($uri);
    if (!is_array($parts)||array_diff(array_keys($parts),array('path','query'))||($parts['path']??null)!==$path||($parts['query']??'')!==$query) { return false; }
    if ($query==='') { return $parameters===array(); }
    $allowed=array('utm_source','utm_medium','utm_campaign','utm_id','utm_term','utm_content','ad_id','gclid','gbraid','wbraid','fbclid','_gl');$keys=array();$pairs=explode('&',$query);
    if(count($pairs)>32) { return false; }
    foreach($pairs as$pair) {
        if($pair==='') { return false; }
        $fields=explode('=',$pair,2);$key=urldecode($fields[0]);$value=urldecode($fields[1]??'');
        if(!in_array($key,$allowed,true)||strlen($value)>2048||preg_match('/[\x00-\x1f\x7f]/',$value)) { return false; }
        $keys[$key]=true;
    }
    if(count($keys)!==count($parameters)) { return false; }
    // WordPress may add slashes to GET values. Only check their bounded type;
    // never normalize, compare, set or remove a value used by the existing SDKs.
    foreach($parameters as$key=>$value) {
        if(!isset($keys[$key])||!is_string($value)||strlen($value)>4096) { return false; }
    }
    return true;
}

function ktk_homepage_performance_data() {
    try {
        if ( ! function_exists( 'site_url' ) || home_url( '/' ) !== 'https://krawlthroughkrakow.com/staging/'
            || site_url( '/' ) !== 'https://krawlthroughkrakow.com/staging/'
            || ( $_SERVER['HTTP_HOST'] ?? '' ) !== 'krawlthroughkrakow.com'
            || ! in_array( $_SERVER['REQUEST_METHOD'] ?? '', array( 'GET', 'HEAD' ), true )
            || ! ktk_homepage_performance_public_query( $_SERVER['REQUEST_URI'] ?? '', $_SERVER['QUERY_STRING'] ?? '', $_GET, '/staging/' )
            || ( function_exists( 'is_admin' ) && is_admin() )
            || ( function_exists( 'is_user_logged_in' ) && is_user_logged_in() )
            || ! function_exists( 'ktk_consent_bundle_ready' ) || true !== ktk_consent_bundle_ready() ) { return null; }
        foreach ( array( 'HTTP_AUTHORIZATION', 'REDIRECT_HTTP_AUTHORIZATION', 'HTTP_X_WP_NONCE', 'HTTP_ORIGIN' ) as $header ) {
            if ( ( $_SERVER[$header] ?? '' ) !== '' ) { return null; }
        }
        $file = __DIR__ . '/performance-manifest.json';
        if ( ! is_file( $file ) || is_link( $file ) || filesize( $file ) > 524288
            || hash_file( 'sha256', $file ) !== 'edcab266f64ce575f8b5fabda0945de767c7d8674cc99f3d0bae7edae6d1190c' ) { return null; }
        $data = json_decode( file_get_contents( $file ), true, 512, JSON_THROW_ON_ERROR );
        if ( ! is_array( $data ) || ( $data['version'] ?? null ) !== 1
            || count( $data['inputs'] ?? array() ) !== 24 || count( $data['members'] ?? array() ) !== 5
            || array_keys( $data['styles'] ?? array() ) !== array( 'font-resilience.css', 'consent.css' ) ) { return null; }
        $groups = array( array( $data['inputs'], dirname( __DIR__ ) . '/' ), array( $data['members'], __DIR__ . '/' ) );
        foreach ( $groups as $group ) {
            foreach ( $group[0] as $name => $entry ) {
                if ( ! is_string( $name ) || ! preg_match( '~^(?:ktk-(?:homepage|consent)-assets/(?:parity/)?)?[a-z0-9.-]+$~D', $name )
                    || ! is_array( $entry ) || ! is_int( $entry['bytes'] ?? null ) || $entry['bytes'] < 1
                    || ! is_string( $entry['sha256'] ?? null ) || ! preg_match( '/^[a-f0-9]{64}$/D', $entry['sha256'] ) ) { return null; }
                $path = $group[1] . $name;
                if ( ! is_file( $path ) || is_link( $path ) || filesize( $path ) !== $entry['bytes']
                    || hash_file( 'sha256', $path ) !== $entry['sha256'] ) { return null; }
            }
        }
        foreach ( $data['styles'] as $css ) {
            if ( ! is_string( $css ) || preg_match( '~</?style\b|<script\b~i', $css ) ) { return null; }
        }
        return $data;
    } catch ( Throwable $error ) { return null; }
}

function ktk_homepage_performance_remove_unused_rocket($html) {
    if (!is_string($html) || strlen($html)>2097152 || !class_exists('WP_HTML_Tag_Processor')) { return $html; }
    try {
        $expected=array(
            '0ca0aaec4a64bcd622b5f574ef94b2d9def1de744610f12ed2061041f37c32d0'=>147,
            '2490b83483c4952aa91c2aa5dcafd6c2c365e89d25e86718b7740596d3c4c236'=>1783,
            '6156175bcaecbf8cbb5d237bdf10ba5d7631f25a2c1d3b7805c2c183f1b2222c'=>3364,
            'cd345ad4f3282403bcab8712a9a04fd17253111379d84580e24afd2e93e41d42'=>154,
        );
        if (!preg_match_all('~<script\b[^>]*>[\s\S]*?</script\s*>~i',$html,$matches) || count($matches[0])>100) { return $html; }
        $tags=new WP_HTML_Tag_Processor($html);$script_count=0;
        while ($tags->next_tag()) {
            if ('SCRIPT'===$tags->get_tag()) { $script_count++; }
            if ('TEMPLATE'===$tags->get_tag()) { return $html; }
            foreach (array('data-lazy-src','data-lazy-srcset','data-lazy-sizes','data-bg','data-bgset','data-bg-multi','data-bg-multi-hidpi','data-bg-hidpi','data-rocket-lazy-bg','data-poster') as $attribute) {
                if (null!==$tags->get_attribute($attribute)) { return $html; }
            }
            $class=$tags->get_attribute('class');
            if (is_string($class) && preg_match('/(?:^|\s)rocket-lazyload(?:\s|$)/',$class)) { return $html; }
        }
        // A commented/inert or malformed script match must never authorize removal.
        if ($script_count!==count($matches[0])) { return $html; }
        $remove=array();$seen=array();
        foreach ($matches[0] as $script) {
            $hash=hash('sha256',$script);
            if (isset($expected[$hash]) && strlen($script)===$expected[$hash]) {
                if (isset($seen[$hash]) || substr_count($html,$script)!==1) { return $html; }
                $seen[$hash]=true;$remove[]=$script;
            } elseif (preg_match('~lazyLoadOptions|rocket_lazyload_css|rocket_pairs|/lazyload/~i',$script)) { return $html; }
        }
        if (count($seen)!==4) { return $html; }
        return str_replace($remove,'',$html);
    } catch (Throwable $error) { return $html; }
}

function ktk_homepage_performance_document( $html ) {
    try {
        $data = ktk_homepage_performance_data();
        if ( null === $data || ! is_string( $html ) || strlen( $html ) > 2097152 || ! class_exists( 'WP_HTML_Tag_Processor' )
            || substr_count( $html, '<head>' ) !== 1 || substr_count( $html, '</head>' ) !== 1
            || substr_count( $html, '</body>' ) !== 1 || substr_count( $html, 'id="ktk-consent-bootstrap"' ) !== 1
            || str_contains( $html, 'id="ktk-consent-recovery"' ) || str_contains( $html, 'id="ktk-homepage-parity-inline"' ) ) { return $html; }
        $base = content_url( '/mu-plugins/' );
        if ( $base !== 'https://krawlthroughkrakow.com/staging/wp-content/mu-plugins/' ) { return $html; }
        $head_start = strpos( $html, '<head>' ); $head_end = strpos( $html, '</head>' );
        $sources = array();
        foreach ( array( 'parity.css', 'font-resilience.css', 'parity-runtime.css', 'hero.css' ) as $name ) {
            $sources[$name] = ktk_homepage_asset( $name );
        }
        $sources['consent.css'] = $base . 'ktk-consent-assets/consent.css?v=' . substr( $data['inputs']['ktk-consent-assets/consent.css']['sha256'], 0, 12 );
        $originals = array();
        foreach ( $sources as $name => $url ) {
            $tag = '<link rel="stylesheet" href="' . esc_url( $url ) . '">';
            if ( substr_count( $html, $tag ) !== 1 || strpos( $html, $tag ) < $head_start || strpos( $html, $tag ) + strlen( $tag ) > $head_end ) { return $html; }
            $originals[$name] = $tag;
        }
        $tags = new WP_HTML_Tag_Processor( $html ); $seen = array_fill_keys( array_values( $sources ), 0 );
        $bootstrap_count = 0; $script_count = 0; $viewport_count = 0;
        while ( $tags->next_tag() ) {
            $tag_name = $tags->get_tag(); $url = $tags->get_attribute( 'href' );
            if ( 'LINK' === $tag_name && is_string( $url ) && isset( $seen[$url] ) ) {
                if ( $tags->get_attribute( 'rel' ) !== 'stylesheet' ) { return $html; } $seen[$url]++;
            }
            if ( 'SCRIPT' === $tag_name && $tags->get_attribute( 'id' ) === 'ktk-consent-bootstrap' ) { $bootstrap_count++; }
            if ( 'SCRIPT' === $tag_name && $tags->get_attribute( 'src' ) === ktk_homepage_asset( 'parity.js' ) ) { $script_count++; }
            if ( 'META' === $tag_name && $tags->get_attribute( 'name' ) === 'viewport' ) { $viewport_count++; }
        }
        foreach ( $seen as $count ) { if ( $count !== 1 ) { return $html; } }
        if ( $bootstrap_count !== 1 || $script_count !== 1 || $viewport_count !== 1 ) { return $html; }
        $script = '<script src="' . esc_url( ktk_homepage_asset( 'parity.js' ) ) . '" defer></script>';
        if ( substr_count( $html, $script ) !== 1 || strpos( $html, $script ) < $head_end ) { return $html; }
        if ( preg_match_all( '~<meta\b[^>]*\bname="viewport"[^>]*>~i', $html, $viewport ) !== 1 ) { return $html; }
        $viewport = $viewport[0][0];
        if ( strpos( $html, $viewport ) < $head_start || strpos( $html, $viewport ) + strlen( $viewport ) > $head_end ) { return $html; }
        $style = static function ( $name, $id ) use ( $data, $base ) {
            return '<style id="' . $id . '" data-no-minify="1" data-no-optimize="1" nowprocket>'
                . str_replace( '__KTK_MU_BASE__', $base, $data['styles'][$name] ) . '</style>' . "\n";
        };
        // Keep large complete sheets external and parallel with HTML/image discovery.
        // The rejected full-inline trial grew the document and slowed mobile LCP.
        $sheet = static function ( $name ) {
            $minified = substr( $name, 0, -4 ) . '.min.css';
            return '<link rel="stylesheet" href="' . esc_url( ktk_homepage_asset( $minified ) ) . '">' . "\n";
        };
        // No change to consent scripts, options or provider calls.
        $font_preload = '';
        foreach ( array( 'homepage-icons-critical-2418ec749d4d.woff2', 'social-icons-homepage.woff2' ) as $font ) {
            // Exact CSS URLs: no second query-versioned font response or glyph/display change.
            $font_preload .= '<link rel="preload" as="font" type="font/woff2" crossorigin href="' . esc_url( $base . 'ktk-homepage-assets/' . $font ) . '">' . "\n";
        }
        $replace = array(
            $originals['parity.css'] => $sheet( 'parity.css' ),
            // Both complete ranges of the used face are immediately available.
            // Unused weights retain exact external declarations under the same family.
            $originals['font-resilience.css'] => $style( 'font-resilience.css', 'ktk-homepage-font-inline' ),
            $originals['parity-runtime.css'] => $sheet( 'parity-runtime.css' ),
            $originals['hero.css'] => $sheet( 'hero.css' ),
            $originals['consent.css'] => $style( 'consent.css', 'ktk-homepage-consent-inline' ),
            $script => '<script src="' . esc_url( ktk_homepage_asset( 'parity.min.js' ) ) . '" defer></script>',
            $viewport => $viewport . $font_preload,
        );
        // Validate the complete cohort before one atomic edit. Every other document byte remains.
        return ktk_homepage_performance_remove_unused_rocket( strtr( $html, $replace ) );
    } catch ( Throwable $error ) { return $html; }
}

// Outside the existing consent buffer: this sees its final unchanged scripts/options.
add_action( 'muplugins_loaded', static function () {
    if ( null !== ktk_homepage_performance_data() ) { ob_start( 'ktk_homepage_performance_document' ); }
}, -10001 );
