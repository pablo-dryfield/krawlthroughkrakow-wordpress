<?php
/** Keep the existing responsive NYE cover hint when the product has hydrated markup. */
if (!defined('ABSPATH')) { exit; }
function ktk_nye_hydration_cover_hint() {
    static $emitted = false;
    if ($emitted) { return; }
    try {
        if (home_url('/') !== 'https://krawlthroughkrakow.com/staging/' || site_url('/') !== 'https://krawlthroughkrakow.com/staging/'
            || !defined('KTK_STOREFRONT_URL') || KTK_STOREFRONT_URL !== 'https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/'
            || ($_SERVER['HTTP_HOST'] ?? '') !== 'krawlthroughkrakow.com'
            || !in_array($_SERVER['REQUEST_METHOD'] ?? '', array('GET', 'HEAD'), true)
            || !in_array($_SERVER['REQUEST_URI'] ?? '', array('/staging/store2/nye-pub-crawl-32', '/staging/store2/nye-pub-crawl-32/'), true)
            || (string)get_query_var('ktk_storefront') !== '1' || (string)get_query_var('ktk_storefront_path') !== 'nye-pub-crawl-32'
            || !empty($_GET) || !empty($_POST) || !empty($_COOKIE)
            || (function_exists('is_admin') && is_admin()) || (function_exists('is_user_logged_in') && is_user_logged_in())
            || !class_exists('KTK_Storefront') || !is_callable(array('KTK_Storefront', 'product_hydration_html'))) { return; }
        foreach (array('QUERY_STRING', 'HTTP_COOKIE', 'HTTP_AUTHORIZATION', 'REDIRECT_HTTP_AUTHORIZATION', 'HTTP_X_WP_NONCE', 'PHP_AUTH_USER', 'PHP_AUTH_PW', 'REMOTE_USER', 'HTTP_ORIGIN') as $key) {
            if (($_SERVER[$key] ?? '') !== '') { return; }
        }
        // Use the same current public data and the exact source-bound renderer
        // as the body; unsupported/past-event/changed-dependency states emit no hint.
        $data = KTK_Storefront::public_html_data();
        if (!is_array($data) || ($data['product']['id'] ?? null) !== 32 || ($data['product']['slug'] ?? '') !== 'nye-pub-crawl-32'
            || !is_array(KTK_Storefront::product_hydration_html($data))) { return; }
        $content = KTK_Storefront_Public_Content::resolve($data['product']);
        $cover = $content['gallery'][0] ?? null;
        $config = KTK_Storefront_Public_Content::responsive_gallery_configuration();
        $image = is_string($cover) ? ($config['images'][$cover] ?? null) : null;
        if (!is_array($image) || empty($image['avifStage']) || empty($image['avif']) || !is_string($config['sizes']['stage'] ?? null)) { return; }
        $base = KTK_STOREFRONT_URL . 'assets/'; $candidates = array();
        foreach ($image['avif'] as $variant) {
            if (!is_string($variant['path'] ?? null) || !preg_match('~^product-images/nye-32-[0-9]{2}-[0-9]+-[a-f0-9]{12}\.avif$~D', $variant['path'])
                || !is_int($variant['width'] ?? null) || $variant['width'] < 1) { return; }
            $candidates[] = $base . $variant['path'] . ' ' . $variant['width'] . 'w';
        }
        $last = $image['avif'][count($image['avif']) - 1];
        echo '<link id="ktk-nye-cover-preload" rel="preload" as="image" type="image/avif" href="' . esc_attr($base . $last['path'])
            . '" imagesrcset="' . esc_attr(implode(', ', $candidates)) . '" imagesizes="' . esc_attr($config['sizes']['stage']) . '" fetchpriority="high">';
        $emitted = true;
    } catch (Throwable $error) { /* The complete original product fallback remains. */ }
}
if (function_exists('add_action')) { add_action('wp_head', 'ktk_nye_hydration_cover_hint', 2); }
