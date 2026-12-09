<?php
/** Plugin Name: KTK NYE Exact Consent Styles */
if (!defined('ABSPATH')) { exit; }

/** Deliver the complete original styles at their original cascade position. */
function ktk_nye_consent_styles_head($html) {
    try {
        if (!is_string($html) || strlen($html) > 2097152 ||
            home_url('/') !== 'https://krawlthroughkrakow.com/staging/' ||
            site_url('/') !== 'https://krawlthroughkrakow.com/staging/' ||
            ($_SERVER['HTTP_HOST'] ?? '') !== 'krawlthroughkrakow.com' ||
            (string) get_query_var('ktk_storefront_path') !== 'nye-pub-crawl-32' ||
            !defined('WP_PLUGIN_DIR') || !class_exists('KTK_Storefront_Catalog_View', false) ||
            !is_callable(array('KTK_Storefront_Catalog_View', 'product_request_eligible')) ||
            !KTK_Storefront_Catalog_View::product_request_eligible() ||
            !function_exists('ktk_consent_bundle_ready') || !ktk_consent_bundle_ready() ||
            !class_exists('WP_HTML_Tag_Processor') || !empty($_GET) || !empty($_POST) || !empty($_COOKIE)) { return $html; }
        foreach (array('QUERY_STRING','HTTP_COOKIE','HTTP_AUTHORIZATION','REDIRECT_HTTP_AUTHORIZATION','HTTP_X_WP_NONCE','HTTP_ORIGIN') as $header) {
            if (($_SERVER[$header] ?? '') !== '') { return $html; }
        }
        $classFile = WP_PLUGIN_DIR . '/ktk-storefront/includes/class-ktk-storefront-catalog-view.php';
        $cssFile = __DIR__ . '/ktk-consent-assets/consent.css';
        if (!is_file($classFile) || is_link($classFile) || !is_readable($classFile) ||
            !hash_equals('150008af4410a3d0e8fbcb6b39b79ace9fec057c5be6bb1caef81ae874edde45', hash_file('sha256', $classFile)) ||
            !is_file($cssFile) || is_link($cssFile) || !is_readable($cssFile) || filesize($cssFile) !== 6361 ||
            !hash_equals('f4d8445ebc135d17f2d387b6ceb2719927fa3107e04627e538c79dbcb9dd4191', hash_file('sha256', $cssFile))) { return $html; }
        $class = new ReflectionClass('KTK_Storefront_Catalog_View');
        if (realpath($class->getFileName()) !== realpath($classFile)) { return $html; }
        $url = home_url('/') . 'wp-content/mu-plugins/ktk-consent-assets/consent.css?v=f4d8445ebc13';
        $link = '<link rel="stylesheet" href="' . $url . '">';
        if (substr_count($html, '<head>') !== 1 || substr_count($html, '</head>') !== 1 ||
            substr_count($html, '</body>') !== 1 || substr_count($html, $link) !== 1 ||
            str_contains($html, 'ktk-nye-product-consent-styles')) { return $html; }
        $start = strpos($html, $link);
        if ($start < strpos($html, '<head>') || $start + strlen($link) > strpos($html, '</head>')) { return $html; }
        $seen = 0; $tags = new WP_HTML_Tag_Processor($html);
        while ($tags->next_tag()) {
            if ($tags->get_attribute('href') !== $url) { continue; }
            if ($tags->get_tag() !== 'LINK' || $tags->get_attribute('rel') !== 'stylesheet') { return $html; }
            $seen++;
        }
        if ($seen !== 1) { return $html; }
        $css = file_get_contents($cssFile);
        // Absolute equivalent of the sole relative URL: inline CSS resolves from the document.
        $relative = 'url("../ktk-homepage-assets/montserrat-variable-latin.woff2")';
        if (substr_count($css, $relative) !== 1) { return $html; }
        $css = str_replace($relative, 'url("' . home_url('/') . 'wp-content/mu-plugins/ktk-homepage-assets/montserrat-variable-latin.woff2")', $css);
        $style = '<style id="ktk-nye-product-consent-styles" data-no-minify="1" data-no-optimize="1" nowprocket>' . $css . '</style>';
        return str_replace($link, $style, $html);
    } catch (Throwable $error) { return $html; }
}
// Start outside the original -10000 consent buffer. Its complete unchanged
// transformation must finish before this presentation-only response pass.
add_action('muplugins_loaded', static function () {
    $path = parse_url(home_url('/store2/nye-pub-crawl-32/'), PHP_URL_PATH);
    if (is_string($path) && in_array($_SERVER['REQUEST_URI'] ?? '', array($path, rtrim($path, '/')), true)) {
        ob_start('ktk_nye_consent_styles_head');
    }
}, -10001);
