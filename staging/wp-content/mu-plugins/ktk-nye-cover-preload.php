<?php
/** Plugin Name: KTK NYE Responsive Cover Preload */
if (!defined('ABSPATH')) { exit; }

/** Keep the existing cover resolver independent of obsolete optional theme-style witnesses. */
function ktk_nye_independent_cover_preload($html) {
    try {
        if (!is_string($html) || strlen($html) > 2097152 ||
            home_url('/') !== 'https://krawlthroughkrakow.com/staging/' ||
            site_url('/') !== 'https://krawlthroughkrakow.com/staging/' ||
            (string) get_query_var('ktk_storefront_path') !== 'nye-pub-crawl-32' ||
            !defined('WP_PLUGIN_DIR') || !class_exists('KTK_Storefront_Catalog_View', false) ||
            !is_callable(array('KTK_Storefront_Catalog_View', 'product_cover_preload_head'))) { return $html; }
        $file = WP_PLUGIN_DIR . '/ktk-storefront/includes/class-ktk-storefront-catalog-view.php';
        if (!is_file($file) || is_link($file) || !is_readable($file) ||
            !hash_equals('150008af4410a3d0e8fbcb6b39b79ace9fec057c5be6bb1caef81ae874edde45', hash_file('sha256', $file))) { return $html; }
        $class = new ReflectionClass('KTK_Storefront_Catalog_View');
        if (realpath($class->getFileName()) !== realpath($file)) { return $html; }
        // The unchanged resolver retains its complete request, consent, parser,
        // asset, real-element and exact-markup guards, including private fallbacks.
        $result = KTK_Storefront_Catalog_View::product_cover_preload_head($html);
        if ($result === $html) { return $result; }
        $charset = '<meta charset="UTF-8">';
        if (preg_match_all('~<meta\b[^>]*\bname="viewport"[^>]*>~i', $result, $viewports) !== 1 ||
            preg_match_all('~<link id="ktk-nye-cover-preload"[^>]*>~', $result, $hints) !== 1) { return $html; }
        $pair = $viewports[0][0] . $hints[0][0];
        if (substr_count($result, $pair) !== 1 || substr_count($result, $charset) !== 1) { return $html; }
        // Same viewport and responsive hint, before the existing large inline head.
        // The delegated resolver already validated these real elements and the charset.
        return str_replace($charset, $charset . $pair, str_replace($pair, '', $result));
    } catch (Throwable $error) { return $html; }
}
// Run outside the original -10000 consent buffer, after its complete transform.
// First-party image discovery precedes the unchanged optional provider startup.
add_action('muplugins_loaded', static function () {
    $path = parse_url(home_url('/store2/nye-pub-crawl-32/'), PHP_URL_PATH);
    if (is_string($path) && in_array($_SERVER['REQUEST_URI'] ?? '', array($path, rtrim($path, '/')), true)) {
        ob_start('ktk_nye_independent_cover_preload');
    }
}, -10001);
