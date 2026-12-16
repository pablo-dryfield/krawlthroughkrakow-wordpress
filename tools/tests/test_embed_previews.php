<?php
define('ABSPATH', dirname(__DIR__, 2));
function add_action(...$arguments) {}
function home_url($path = '/') { return 'https://krawlthroughkrakow.com/staging' . $path; }
function rest_url($path = '') { return home_url('/wp-json/' . $path); }
function admin_url($path = '') { return home_url('/wp-admin/' . $path); }
function esc_url($value) { return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
require ABSPATH . '/staging/wp-content/mu-plugins/ktk-code-pages.php';
$root = ABSPATH . '/staging/wp-content/mu-plugins/ktk-code-pages-assets/';
$registry = require $root . 'registry.php';
$count = 0; $enhanced = array();
foreach ($registry['routes'] as $route => $entry) {
    $page = require $root . $entry['file'];
    $body = $page['html'] ?? file_get_contents($root . $page['main_file']);
    $expected = preg_match('~<iframe\b[^>]*\bdata-ktk-(?:embed|map)-src=~i', $body) === 1;
    $actual = ktk_pages_embed_preview_assets($page, 'https://krawlthroughkrakow.com/staging/wp-content/mu-plugins/ktk-code-pages-assets/');
    if (($actual !== '') !== $expected) { throw new RuntimeException('Conditional embed assets differ: ' . $route); }
    if ($expected) {
        if (substr_count($actual, 'id="ktk-embed-preview-script"') !== 1 ||
            !str_contains($actual, 'data-cfasync="false" data-nowprocket defer') ||
            !str_contains($actual, '/staging/wp-content/mu-plugins/ktk-code-pages-assets/embed-previews.js?v=')) {
            throw new RuntimeException('Local deferred script identity differs: ' . $route);
        }
        $production = ktk_pages_embed_preview_assets($page, 'https://krawlthroughkrakow.com/wp-content/mu-plugins/ktk-code-pages-assets/');
        if (str_contains($production, '/staging/') || !str_contains($production, '/wp-content/mu-plugins/ktk-code-pages-assets/embed-previews.js?v=')) {
            throw new RuntimeException('Production asset path differs: ' . $route);
        }
        $enhanced[] = $route;
    }
    $count++;
}
if (count($enhanced) !== 13 || $count !== 116) { throw new RuntimeException('Complete116-page /13-embed-route coverage required'); }
if (ktk_pages_embed_preview_assets(array('html' => '<iframe src="https://example.test"></iframe>'), '/assets/') !== '') {
    throw new RuntimeException('Unclassified iframe must remain untouched');
}
echo 'Embed preview renderer: ' . $count . ' route checks; ' . count($enhanced) . " conditional assets and production-path checks passed\n";
