<?php
define('ABSPATH', dirname(__DIR__, 2));
$home = 'https://krawlthroughkrakow.com/staging'; $site = $home;
$actions = array(); $filters = array(); $checks = 0;
$_SERVER['HTTP_HOST'] = 'krawlthroughkrakow.com'; $_SERVER['REQUEST_URI'] = '/staging/';
function home_url($path = '/') { return $GLOBALS['home'] . $path; }
function site_url($path = '/') { return $GLOBALS['site'] . $path; }
function add_action($name, $callback, $priority = 10) { $GLOBALS['actions'][$name][$callback] = $priority; }
function add_filter($name, $callback, $priority = 10) { $GLOBALS['filters'][$name][$callback] = $priority; }
function remove_filter($name, $callback) { unset($GLOBALS['filters'][$name][$callback]); }
function check($pass, $name) { $GLOBALS['checks']++; if (!$pass) { throw new RuntimeException($name); } }
function rejected($call, $label) { try { $call(); } catch (RuntimeException $error) { check(true, $label); return; } throw new LogicException('Not rejected: ' . $label); }
function ktk_test_reviewed_discovery_data() { return json_decode(file_get_contents(ABSPATH . '/staging/wp-content/mu-plugins/ktk-seo-sitemap-assets/data.json'), true); }
class TestDiscoveryResponse {
    function __construct(private $status, private $data) {}
    function get_status() { return $this->status; }
    function get_data() { return $this->data; }
}
class KTK_Storefront {
    static $calls = 0; static $response;
    static function proxy_product_list() { self::$calls++; return self::$response; }
}
class KTK_Storefront_Public_Content {
    static function past_campaign($product) { return !empty($product['past']); }
}
class WP_Sitemaps_Renderer {
    function get_sitemap_index_xml($rows) { $GLOBALS['rendered'] = $rows; return '<sitemapindex/>'; }
    function get_sitemap_xml($rows) { $GLOBALS['rendered'] = $rows; return '<urlset/>'; }
}
require ABSPATH . '/staging/wp-content/mu-plugins/ktk-public-discovery.php';

foreach (array('/staging/', '/staging/store2/', '/staging/seo-preview/sitemap.xml', '/wp-sitemap.xml', '/robots.txt', '/wp-json/ktk-storefront/v1/products') as $path) {
    $_SERVER['REQUEST_URI'] = $path; $actions = array(); ktk_public_discovery_register();
    check(ktk_public_discovery_route() === '' && !$actions && KTK_Storefront::$calls === 0, 'Existing route has no new hook/catalogue work: ' . $path);
}
foreach (array('staging', 'production') as $environment) {
    $home = 'https://krawlthroughkrakow.com' . ($environment === 'staging' ? '/staging' : ''); $site = $home;
    $prefix = $environment === 'staging' ? '/staging/seo-preview/' : '/';
    foreach (array('sitemap-ktk.xml' => 'index', 'sitemap-ktk-content.xml' => 'content', 'sitemap-ktk-storefront.xml' => 'storefront') as $file => $kind) {
        $_SERVER['REQUEST_URI'] = $prefix . $file . '?ignored=1';
        check(ktk_public_discovery_route() === $kind, 'Exact ' . $environment . ' sitemap route');
    }
    $_SERVER['REQUEST_URI'] = $prefix . 'sitemap-ktk.xml';
    check(ktk_public_discovery_document('index') === '<sitemapindex/>', 'Index uses native formatter');
    check($rendered === array(array('loc' => 'https://krawlthroughkrakow.com' . $prefix . 'sitemap-ktk-content.xml'), array('loc' => 'https://krawlthroughkrakow.com' . $prefix . 'sitemap-ktk-storefront.xml')), 'Index children stay inside their actual environment');
    check(KTK_Storefront::$calls === 0, 'Index never queries catalogue');
    check(empty($filters['wp_sitemaps_stylesheet_url']) && empty($filters['wp_sitemaps_stylesheet_index_url']), 'Temporary formatter filters are restored');
    foreach (array('sitemap-ktk.xml/', 'Sitemap-ktk.xml', 'sitemap-ktk-extra.xml') as $wrong) {
        $_SERVER['REQUEST_URI'] = $prefix . $wrong; check(ktk_public_discovery_route() === '', 'No broad sitemap interception');
    }
}
$data = ktk_test_reviewed_discovery_data(); $content = ktk_public_discovery_content();
check(!function_exists('ktk_seo_discovery_data'), 'Production fixture has no staging-preview helper');
check(ktk_public_discovery_storefront(null, array('products' => $data['products'])) === $data['storefront'], 'Default reviewed selection works without the staging-only helper');
check(KTK_PUBLIC_DISCOVERY_PRODUCT_IDS === array_column($data['products'], 'id'), 'Maintained review identities equal the approved selection');
check($content === $data['content'] && count($content) === 116, 'Dynamic content equals all 116 verified preferred URLs');
check(KTK_Storefront::$calls === 0, 'Content needs no catalogue/network query');
foreach (array('http://krawlthroughkrakow.com', 'https://other.example', 'https://krawlthroughkrakow.com/staging-other') as $wrong) {
    $home = $wrong; $site = $wrong; $_SERVER['REQUEST_URI'] = '/sitemap-ktk.xml';
    check(ktk_public_discovery_environment() === '' && ktk_public_discovery_route() === '', 'Foreign installation cannot activate');
}
$home = 'https://krawlthroughkrakow.com'; $site = $home;
foreach (array('other.example', 'krawlthroughkrakow.com:443') as $host) {
    $_SERVER['HTTP_HOST'] = $host; check(ktk_public_discovery_route() === '', 'Exact host identity enforced');
}
$_SERVER['HTTP_HOST'] = 'www.krawlthroughkrakow.com';
check(ktk_public_discovery_environment() === 'production' && ktk_public_discovery_route() === 'index', 'Only explicit www production alias recognized');
$_SERVER['HTTP_HOST'] = 'krawlthroughkrakow.com';
foreach (array('https://krawlthroughkrakow.com/staging/', 'https://krawlthroughkrakow.com/store/', 'https://krawlthroughkrakow.com/wp-admin/', 'https://krawlthroughkrakow.com/store2/account/', 'https://krawlthroughkrakow.com/store2/cart/', 'https://krawlthroughkrakow.com/store2/checkout/', 'https://krawlthroughkrakow.com/?gclid=x', 'https://other.example/', 'https://krawlthroughkrakow.com/a/../b/') as $url) {
    rejected(fn() => ktk_public_discovery_url($url), 'Private, tracking, foreign or noncanonical URL rejected');
}

$policy = array(array('id' => 28, 'slug' => 'old-pub-crawl-28'), array('id' => 32, 'slug' => 'nye-pub-crawl-32'));
$catalog = array('products' => array(array('id' => 28, 'slug' => 'pub-crawl-28'), array('id' => 32, 'slug' => 'nye-pub-crawl-32'), array('id' => 99, 'slug' => 'unreviewed-99')));
$expected = array(array('loc' => 'https://krawlthroughkrakow.com/store2/'), array('loc' => 'https://krawlthroughkrakow.com/store2/nye-pub-crawl-32/'), array('loc' => 'https://krawlthroughkrakow.com/store2/pub-crawl-28/'));
check(ktk_public_discovery_storefront($policy, $catalog) === $expected, 'Only reviewed IDs appear, with their current public slugs');
$changed = $catalog; $changed['products'][0]['slug'] = 'renamed-crawl-28';
check(in_array(array('loc' => 'https://krawlthroughkrakow.com/store2/renamed-crawl-28/'), ktk_public_discovery_storefront($policy, $changed), true), 'Renamed public product follows catalogue without a stale URL snapshot');
$changed = $catalog; array_shift($changed['products']);
check(count(ktk_public_discovery_storefront($policy, $changed)) === 2, 'Removed public product leaves preferred sitemap');
$changed = $catalog; $changed['products'][1]['past'] = true;
check(count(ktk_public_discovery_storefront($policy, $changed)) === 2, 'Expired campaign is omitted');
foreach (array(array(), array('products' => array()), array('products' => array(array('id' => 28, 'slug' => '../private-28'))), array('products' => array($catalog['products'][0], $catalog['products'][0]))) as $broken) {
    rejected(fn() => ktk_public_discovery_storefront($policy, $broken), 'Outage/malformed/duplicate catalogue fails closed, never an empty success');
}
rejected(fn() => ktk_public_discovery_storefront(array($policy[0], $policy[0]), $catalog), 'Duplicate review identity rejected');
KTK_Storefront::$response = new TestDiscoveryResponse(503, $catalog);
rejected(fn() => ktk_public_discovery_storefront($policy), 'Upstream non-200 fails closed');
KTK_Storefront::$response = new TestDiscoveryResponse(200, $catalog);
check(ktk_public_discovery_storefront($policy) === $expected && KTK_Storefront::$calls === 2, 'Existing read-only public catalogue client reused');

$fixture = sys_get_temp_dir() . '/ktk-discovery-test-' . bin2hex(random_bytes(6));
mkdir($fixture); mkdir($fixture . '/pages');
$page = static fn($slug, $canonical, $robots = array()) => array('production_seo' => array('source_url' => 'https://krawlthroughkrakow.com/' . $slug . '/', 'canonical' => array($canonical), 'robots' => $robots));
$write = static function($path, $value) { file_put_contents($path, '<?php return ' . var_export($value, true) . ';'); };
try {
    $registry = array('complete' => true, 'routes' => array('/kept/' => array('file' => 'pages/kept.php'), '/hidden/' => array('file' => 'pages/hidden.php'), '/alias/' => array('file' => 'pages/alias.php')));
    $write($fixture . '/registry.php', $registry); $write($fixture . '/pages/kept.php', $page('kept', 'https://krawlthroughkrakow.com/kept/'));
    $write($fixture . '/pages/hidden.php', $page('hidden', 'https://krawlthroughkrakow.com/hidden/', array(array('content' => 'NOINDEX, follow'))));
    $write($fixture . '/pages/alias.php', $page('alias', 'https://krawlthroughkrakow.com/kept/'));
    check(count(ktk_public_discovery_content($fixture)) === 2, 'Noindex and aliases omitted from current definitions');
    $registry['routes']['/new-page/'] = array('file' => 'pages/new-page.php'); $write($fixture . '/registry.php', $registry); $write($fixture . '/pages/new-page.php', $page('new-page', 'https://krawlthroughkrakow.com/new-page/'));
    check(count(ktk_public_discovery_content($fixture)) === 3, 'New registered page is included automatically');
    $write($fixture . '/pages/new-page.php', $page('wrong', 'https://krawlthroughkrakow.com/new-page/'));
    rejected(fn() => ktk_public_discovery_content($fixture), 'Mismatched installed source identity fails closed');
    $registry['routes']['/new-page/']['file'] = '../other.php'; $write($fixture . '/registry.php', $registry);
    rejected(fn() => ktk_public_discovery_content($fixture), 'Definition traversal refused');
} finally {
    foreach (array('registry.php', 'pages/kept.php', 'pages/hidden.php', 'pages/alias.php', 'pages/new-page.php') as $file) { if (is_file($fixture . '/' . $file)) { unlink($fixture . '/' . $file); } }
    rmdir($fixture . '/pages'); rmdir($fixture);
}
check(!str_contains(json_encode($content), 'lastmod'), 'Unknown modification dates are not invented');
echo "Preferred public discovery contracts: $checks/$checks passed\n";
