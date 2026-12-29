<?php
/** Plugin Name: KTK Code-managed Content Pages */
if (!defined('ABSPATH')) { exit; }

const KTK_PAGES_GOOGLE_SITE_VERIFICATION = 'aZAgHxuJ9wBKSsHJyo7THEz_9K1ruYqIpJm1YyO9lUA';
const KTK_PAGES_GTM_ID = 'GTM-PHXGRZ';
const KTK_PAGES_GOOGLE_ADS_ID = 'AW-956184209';
const KTK_PAGES_CLARITY_ID = 'z9d5iuilvn';
const KTK_PAGES_IUBENDA_WIDGET_ID = '92c90d2a-9d50-4f09-9c21-bcb72ccc2897';

function ktk_pages_is_staging() {
    return '/staging' === rtrim((string) parse_url(home_url('/'), PHP_URL_PATH), '/');
}
function ktk_pages_is_production_enabled() {
    if (!defined('KTK_CODE_PAGES_PRODUCTION_ENABLED') || true !== KTK_CODE_PAGES_PRODUCTION_ENABLED) { return false; }
    $home = parse_url(home_url('/'));
    if ('https' !== ($home['scheme'] ?? '') || 'krawlthroughkrakow.com' !== ($home['host'] ?? '') || !empty($home['port']) || '' !== rtrim($home['path'] ?? '', '/')) { return false; }
    return isset($_SERVER['HTTP_HOST']) ? 'krawlthroughkrakow.com' === strtolower($_SERVER['HTTP_HOST']) : 'cli' === PHP_SAPI;
}
function ktk_pages_environment_enabled() {
    return ktk_pages_is_staging() || ktk_pages_is_production_enabled();
}
// The partners page is native to this site, outside the imported WordPress inventory.
function ktk_pages_route_entry($route) {
    if ('/city-partners/' === $route && is_file(__DIR__ . '/ktk-code-pages-assets/city-partners.php')) {
        return array('key' => 'city-partners', 'file' => 'city-partners.php');
    }
    return ktk_pages_registry()['routes'][$route] ?? null;
}
function ktk_pages_route_redirect($route) {
    if ('/city-partners' === $route && ktk_pages_route_entry('/city-partners/')) {
        return array('target' => '/city-partners/', 'status' => 301);
    }
    return ktk_pages_registry()['redirects'][$route] ?? null;
}
function ktk_pages_shortcode_is_replica_page() {
    if (!ktk_pages_environment_enabled() || is_feed() || is_embed()) { return false; }
    $route = ktk_pages_request_route();
    if (!ktk_pages_route_entry($route)) { return false; }
    if (ktk_pages_is_staging()) { return true; }
    $page = ktk_pages_definition($route);
    return is_array($page['production_seo'] ?? null) && ($page['production_seo']['source_url'] ?? '') === home_url($route);
}
function ktk_pages_request_route() {
    $path = (string) parse_url(isset($_SERVER['REQUEST_URI']) ? $_SERVER['REQUEST_URI'] : '', PHP_URL_PATH);
    if (ktk_pages_is_staging()) { return str_starts_with($path, '/staging/') ? substr($path, strlen('/staging')) : ''; }
    return ktk_pages_is_production_enabled() && str_starts_with($path, '/') ? $path : '';
}
function ktk_pages_page_policy($page) {
    if (ktk_pages_is_staging()) {
        return array('robots' => array(array('name' => 'robots', 'content' => 'noindex, nofollow')),
            'x_robots_tag' => 'noindex, nofollow', 'canonical' => array(home_url($page['route'] ?? '/about-us/how-to-join/')));
    }
    return $page['production_seo'];
}
function ktk_pages_registry() {
    static $registry;
    if (null !== $registry) { return $registry; }
    $file = __DIR__ . '/ktk-code-pages-assets/registry.php';
    $data = is_file($file) ? require $file : null;
    if (is_array($data) && (!empty($data['complete']) || defined('KTK_PAGES_PREVIEW'))) {
        $registry = $data;
    } else {
        $registry = array('routes' => array('/about-us/how-to-join/' => array('key' => 'how-to-join', 'file' => 'how-to-join.php')), 'redirects' => array());
    }
    return $registry;
}
function ktk_pages_asset($file) {
    $path = __DIR__ . '/ktk-code-pages-assets/' . $file;
    return content_url('/mu-plugins/ktk-code-pages-assets/' . $file)
        . '?v=' . (is_file($path) ? substr(hash_file('sha256', $path), 0, 12) : '1');
}
const KTK_NYE_INFORMATION_FONT_MANIFEST_SHA256 = 'dbc66ea45f08469a5d94d3373a09f2594c304299fef1a55e19dc29518d4f09a5';
/** Reuse the complete original400 faces only with the reviewed NYE sources. */
function ktk_pages_nye_information_font_bundle($root) {
    $file = $root . 'nye-information-fonts.json';
    if (!is_file($file) || is_link($file) || !hash_equals(KTK_NYE_INFORMATION_FONT_MANIFEST_SHA256, hash_file('sha256', $file))) { return null; }
    $bundle = json_decode(file_get_contents($file), true);
    if (!is_array($bundle) || ($bundle['key'] ?? '') !== 'new-years-eve' || ($bundle['route'] ?? '') !== '/new-years-eve/' ||
        !is_array($bundle['sources'] ?? null) || count($bundle['sources']) !== 10 ||
        !preg_match('~^styles/how-to-join-passion-400-[a-f0-9]{12}\.css$~D', $bundle['stylesheet']['file'] ?? '')) { return null; }
    $inputs = $bundle['sources']; $inputs[$bundle['stylesheet']['file']] = $bundle['stylesheet']['sha256'];
    foreach ($inputs as $name => $hash) {
        if (!is_string($name) || !preg_match('~^(?:(?:pages|content|shells|styles)/[a-zA-Z0-9._-]+|runtime\.css|runtime\.js|variable-fonts\.php|font-resilience\.css|nye-inline-styles\.php)$~D', $name) ||
            !is_string($hash) || !preg_match('/^[a-f0-9]{64}$/D', $hash) || !is_file($root . $name) ||
            is_link($root . $name) || !hash_equals($hash, hash_file('sha256', $root . $name))) { return null; }
    }
    return $bundle;
}
function ktk_pages_nye_information_font_stylesheet($page) {
    $original = 'font-resilience.css';
    if (!is_array($page) || ($page['key'] ?? '') !== 'new-years-eve' || ($page['route'] ?? '') !== '/new-years-eve/' ||
        ($page['main_file'] ?? '') !== 'content/new-years-eve.html' || ($page['shell_file'] ?? '') !== 'shells/f87ff4d309c3432c9df8.html' ||
        ($page['css'] ?? '') !== 'styles/d1aa0e502d5f595b87ca.css' ||
        !in_array($_SERVER['REQUEST_METHOD'] ?? '', array('GET', 'HEAD'), true) || !empty($_GET) || !empty($_COOKIE) ||
        !empty($_SERVER['QUERY_STRING']) || !empty($_SERVER['HTTP_AUTHORIZATION']) || !empty($_SERVER['HTTP_X_WP_NONCE']) ||
        (function_exists('is_admin') && is_admin()) || (function_exists('is_user_logged_in') && is_user_logged_in())) { return $original; }
    $bundle = ktk_pages_nye_information_font_bundle(__DIR__ . '/ktk-code-pages-assets/');
    if (!is_array($bundle) || home_url('/') !== $bundle['home'] || site_url('/') !== $bundle['home'] ||
        strtolower($_SERVER['HTTP_HOST'] ?? '') !== 'krawlthroughkrakow.com') { return $original; }
    $path = rtrim((string) parse_url($bundle['home'], PHP_URL_PATH), '/') . '/new-years-eve';
    if (!in_array($_SERVER['REQUEST_URI'] ?? '', array($path, $path . '/'), true)) { return $original; }
    return $bundle['stylesheet']['file'];
}
function ktk_pages_nye_information_inline_font_css($page, $original) {
    $name = ktk_pages_nye_information_font_stylesheet($page);
    if ($name === 'font-resilience.css' || !is_string($original) ||
        !hash_equals('f201564800c2ef0f7d1ef85ac353573e36a29f43971b76a84b4c5fcaa30af662', hash('sha256', $original))) { return $original; }
    $css = file_get_contents(__DIR__ . '/ktk-code-pages-assets/' . $name);
    if (!is_string($css) || stripos($css, '</style') !== false ||
        !hash_equals('bb49e67cc03b83995f74fa6a9393adaa00e12733721d92e46ae5522167588439', hash('sha256', $css))) { return $original; }
    return $css;
}
const KTK_HOW_TO_JOIN_FONT_MANIFEST_SHA256 = '84c8bf762157729982842f471bbf13639c3afd79dafcbfc68683a27ce03636a9';
/** Complete original400 faces only for the reviewed page; every unknown source keeps the full CSS. */
function ktk_pages_how_to_join_font_bundle($root) {
    $file = $root . 'how-to-join-fonts.json';
    if (!is_file($file) || is_link($file) || !hash_equals(KTK_HOW_TO_JOIN_FONT_MANIFEST_SHA256, hash_file('sha256', $file))) { return null; }
    $bundle = json_decode(file_get_contents($file), true);
    if (!is_array($bundle) || !is_array($bundle['sources'] ?? null) || count($bundle['sources']) !== 8 ||
        !preg_match('~^styles/how-to-join-passion-400-[a-f0-9]{12}\.css$~D', $bundle['stylesheet']['file'] ?? '')) { return null; }
    $inputs = $bundle['sources']; $inputs[$bundle['stylesheet']['file']] = $bundle['stylesheet']['sha256'];
    foreach ($inputs as $name => $hash) {
        if (!is_string($hash) || !preg_match('/^[a-f0-9]{64}$/D', $hash) || !is_file($root . $name) ||
            is_link($root . $name) || !hash_equals($hash, hash_file('sha256', $root . $name))) { return null; }
    }
    return $bundle;
}
function ktk_pages_font_resilience_stylesheet($page) {
    if (is_array($page) && ($page['key'] ?? '') === 'new-years-eve' && function_exists('ktk_pages_nye_information_font_stylesheet')) { return ktk_pages_nye_information_font_stylesheet($page); }
    $original = 'font-resilience.css';
    if (!is_array($page) || ($page['key'] ?? '') !== 'how-to-join' || ($page['route'] ?? '') !== '/about-us/how-to-join/' ||
        !in_array($_SERVER['REQUEST_METHOD'] ?? '', array('GET', 'HEAD'), true) || !empty($_GET) || !empty($_COOKIE) ||
        !empty($_SERVER['QUERY_STRING']) || !empty($_SERVER['HTTP_AUTHORIZATION']) || !empty($_SERVER['HTTP_X_WP_NONCE']) ||
        (function_exists('is_admin') && is_admin()) || (function_exists('is_user_logged_in') && is_user_logged_in())) { return $original; }
    $bundle = ktk_pages_how_to_join_font_bundle(__DIR__ . '/ktk-code-pages-assets/');
    if (!is_array($bundle) || home_url('/') !== $bundle['home'] || site_url('/') !== $bundle['home'] ||
        strtolower($_SERVER['HTTP_HOST'] ?? '') !== 'krawlthroughkrakow.com') { return $original; }
    $path = rtrim((string) parse_url($bundle['home'], PHP_URL_PATH), '/') . '/about-us/how-to-join';
    if (!in_array($_SERVER['REQUEST_URI'] ?? '', array($path, $path . '/'), true)) { return $original; }
    return $bundle['stylesheet']['file'];
}
function ktk_pages_font_preload_html($page, $asset_base) {
    if (!isset($page['css']) || !ktk_pages_variable_fonts_enabled($page['css'])) { return ''; }
    $html = '';
    foreach (array('../ktk-homepage-assets/montserrat-variable-latin.woff2') as $font) {
        $html .= '<link rel="preload" as="font" type="font/woff2" crossorigin="anonymous" href="' . esc_url($asset_base . $font) . '">' . "\n";
    }
    return $html;
}

/** How to Join only: run the unchanged owner navigation after its complete header. */
function ktk_pages_how_to_join_navigation_body($body, $page) {
    if (!is_string($body) || !is_array($page) || ($page['key'] ?? '') !== 'how-to-join' ||
        ($page['route'] ?? '') !== '/about-us/how-to-join/' || ($page['main_file'] ?? '') !== 'content/how-to-join.html' ||
        ($page['shell_file'] ?? '') !== 'shells/80927ded8bef48a8392e.html' || ($page['css'] ?? '') !== 'styles/697861746ed85378a991.css' ||
        home_url('/') !== 'https://krawlthroughkrakow.com/staging/' || site_url('/') !== 'https://krawlthroughkrakow.com/staging/' ||
        !in_array($_SERVER['REQUEST_METHOD'] ?? '', array('GET', 'HEAD'), true) ||
        !in_array($_SERVER['REQUEST_URI'] ?? '', array('/staging/about-us/how-to-join/', '/staging/about-us/how-to-join'), true) ||
        !empty($_GET) || !empty($_SERVER['QUERY_STRING']) ||
        (function_exists('is_admin') && is_admin()) || (function_exists('is_user_logged_in') && is_user_logged_in()) ||
        str_contains($body, 'id="ktk-how-to-join-early-navigation"')) { return $body; }
    $root = __DIR__ . '/ktk-code-pages-assets/';
    $inputs = array('runtime.js' => '55fb53639bccccb926795164c2db72d6be04390dbf5c0d5a45633f776bc309ae','content/how-to-join.html' => '748924786579779c701cb374c05983588662c4812a241579e551d43554c1300b','shells/80927ded8bef48a8392e.html' => '80927ded8bef48a8392e434c1f4b2c630d8680feadc21f5165b679baa2c500a5','styles/697861746ed85378a991.css' => '697861746ed85378a99177a3d74808cc159366ea2b1e09954a6e9224196082cc');
    foreach ($inputs as $name => $hash) {
        $file = $root . $name;
        if (!is_file($file) || is_link($file) || !hash_equals($hash, hash_file('sha256', $file))) { return $body; }
    }
    $runtime = file_get_contents($root . 'runtime.js');
    $begin = '/* BEGIN owner progressive navigation */'; $finish = '/* END owner progressive navigation */';
    if (!is_string($runtime) || substr_count($runtime, $begin) !== 1 || substr_count($runtime, $finish) !== 1) { return $body; }
    $start = strpos($runtime, $begin) + strlen($begin); $end = strpos($runtime, $finish);
    if ($end <= $start) { return $body; }
    $navigation = substr($runtime, $start, $end - $start);
    $deferred = "if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initialize,{once:true});else initialize();";
    if (substr_count($navigation, $deferred) !== 1 || stripos($navigation, '</script') !== false) { return $body; }
    $navigation = str_replace($deferred, 'initialize();', $navigation);
    // Measure the initial layout early. Keep original event-handler ordering
    // after the normal runtime has installed its base menu listeners.
    $listener_marker = '  // The old ArrowDown handler selected the first item even when it was hidden.';
    $update_marker = '  update();';
    if (substr_count($navigation, $listener_marker) !== 1 || substr_count($navigation, $update_marker) !== 1) { return $body; }
    $binding_start = strpos($navigation, $listener_marker); $binding_end = strpos($navigation, $update_marker, $binding_start);
    if ($binding_end === false || $binding_end <= $binding_start) { return $body; }
    $bindings = substr($navigation, $binding_start, $binding_end - $binding_start);
    $bind = "  function bindAfterRuntime(){\n" . $bindings . "   update();\n  }\n" .
        "  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bindAfterRuntime,{once:true});else bindAfterRuntime();\n";
    $navigation = substr($navigation, 0, $binding_start) . $bind . substr($navigation, $binding_end);

    if (substr_count($body, '<header id="main-header"') !== 1 || substr_count($body, 'id="et-top-navigation"') !== 1 ||
        substr_count($body, 'id="top-menu"') !== 1 || substr_count($body, 'id="mobile_menu"') !== 1) { return $body; }
    $header = strpos($body, '<header id="main-header"'); $end = strpos($body, '</header>', $header);
    if ($end === false) { return $body; }
    $at = $end + strlen('</header>');
    $script = '<script id="ktk-how-to-join-early-navigation" nowprocket data-cfasync="false">' . $navigation . '</script>';
    return substr($body, 0, $at) . $script . substr($body, $at);
}

/** Slow first visits keep their visible fallback instead of moving text on font arrival. */
function ktk_pages_nye_stable_variable_font_html($html, $page, $active) {
    if (true !== $active || ($page['key'] ?? '') !== 'new-years-eve' || !is_string($html) ||
        !str_starts_with($html, '<style id="ktk-content-variable-fonts">') ||
        substr_count($html, '</style>') !== 1 || substr_count($html, 'font-display: swap;') !== 54) { return $html; }
    return str_replace('font-display: swap;', 'font-display: optional;', $html);
}

/** Source-bound initial NYE styles; complete captured CSS and no-JS files remain available. */
function ktk_pages_nye_inline_style_html($page, $asset_base) {
    if (($page['key'] ?? '') !== 'new-years-eve') { return ''; }
    $root = __DIR__ . '/ktk-code-pages-assets/';
    $file = $root . 'nye-inline-styles.php';
    if (!is_file($file) || is_link($file)) { return ''; }
    $bundle = require $file;
    if (!is_array($bundle) || ($bundle['mode'] ?? '') !== 'critical-v3' || ($bundle['stylesheet'] ?? '') !== ($page['css'] ?? null) ||
        !is_string($bundle['css'] ?? null) || !is_array($bundle['sources'] ?? null) || stripos($bundle['css'], '</style') !== false ||
        !is_string($bundle['navigation'] ?? null) || stripos($bundle['navigation'], '</script') !== false ||
        !is_string($bundle['font_css'] ?? null) || stripos($bundle['font_css'], '</style') !== false ||
        !is_string($bundle['captured_fonts_css'] ?? null) || stripos($bundle['captured_fonts_css'], '</style') !== false ||
        !is_array($bundle['deferred_stylesheet'] ?? null) || ($bundle['deferred_stylesheet']['fontFaces'] ?? null) !== 108 || ($bundle['deferred_stylesheet']['optionalFontFaces'] ?? null) !== 90 ||
        !is_string($bundle['deferred_stylesheet']['file'] ?? null) || !preg_match('~^styles/nye-deferred-[a-f0-9]{20}\.css$~D', $bundle['deferred_stylesheet']['file']) ||
        !is_string($bundle['deferred_stylesheet']['sha256'] ?? null) || !preg_match('~^[a-f0-9]{64}$~D', $bundle['deferred_stylesheet']['sha256']) ||
        !is_string($bundle['icon_css'] ?? null) || stripos($bundle['icon_css'], '</style') !== false ||
        !is_array($bundle['icon_sources'] ?? null) || array_keys($bundle['icon_sources']) !== array('parity/e5109a227107-modules.woff', 'parity/4ec95df48507-modules.ttf', 'etmodules-full.woff2', 'nye-icons-critical-ede90f4fd58c.woff2') ||
        array_keys($bundle['sources'] ?? array()) !== array($page['css'], 'font-resilience.css', 'runtime.css')) { return ''; }
    $deferred = $bundle['deferred_stylesheet'];
    if ($deferred['file'] !== 'styles/nye-deferred-' . substr($deferred['sha256'], 0, 20) . '.css' ||
        !is_file($root . $deferred['file']) || is_link($root . $deferred['file']) || !hash_equals($deferred['sha256'], hash_file('sha256', $root . $deferred['file']))) { return ''; }
    foreach (array('content/new-years-eve.html' => 'body_sha256', 'runtime.js' => 'runtime_sha256') as $name => $field) {
        if (!is_string($bundle[$field] ?? null) || !is_file($root . $name) || !hash_equals($bundle[$field], hash_file('sha256', $root . $name))) { return ''; }
    }
    foreach ($bundle['sources'] as $name => $hash) {
        if (!is_file($root . $name) || is_link($root . $name) || !hash_equals($hash, hash_file('sha256', $root . $name))) { return ''; }
    }
    foreach ($bundle['icon_sources'] as $name => $hash) {
        $font = __DIR__ . '/ktk-homepage-assets/' . $name;
        if (!is_file($font) || is_link($font) || !hash_equals($hash, hash_file('sha256', $font))) { return ''; }
    }
    $html = '<link rel="preload" as="font" type="font/woff2" crossorigin="anonymous" href="' . esc_url($asset_base . '../ktk-homepage-assets/nye-icons-critical-ede90f4fd58c.woff2') . '">';
    foreach (array($deferred['file'] => 'full', 'runtime.css' => 'runtime') as $name => $label) {
        $hash = 'full' === $label ? $deferred['sha256'] : $bundle['sources'][$name];
        $html .= '<link rel="stylesheet" data-ktk-nye-' . $label . '-style="" data-ktk-style-href="' . esc_url($asset_base . $name . '?v=' . substr($hash, 0, 12)) . '">';
    }
    $html .= '<script id="ktk-nye-complete-styles" nowprocket data-cfasync="false">(function(w,d){function load(){var links=d.querySelectorAll("link[data-ktk-style-href]");for(var i=0;i<links.length;i++){var link=links[i];if(!link.hasAttribute("href"))link.href=link.getAttribute("data-ktk-style-href");}}function start(){if(typeof w.requestAnimationFrame==="function")w.requestAnimationFrame(function(){w.requestAnimationFrame(load);});else load();}if(d.readyState==="loading")d.addEventListener("DOMContentLoaded",start,{once:true});else start();})(window,document);</script>';
    $html .= '<noscript>';
    foreach ($bundle['sources'] as $name => $hash) { $html .= '<link rel="stylesheet" href="' . esc_url($asset_base . $name . '?v=' . substr($hash, 0, 12)) . '">'; }
    $html .= '</noscript><style id="ktk-nye-captured-fonts">' . str_replace('__KTK_PAGE_ASSETS__', esc_url($asset_base), $bundle['captured_fonts_css']) . '</style>';
    $html .= '<style id="ktk-nye-display-fonts">' . str_replace('__KTK_PAGE_ASSETS__', esc_url($asset_base), ktk_pages_nye_information_inline_font_css($page, $bundle['font_css'])) . '</style>';
    $html .= '<script id="ktk-nye-prime-font" nowprocket data-cfasync="false">(function(){try{var f=document.fonts;if(f&&typeof f.load==="function"){var p=f.load(\'400 48px "Passion One"\',"Krakow New Years Eve Party 2026 / 2027");if(p&&typeof p.catch==="function")p.catch(function(){});}}catch(e){}})();</script>';
    return $html . '<style id="ktk-nye-inline-styles">' . str_replace('__KTK_PAGE_ASSETS__', esc_url($asset_base), $bundle['css']) . '</style>';
}

/** Use the homepage's existing small, identical glyphs before the complete icon fallback. */
function ktk_pages_nye_critical_icon_html($page, $asset_base) {
    if (!ktk_pages_nye_inline_style_html($page, '/')) { return ''; }
    $bundle = require __DIR__ . '/ktk-code-pages-assets/nye-inline-styles.php';
    return '<style id="ktk-nye-critical-icons">' . str_replace('__KTK_HOME_FONT_ASSETS__', esc_url($asset_base), $bundle['icon_css']) . '</style>';
}

/** Run the existing progressive navigation once, as soon as its complete header is parsed. */
function ktk_pages_nye_bootstrap_body($body, $page) {
    if (!ktk_pages_nye_inline_style_html($page, '/')) { return $body; }
    $start = strpos($body, '<header id="main-header"');
    $end = false === $start ? false : strpos($body, '</header>', $start);
    if (false === $end) { return $body; }
    $bundle = require __DIR__ . '/ktk-code-pages-assets/nye-inline-styles.php';
    $position = $end + strlen('</header>');
    return substr($body, 0, $position) . '<script id="ktk-nye-early-navigation">' . $bundle['navigation'] . '</script>' . substr($body, $position);
}

/** This page's above-the-fold photograph; AVIF-only hints avoid duplicate fallback downloads. */
function ktk_pages_image_preload_html($page) {
    if (($page['key'] ?? '') !== 'new-years-eve') { return ''; }
    $html = '';
    foreach (array(
        array('(max-width: 480px)', 'media/nye-fireworks-phone-824-d54967326841.avif'),
        array('(min-width: 481px) and (max-width: 767px)', 'media/nye-fireworks-1280-3632854b95c9.avif'),
        array('(min-width: 768px)', 'media/nye-fireworks-1916-55e692e95c6a.avif'),
    ) as $image) {
        $file = __DIR__ . '/ktk-code-pages-assets/' . $image[1];
        if (!is_file($file) || is_link($file)) { return ''; }
        $html .= '<link rel="preload" as="image" type="image/avif" fetchpriority="high" media="' . esc_attr($image[0]) . '" href="' . esc_url(content_url('/mu-plugins/ktk-code-pages-assets/' . $image[1])) . '">' . "\n";
    }
    return $html;
}

/** Remove only this route's exact blocking consent-CSS request, after consent classification. */
function ktk_pages_nye_inline_consent_css($html) {
    if (!is_string($html) || strlen($html) > 2097152 ||
        preg_match_all('~<body\b[^>]*\bdata-ktk-page="new-years-eve"[^>]*>~i', $html) !== 1 ||
        substr_count($html, 'id="ktk-consent-bootstrap"') !== 1 ||
        str_contains($html, 'id="ktk-nye-consent-styles"')) { return $html; }
    $file = __DIR__ . '/ktk-consent-assets/consent.css';
    $hash = 'f4d8445ebc135d17f2d387b6ceb2719927fa3107e04627e538c79dbcb9dd4191';
    if (!is_file($file) || is_link($file) || filesize($file) !== 6361 || !hash_equals($hash, hash_file('sha256', $file))) { return $html; }
    $link = '<link rel="stylesheet" href="' . esc_url(content_url('/mu-plugins/ktk-consent-assets/consent.css?v=' . substr($hash, 0, 12))) . '">';
    if (substr_count($html, $link) !== 1) { return $html; }
    $css = file_get_contents($file);
    $font = 'url("../ktk-homepage-assets/montserrat-variable-latin.woff2")';
    if (!is_string($css) || stripos($css, '</style') !== false || substr_count($css, 'url(') !== 1 || substr_count($css, $font) !== 1) { return $html; }
    $css = str_replace($font, 'url("' . esc_url(content_url('/mu-plugins/ktk-homepage-assets/montserrat-variable-latin.woff2')) . '")', $css);
    return str_replace($link, '<style id="ktk-nye-consent-styles" data-source-sha256="' . $hash . '">' . $css . '</style>', $html);
}

// The consent buffer starts at -10000. This earlier outer buffer sees its completed
// response, changes no script or choice, and falls back to the original CSS link.
add_action('muplugins_loaded', static function () {
    if (!function_exists('ktk_consent_enabled') || !ktk_consent_enabled() ||
        home_url('/') !== 'https://krawlthroughkrakow.com/staging/' ||
        ($_SERVER['HTTP_HOST'] ?? '') !== 'krawlthroughkrakow.com' ||
        !in_array($_SERVER['REQUEST_METHOD'] ?? '', array('GET', 'HEAD'), true) ||
        parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH) !== '/staging/new-years-eve/') { return; }
    ob_start('ktk_pages_nye_inline_consent_css');
}, -10001);

function ktk_pages_definition($route = null) {
    $route = null === $route ? ktk_pages_request_route() : $route;
    $entry = ktk_pages_route_entry($route);
    if (!$entry || !preg_match('#^(?:pages/)?[a-z0-9-]+\.php$#D', $entry['file'])) { return null; }
    return require __DIR__ . '/ktk-code-pages-assets/' . $entry['file'];
}
function ktk_pages_event_promotion_expired($page, $timestamp = null) {
    if (null !== $timestamp && !is_int($timestamp)) { throw new InvalidArgumentException('An explicit epoch timestamp is required.'); }
    return in_array($page['key'] ?? '', array('new-years-eve', 'post-new-years-eve-in-krakow'), true) && isset($page['event_promotion']['ends_at'])
        && (null === $timestamp ? time() : $timestamp) >= $page['event_promotion']['ends_at'];
}
function ktk_pages_event_page_state($page, $timestamp = null) {
    if (!ktk_pages_event_promotion_expired($page, $timestamp) || !isset($page['event_promotion']['expired_head'])) { return $page; }
    $head = $page['event_promotion']['expired_head'];
    foreach (array('description', 'metadata', 'schema') as $field) { $page[$field] = $head[$field]; }
    return $page;
}
function ktk_pages_event_promotion_body($html, $page, $timestamp = null) {
    if (!ktk_pages_event_promotion_expired($page, $timestamp)) { return $html; }
    $replacements = $page['event_promotion']['replacements'];
    foreach ($replacements as $pair) {
        if (!is_array($pair) || count($pair) !== 2 || !is_string($pair[0]) || !is_string($pair[1]) || '' === $pair[0]
            || 1 !== substr_count($html, $pair[0]) + substr_count($html, $pair[1])) { throw new RuntimeException('NYE promotion source no longer matches its reviewed state.'); }
    }
    $html = str_replace(array_column($replacements, 0), array_column($replacements, 1), $html);
    return str_replace('data-ktk-promotion-state="current"', 'data-ktk-promotion-state="expired"', $html);
}
function ktk_pages_static_body() {
    $page = ktk_pages_definition();
    if (!$page) { return ''; }
    if (isset($page['html'])) { $html = $page['html']; }
    else {
        $base = __DIR__ . '/ktk-code-pages-assets/';
        if (!preg_match('#^shells/[a-f0-9]{20}\.html$#D', $page['shell_file']) || !preg_match('#^content/[a-z0-9-]+\.html$#D', $page['main_file'])) { return ''; }
        $html = str_replace('__KTK_PAGE_MAIN_CONTENT__', file_get_contents($base . $page['main_file']), file_get_contents($base . $page['shell_file']));
    }
    $html = ktk_pages_event_promotion_body($html, $page);
    $html = ktk_pages_prepare_forms($html, $page);
    return str_replace(array('__KTK_PAGE_ASSETS__', '__KTK_HOME_URL__'), array(
        esc_url(content_url('/mu-plugins/ktk-code-pages-assets/')), esc_url(home_url('/')),
    ), $html);
}
require_once __DIR__ . '/ktk-code-pages-assets/integrations.php';
require_once __DIR__ . '/ktk-code-pages-assets/forms.php';
require_once __DIR__ . '/ktk-code-pages-assets/nojs-navigation.php';
require_once __DIR__ . '/ktk-code-pages-assets/variable-fonts.php';
require_once __DIR__ . '/ktk-code-pages-assets/icon-fonts.php';
require_once __DIR__ . '/ktk-homepage-assets/tag-loading.php';

function ktk_pages_staging_brunch_alias($request_uri) {
    if ('https://krawlthroughkrakow.com/staging/' !== home_url('/')
        || 'https://krawlthroughkrakow.com/staging/' !== site_url('/')
        || (isset($_SERVER['HTTP_HOST']) && 'krawlthroughkrakow.com' !== strtolower($_SERVER['HTTP_HOST']))
        || !in_array($_SERVER['REQUEST_METHOD'] ?? 'GET', array('GET','HEAD'), true)
        || preg_match('/[\x00-\x20\x7f]/', $request_uri)
        || '/staging/store/Bottomless-Brunch-p661114244' !== parse_url($request_uri, PHP_URL_PATH)) { return null; }
    $query = (string) parse_url($request_uri, PHP_URL_QUERY);
    return home_url('/store2/bottomless-brunch-29/') . ('' !== $query ? '?' . $query : '') . '#book';
}

/** Load the small enhancement only on pages with existing consent-withheld embeds. */
function ktk_pages_embed_preview_assets($page, $base) {
    $root = __DIR__ . '/ktk-code-pages-assets/';
    $body = $page['html'] ?? '';
    if (isset($page['main_file']) && preg_match('~^content/[a-z0-9-]+\.html$~D', $page['main_file']) && is_file($root . $page['main_file'])) {
        $body = file_get_contents($root . $page['main_file']);
    }
    if (!is_string($body) || !preg_match('~<iframe\b[^>]*\bdata-ktk-(?:embed|map)-src=~i', $body) ||
        !is_file($root . 'embed-previews.js') || !is_file($root . 'embed-previews.css')) { return ''; }
    $css = file_get_contents($root . 'embed-previews.css');
    if (!is_string($css) || str_contains(strtolower($css), '</style')) { return ''; }
    $src = rtrim($base, '/') . '/embed-previews.js?v=' . substr(hash_file('sha256', $root . 'embed-previews.js'), 0, 12);
    return '<style id="ktk-embed-preview-styles">' . $css . '</style><script id="ktk-embed-preview-script" src="' . esc_url($src) . '" data-cfasync="false" data-nowprocket defer></script>';
}

add_action('template_redirect', function () {
    $legacy_brunch = ktk_pages_staging_brunch_alias($_SERVER['REQUEST_URI'] ?? '');
    if (null !== $legacy_brunch) { wp_safe_redirect($legacy_brunch, 301, 'KTK Approved Staging Alias'); exit; }
    if (ktk_pages_environment_enabled() && !is_feed() && !is_embed()) {
        $redirect = ktk_pages_route_redirect(ktk_pages_request_route());
        if ($redirect) {
            if (!preg_match('#^/(?!/)(?!store(?:2)?(?:/|$))#', $redirect['target']) && '/' !== $redirect['target']) { return; }
            $destination = home_url($redirect['target']);
            $query = (string) parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_QUERY);
            if ('' !== $query) { $destination .= '?' . $query; }
            wp_safe_redirect($destination, $redirect['status'], 'KTK Code-managed Pages'); exit;
        }
    }
    if (!ktk_pages_shortcode_is_replica_page()) { return; }
    status_header(200);
    $page = ktk_pages_event_page_state(ktk_pages_definition());
    $policy = ktk_pages_page_policy($page);
    if (!empty($policy['x_robots_tag'])) { header('X-Robots-Tag: ' . str_replace(array("\r", "\n"), '', $policy['x_robots_tag']), true); }
    $url = home_url($page['route'] ?? '/about-us/how-to-join/');
    $css = $page['css'] ?? 'how-to-join.css';
    $extra = str_replace('https://krawlthroughkrakow.com/', esc_url(home_url('/')), $page['metadata'] ?? '');
    ?>
<!doctype html>
<html <?php language_attributes(); ?>>
<head>
    <meta charset="<?php bloginfo('charset'); ?>">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <title><?php echo esc_html($page['title']); ?></title>
    <?php if ('' !== $page['description']) { ?><meta name="description" content="<?php echo esc_attr($page['description']); ?>"><?php } ?>
    <?php foreach ($policy['robots'] as $robot) { ?><meta name="<?php echo esc_attr($robot['name']); ?>" content="<?php echo esc_attr($robot['content']); ?>"><?php } ?>
    <?php foreach ($policy['canonical'] as $canonical) { ?><link rel="canonical" href="<?php echo esc_url($canonical); ?>"><?php } ?>
    <?php if (!$extra && ktk_pages_is_staging()) { ?><meta property="og:type" content="website">
    <meta property="og:title" content="<?php echo esc_attr($page['title']); ?>">
    <meta property="og:description" content="<?php echo esc_attr($page['description']); ?>">
    <meta property="og:url" content="<?php echo esc_url($url); ?>"><?php } else { echo $extra; } ?>
    <?php foreach (($page['schema'] ?? array()) as $schema) { ?><script type="application/ld+json"<?php if ('new-years-eve' === ($page['key'] ?? '')) { ?> data-ktk-event-schema=""<?php } ?>><?php echo str_replace('https://krawlthroughkrakow.com/', home_url('/'), wp_json_encode($schema, JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP)); ?></script><?php } ?>
    <?php echo ktk_pages_image_preload_html($page); ?>
    <?php echo ktk_pages_font_preload_html($page, content_url('/mu-plugins/ktk-code-pages-assets/')); ?>
    <?php $nye_styles = ktk_pages_nye_inline_style_html($page, content_url('/mu-plugins/ktk-code-pages-assets/')); if ($nye_styles) { echo $nye_styles; } else { ?>
    <link rel="stylesheet" href="<?php echo esc_url(ktk_pages_asset($css)); ?>">
    <link rel="stylesheet" href="<?php echo esc_url(ktk_pages_asset(ktk_pages_font_resilience_stylesheet($page))); ?>">
    <link rel="stylesheet" href="<?php echo esc_url(ktk_pages_asset('runtime.css')); ?>">
    <?php } ?>
    <?php echo ktk_pages_nye_stable_variable_font_html(ktk_pages_variable_font_html($css, content_url('/mu-plugins/ktk-homepage-assets/')), $page, '' !== $nye_styles); ?>
    <?php echo ktk_pages_icon_font_html($css, content_url('/mu-plugins/ktk-homepage-assets/'), content_url('/mu-plugins/ktk-code-pages-assets/')); ?>
    <?php echo ktk_pages_nye_critical_icon_html($page, content_url('/mu-plugins/ktk-homepage-assets/')); ?>
    <?php echo ktk_homepage_effective_head_html(ktk_pages_required_head_html(ktk_pages_captured_head())); ?>
    <?php echo ktk_pages_embed_preview_assets($page, content_url('/mu-plugins/ktk-code-pages-assets/')); ?>
<?php if ('city-partners' === ($page['key'] ?? '')) { ?>
    <link rel="stylesheet" href="<?php echo esc_url(ktk_pages_asset('styles/city-partners.css')); ?>">
<?php } ?>
<?php if (in_array($page['key'] ?? '', array('post-best-pub-crawls-in-europe', 'city-partners'), true)) { ?>
    <script data-cfasync="false" data-nowprocket defer src="<?php echo esc_url(ktk_pages_asset('next-round.js')); ?>"></script>
<?php } ?>
</head>
<body class="<?php echo esc_attr($page['body_class']); ?> ktk-code-page" data-ktk-page="<?php echo esc_attr($page['key'] ?? 'how-to-join'); ?>" data-ktk-form-token-url="<?php echo esc_url(admin_url('admin-ajax.php')); ?>">
    <a class="ktk-parity-skip-link" href="#main-content">Skip to content</a>
    <?php echo ktk_pages_required_body_open_html(); ?>
    <?php echo ktk_pages_how_to_join_navigation_body(ktk_pages_nye_bootstrap_body(ktk_pages_nojs_navigation_body(ktk_pages_static_body(), home_url('/')), $page), $page); ?>
    <script src="<?php echo esc_url(ktk_pages_asset('runtime.js')); ?>" defer></script>
    <?php echo ktk_pages_captured_footer(); ?>
</body>
</html>
    <?php exit;
}, -20);
