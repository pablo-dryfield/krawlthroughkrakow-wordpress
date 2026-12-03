<?php
/** Plugin Name: KTK Owner-Confirmed Legacy Routes */
if (!defined('ABSPATH')) { exit; }

function ktk_reviewed_legacy_target() {
    $host = strtolower($_SERVER['HTTP_HOST'] ?? '');
    $origin = 'https://krawlthroughkrakow.com';
    if (home_url('/') === $origin . '/staging/' && site_url('/') === $origin . '/staging/'
        && $host === 'krawlthroughkrakow.com') { $prefix = '/staging'; }
    elseif (home_url('/') === $origin . '/' && site_url('/') === $origin . '/'
        && in_array($host, array('krawlthroughkrakow.com', 'www.krawlthroughkrakow.com'), true)) { $prefix = ''; }
    else { return ''; }
    if (!in_array($_SERVER['REQUEST_METHOD'] ?? 'GET', array('GET', 'HEAD'), true)) { return ''; }
    $uri = $_SERVER['REQUEST_URI'] ?? '';
    $path = (string) parse_url($uri, PHP_URL_PATH);
    $target = array(
        $prefix . '/home' => $origin . $prefix . '/',
        $prefix . '/home/' => $origin . $prefix . '/',
        $prefix . '/apply' => $origin . $prefix . '/pub-crawl-jobs/',
        $prefix . '/apply/' => $origin . $prefix . '/pub-crawl-jobs/',
    )[$path] ?? '';
    if ($target === '') { return ''; }
    $query = parse_url($uri, PHP_URL_QUERY);
    return $target . (is_string($query) && $query !== '' ? '?' . $query : '');
}

function ktk_reviewed_legacy_response() {
    $target = ktk_reviewed_legacy_target();
    if ($target === '') { return; }
    nocache_headers();
    header('Cache-Control: private, no-store, max-age=0', true);
    header('X-KTK-Legacy-Route-Version: 2026.12.03.1');
    if (home_url('/') === 'https://krawlthroughkrakow.com/staging/') {
        header('X-Robots-Tag: noindex, nofollow', true);
    }
    wp_safe_redirect($target, 301, 'KTK Owner-Confirmed Legacy Routes');
    exit;
}

function ktk_reviewed_legacy_register() {
    if (ktk_reviewed_legacy_target() !== '') { add_action('template_redirect', 'ktk_reviewed_legacy_response', -40); }
}
add_action('init', 'ktk_reviewed_legacy_register');
