<?php
/**
 * Plugin Name: KTK public navigation journey
 * Description: Observe public navigation with the existing Measurement choice and cart queue.
 */

defined('ABSPATH') || exit;

final class KTK_Navigation_Journey {
    public static function eligible() {
        if (($_SERVER['HTTP_HOST'] ?? '') !== 'krawlthroughkrakow.com'
            || !in_array($_SERVER['REQUEST_METHOD'] ?? '', array('GET', 'HEAD'), true)
            || !empty($_SERVER['HTTP_AUTHORIZATION']) || !empty($_SERVER['REDIRECT_HTTP_AUTHORIZATION'])
            || !empty($_SERVER['PHP_AUTH_USER']) || !empty($_SERVER['HTTP_X_WP_NONCE'])
            || (function_exists('is_admin') && is_admin())
            || (defined('WP_ADMIN') && WP_ADMIN) || (defined('REST_REQUEST') && REST_REQUEST)
            || array_intersect(array('preview', 'preview_id', 'preview_nonce', 'et_fb', '_wpnonce', 'rest_route'), array_keys($_GET))) { return false; }
        foreach (array_keys($_COOKIE) as $cookie) {
            if (preg_match('~^(?:wordpress_(?:logged_in_|sec_)|wp-postpass_)~', (string) $cookie)) { return false; }
        }
        $home = home_url('/');
        if (!in_array($home, array('https://krawlthroughkrakow.com/', 'https://krawlthroughkrakow.com/staging/'), true)) { return false; }
        $path = parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH);
        $base = parse_url($home, PHP_URL_PATH);
        if (!is_string($path) || !str_starts_with($path, $base)) { return false; }
        $relative = substr($path, strlen($base));
        if ($base === '/' && preg_match('~^staging(?:/|$)~', $relative)) { return false; }
        if (preg_match('~^store2?(?:/|$)~', $relative)) {
            return (bool) preg_match('~^store2?(?:/[a-z0-9-]+-[1-9][0-9]*)?/?$~D', $relative);
        }
        return $relative === '' || (bool) preg_match('~^(?!wp-|(?:api|admin|checkout|cart|my-account|order|account)(?:/|$))(?:[a-z0-9-]+/)*[a-z0-9-]+/?$~D', $relative);
    }

    public static function render($html) {
        if (!is_string($html) || strlen($html) > 2097152
            || substr_count($html, '</head>') !== 1 || substr_count($html, '</body>') !== 1
            || substr_count($html, 'id="ktk-consent-bootstrap"') !== 1 || str_contains($html, 'id="ktk-consent-recovery"')
            || str_contains($html, 'id="ktk-navigation-journey"')
            || !preg_match('~<body\b[^>]*\sclass="([^"]*)"~i', $html, $match)
            || !array_intersect(array('ktk-code-page', 'ktk-storefront-page', 'ktk-homepage-standalone'), preg_split('/\s+/', $match[1]))) {
            return $html;
        }
        $asset = __DIR__ . '/ktk-navigation-assets/navigation.js';
        if (!is_file($asset) || is_link($asset) || !is_readable($asset)) { return $html; }
        $url = content_url('/mu-plugins/ktk-navigation-assets/navigation.js?v=' . substr(hash_file('sha256', $asset), 0, 12));
        $script = '<script id="ktk-navigation-journey" data-cfasync="false" data-nowprocket data-no-optimize="1" defer src="' . esc_url($url) . '"></script>';
        return str_replace('</head>', $script . '</head>', $html);
    }
}

// Inspect the final response after consent, critical styles and video placement.
add_action('muplugins_loaded', static function () {
    if (!KTK_Navigation_Journey::eligible()) { return; }
    ob_start(static function ($html) {
        try { return KTK_Navigation_Journey::render($html); }
        catch (Throwable $error) { return $html; }
    });
}, -10003);
