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
        return KTK_Storefront_Catalog_View::product_cover_preload_head($html);
    } catch (Throwable $error) { return $html; }
}
// Register after the normal theme/plugin head setup so the complete native
// response, including Rocket's original preload, reaches the existing resolver.
add_action('wp_head', static function () {
    if ((string) get_query_var('ktk_storefront_path') === 'nye-pub-crawl-32') {
        add_filter('rocket_buffer', 'ktk_nye_independent_cover_preload', PHP_INT_MAX);
    }
}, PHP_INT_MAX);
