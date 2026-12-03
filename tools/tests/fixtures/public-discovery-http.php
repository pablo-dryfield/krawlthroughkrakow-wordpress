<?php
if (PHP_SAPI !== 'cli-server' || !in_array($_SERVER['REMOTE_ADDR'] ?? '', array('127.0.0.1', '::1'), true)) { http_response_code(403); exit; }
define('ABSPATH', dirname(__DIR__, 3));
$environment = $_GET['environment'] ?? 'production';
$home = 'https://krawlthroughkrakow.com' . ($environment === 'staging' ? '/staging' : '');
$site = $home; $hooks = array(); $calls = 0;
$_SERVER['HTTP_HOST'] = $_GET['fixture_host'] ?? 'krawlthroughkrakow.com';
function home_url($path = '/') { return $GLOBALS['home'] . $path; }
function site_url($path = '/') { return $GLOBALS['site'] . $path; }
function add_action($name, $callback, $priority = 10) { $GLOBALS['hooks'][$name][] = $callback; }
function add_filter(...$unused) {}
function remove_filter(...$unused) {}
function nocache_headers() { header('Cache-Control: no-cache, no-store, must-revalidate'); }
function status_header($code) { http_response_code($code); }
function wp_safe_redirect($url, $code, ...$unused) { http_response_code($code); header('Location: ' . $url); }
function ktk_test_reviewed_discovery_data() { return json_decode(file_get_contents(ABSPATH . '/staging/wp-content/mu-plugins/ktk-seo-sitemap-assets/data.json'), true); }
class TestHTTPDiscoveryResponse {
    function __construct(private $status, private $data) {}
    function get_status() { return $this->status; }
    function get_data() { return $this->data; }
}
class KTK_Storefront {
    static function proxy_product_list() {
        $GLOBALS['calls']++;
        $products = ktk_test_reviewed_discovery_data()['products'];
        return new TestHTTPDiscoveryResponse(($_GET['catalogue'] ?? '') === 'down' ? 503 : 200,
            array('products' => ($_GET['catalogue'] ?? '') === 'empty' ? array() : $products));
    }
}
class WP_Sitemaps_Renderer {
    private function render($type, $rows) {
        $xml = new SimpleXMLElement('<' . $type . ' xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"/>');
        foreach ($rows as $row) { $xml->addChild($type === 'sitemapindex' ? 'sitemap' : 'url')->addChild('loc', htmlspecialchars($row['loc'], ENT_XML1, 'UTF-8')); }
        return $xml->asXML();
    }
    function get_sitemap_index_xml($rows) { return $this->render('sitemapindex', $rows); }
    function get_sitemap_xml($rows) { return $this->render('urlset', $rows); }
}
require ABSPATH . '/staging/wp-content/mu-plugins/ktk-public-discovery.php';
ktk_public_discovery_register();
foreach ($hooks['template_redirect'] ?? array() as $callback) { $callback(); }
echo 'untouched:' . $calls;
