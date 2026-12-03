<?php
/** Plugin Name: KTK Preferred Public Sitemaps */
if (!defined('ABSPATH')) { exit; }

const KTK_PUBLIC_DISCOVERY_VERSION = '2026.12.03.2';
const KTK_PUBLIC_DISCOVERY_ORIGIN = 'https://krawlthroughkrakow.com';
// Approved identities from the reviewed discovery selection; no staging-preview dependency.
const KTK_PUBLIC_DISCOVERY_PRODUCT_IDS = array(28, 30, 31, 32, 37, 41);

function ktk_public_discovery_environment() {
    $host = strtolower($_SERVER['HTTP_HOST'] ?? '');
    if (home_url('/') === KTK_PUBLIC_DISCOVERY_ORIGIN . '/staging/'
        && site_url('/') === KTK_PUBLIC_DISCOVERY_ORIGIN . '/staging/'
        && $host === 'krawlthroughkrakow.com') { return 'staging'; }
    if (home_url('/') === KTK_PUBLIC_DISCOVERY_ORIGIN . '/'
        && site_url('/') === KTK_PUBLIC_DISCOVERY_ORIGIN . '/'
        && in_array($host, array('krawlthroughkrakow.com', 'www.krawlthroughkrakow.com'), true)) { return 'production'; }
    return '';
}

function ktk_public_discovery_route() {
    $environment = ktk_public_discovery_environment();
    if ($environment === '') { return ''; }
    $prefix = $environment === 'staging' ? '/staging/seo-preview/' : '/';
    $path = (string) parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH);
    return array(
        $prefix . 'sitemap-ktk.xml' => 'index',
        $prefix . 'sitemap-ktk-content.xml' => 'content',
        $prefix . 'sitemap-ktk-storefront.xml' => 'storefront',
    )[$path] ?? '';
}

function ktk_public_discovery_url($url) {
    if (!is_string($url) || !preg_match('#^https://krawlthroughkrakow\.com/(?:[a-z0-9-]+/)*$#D', $url)
        || preg_match('#^https://krawlthroughkrakow\.com/(?:staging|store|wp-admin|wp-json)(?:/|$)#', $url)
        || preg_match('#^https://krawlthroughkrakow\.com/store2/(?:cart|checkout|account)(?:/|$)#', $url)) {
        throw new RuntimeException('Invalid preferred sitemap URL');
    }
    return $url;
}

/** Read the currently installed definitions, not an ageing URL snapshot. */
function ktk_public_discovery_content($assets = null) {
    $assets = $assets ?? __DIR__ . '/ktk-code-pages-assets';
    $registry = require $assets . '/registry.php';
    if (!is_array($registry) || ($registry['complete'] ?? false) !== true
        || !is_array($registry['routes'] ?? null) || count($registry['routes']) < 1
        || count($registry['routes']) > 2000) { throw new RuntimeException('Complete content registry required'); }
    $urls = array(KTK_PUBLIC_DISCOVERY_ORIGIN . '/');
    foreach ($registry['routes'] as $route => $entry) {
        $url = ktk_public_discovery_url(KTK_PUBLIC_DISCOVERY_ORIGIN . $route);
        $file = $entry['file'] ?? '';
        if (!is_string($file) || !preg_match('#^pages/[a-z0-9-]+\.php$#D', $file)
            || !is_file($assets . '/' . $file) || is_link($assets . '/' . $file)) {
            throw new RuntimeException('Owned page definition required');
        }
        $definition = require $assets . '/' . $file;
        $policy = $definition['production_seo'] ?? null;
        if (!is_array($policy) || ($policy['source_url'] ?? '') !== $url) {
            throw new RuntimeException('Content source identity differs');
        }
        if (!is_array($policy['robots'] ?? array())) { throw new RuntimeException('Invalid content indexing policy'); }
        $robots = (string) ($policy['x_robots_tag'] ?? '');
        foreach ($policy['robots'] ?? array() as $row) {
            if (!is_array($row) || !is_string($row['content'] ?? '')) { throw new RuntimeException('Invalid content indexing policy'); }
            $robots .= ' ' . $row['content'];
        }
        if (stripos($robots, 'noindex') !== false || ($policy['canonical'] ?? null) !== array($url)) { continue; }
        $urls[] = $url;
    }
    $urls = array_values(array_unique($urls)); sort($urls, SORT_STRING);
    return array_map(static fn($url) => array('loc' => $url), $urls);
}

/** Only reviewed product identities; public catalogue changes update their slugs/removals. */
function ktk_public_discovery_storefront($policy = null, $catalog = null) {
    if ($policy === null) {
        $policy = array_map(static fn($id) => array('id' => $id), KTK_PUBLIC_DISCOVERY_PRODUCT_IDS);
    }
    if (!is_array($policy) || count($policy) < 1 || count($policy) > 500) { throw new RuntimeException('Reviewed product identities required'); }
    $selected = array();
    foreach ($policy as $product) {
        $id = $product['id'] ?? null;
        if (!is_int($id) || $id < 1 || isset($selected[$id])) { throw new RuntimeException('Invalid reviewed product identity'); }
        $selected[$id] = true;
    }
    if ($catalog === null) {
        if (!class_exists('KTK_Storefront')) { throw new RuntimeException('Public catalogue unavailable'); }
        $response = KTK_Storefront::proxy_product_list();
        if (!is_object($response) || !method_exists($response, 'get_status') || !method_exists($response, 'get_data')
            || $response->get_status() !== 200) { throw new RuntimeException('Public catalogue request failed'); }
        $catalog = $response->get_data();
    }
    if (!is_array($catalog) || !is_array($catalog['products'] ?? null) || count($catalog['products']) < 1
        || count($catalog['products']) > 2000) { throw new RuntimeException('Complete public catalogue required'); }
    $urls = array(KTK_PUBLIC_DISCOVERY_ORIGIN . '/store2/'); $seen = array();
    foreach ($catalog['products'] as $product) {
        $id = $product['id'] ?? null; $slug = $product['slug'] ?? null;
        if (!is_int($id) || $id < 1 || isset($seen[$id]) || !is_string($slug)
            || !preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*-' . preg_quote((string) $id, '/') . '$/D', $slug)) {
            throw new RuntimeException('Invalid public catalogue identity');
        }
        $seen[$id] = true;
        if (!isset($selected[$id])) { continue; }
        if (class_exists('KTK_Storefront_Public_Content') && KTK_Storefront_Public_Content::past_campaign($product)) { continue; }
        $urls[] = ktk_public_discovery_url(KTK_PUBLIC_DISCOVERY_ORIGIN . '/store2/' . $slug . '/');
    }
    $urls = array_values(array_unique($urls)); sort($urls, SORT_STRING);
    return array_map(static fn($url) => array('loc' => $url), $urls);
}

function ktk_public_discovery_no_stylesheet() { return ''; }

function ktk_public_discovery_document($kind) {
    if (!in_array($kind, array('index', 'content', 'storefront'), true)
        || !class_exists('WP_Sitemaps_Renderer') || !class_exists('SimpleXMLElement')) {
        throw new RuntimeException('Sitemap renderer unavailable');
    }
    $prefix = ktk_public_discovery_environment() === 'staging'
        ? KTK_PUBLIC_DISCOVERY_ORIGIN . '/staging/seo-preview/' : KTK_PUBLIC_DISCOVERY_ORIGIN . '/';
    // XML requests alone load definitions/catalogue; normal page requests do neither.
    $rows = $kind === 'index' ? array(
        array('loc' => $prefix . 'sitemap-ktk-content.xml'),
        array('loc' => $prefix . 'sitemap-ktk-storefront.xml'),
    ) : ($kind === 'content' ? ktk_public_discovery_content() : ktk_public_discovery_storefront());
    add_filter('wp_sitemaps_stylesheet_url', 'ktk_public_discovery_no_stylesheet');
    add_filter('wp_sitemaps_stylesheet_index_url', 'ktk_public_discovery_no_stylesheet');
    try {
        $renderer = new WP_Sitemaps_Renderer();
        $xml = $kind === 'index' ? $renderer->get_sitemap_index_xml($rows) : $renderer->get_sitemap_xml($rows);
        if (!is_string($xml) || $xml === '') { throw new RuntimeException('Empty sitemap rendering'); }
        return $xml;
    } finally {
        remove_filter('wp_sitemaps_stylesheet_url', 'ktk_public_discovery_no_stylesheet');
        remove_filter('wp_sitemaps_stylesheet_index_url', 'ktk_public_discovery_no_stylesheet');
    }
}

function ktk_public_discovery_response() {
    $kind = ktk_public_discovery_route();
    if ($kind === '') { return; }
    $environment = ktk_public_discovery_environment();
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    if (!in_array($method, array('GET', 'HEAD'), true)) {
        nocache_headers(); status_header(405); header('Allow: GET, HEAD'); exit;
    }
    if ($environment === 'production' && strtolower($_SERVER['HTTP_HOST']) === 'www.krawlthroughkrakow.com') {
        wp_safe_redirect(KTK_PUBLIC_DISCOVERY_ORIGIN . parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH), 301, 'KTK Preferred Sitemaps'); exit;
    }
    try {
        $xml = ktk_public_discovery_document($kind);
        status_header(200);
        header('Content-Type: application/xml; charset=UTF-8');
        header('X-KTK-Sitemap-Version: ' . KTK_PUBLIC_DISCOVERY_VERSION);
        if ($environment === 'staging') {
            nocache_headers(); header('Cache-Control: private, no-store, max-age=0', true);
            header('X-Robots-Tag: noindex, nofollow', true);
        } else {
            header('Cache-Control: public, max-age=300', true);
        }
        if ($method === 'GET') { echo $xml; }
    } catch (Throwable $error) {
        nocache_headers(); status_header(503); header('Retry-After: 300');
        header('Content-Type: text/plain; charset=UTF-8');
        if ($environment === 'staging') { header('X-Robots-Tag: noindex, nofollow', true); }
        if ($method === 'GET') { echo 'Preferred sitemap temporarily unavailable.'; }
    }
    exit;
}

function ktk_public_discovery_register() {
    if (ktk_public_discovery_route() !== '') { add_action('template_redirect', 'ktk_public_discovery_response', -31); }
}
add_action('init', 'ktk_public_discovery_register');
