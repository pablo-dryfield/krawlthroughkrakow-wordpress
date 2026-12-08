<?php
/** Hermetic real-callers fixture; HTTP mode binds only to an owned loopback test server. */
$http = PHP_SAPI === 'cli-server';
$input = $http ? array('server' => $_SERVER, 'get' => $_GET, 'cookies' => $_COOKIE, 'post' => $_POST, 'exerciseTemplate' => true)
    : json_decode(stream_get_contents(STDIN), true, 512, JSON_THROW_ON_ERROR);
require __DIR__ . '/storefront-public-stubs.php';
function is_admin() { return $GLOBALS['input']['admin'] ?? false; }
function is_user_logged_in() { return $GLOBALS['input']['logged'] ?? false; }
function ktk_consent_bundle_ready() { return $GLOBALS['input']['bundleReady'] ?? true; }
function ktk_consent_request_scope() { return true; }
function wp_unslash($value) { return is_array($value) ? array_map('wp_unslash', $value) : (is_string($value) ? stripslashes($value) : $value); }
function fixture_slash($value) { return is_array($value) ? array_map('fixture_slash', $value) : (is_string($value) ? addslashes($value) : $value); }
function status_header($status) { $GLOBALS['fixture_status'] = $status; }
define('KTK_FIRST_PARTY_CONSENT', $input['consentEnabled'] ?? true);
define('KTK_STOREFRONT_URL', $input['pluginURL'] ?? 'https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/');
define('KTK_STOREFRONT_DIR', dirname(__DIR__, 2) . '/staging/wp-content/plugins/ktk-storefront/');
foreach ($input['flags'] ?? array() as $key => $value) { define($key, $value); }
if ($input['foreignClass'] ?? false) { class KTK_Storefront_Saved_Browser_Context { public static function allows(...$args) { throw new RuntimeException('Foreign helper must not execute'); } } }
foreach (array('home', 'site') as $key) { if (isset($input[$key])) { $GLOBALS[$key] = $input[$key]; } }
$_SERVER = array_merge(array('HTTP_HOST' => 'krawlthroughkrakow.com', 'REQUEST_METHOD' => 'GET', 'REQUEST_URI' => '/staging/store2/pub-crawl-28/', 'QUERY_STRING' => ''), $input['server'] ?? array());
$_GET = fixture_slash($input['get'] ?? array()); $_COOKIE = fixture_slash($input['cookies'] ?? array()); $_POST = fixture_slash($input['post'] ?? array());
$GLOBALS['query'] = array_merge(array('ktk_storefront' => '1', 'ktk_storefront_path' => 'pub-crawl-28'), $input['query'] ?? array());
$data = array('kind' => 'product', 'product' => array('id' => 28, 'slug' => 'pub-crawl-28', 'name' => 'Pub Crawl',
    'price' => array('amount' => 120, 'currency' => 'PLN'), 'config' => array('content' => array('summary' => 'Owned fixture summary.', 'description' => 'An owned fixture night.')),
    'addons' => array(), 'images' => array('https://example.test/owned-fixture-photo.jpg')), 'cancellationPolicy' => null);
$GLOBALS['transients']['ktk_sf_' . md5('product_pub-crawl-28')] = array('product' => $data['product'], 'storefrontConfig' => array('cancellationPolicy' => null));
$snapshot = static fn() => serialize(array($_SERVER, $_GET, $_POST, $_COOKIE, $GLOBALS['query'], $GLOBALS['requests'], $GLOBALS['transients']));
$before = $snapshot();
$eligible = is_callable(array('KTK_Storefront_Catalog_View', 'product_saved_browser_request_eligible')) && KTK_Storefront_Catalog_View::product_saved_browser_request_eligible();
$result = KTK_Storefront::product_hydration_html($data);
$asset = class_exists('KTK_Storefront_Product_View', false) ? KTK_Storefront_Product_View::client_asset() : null;
$unchanged = $before === $snapshot();
$hooksExact = true;
if ($input['exerciseHooks'] ?? false) {
    $level = ob_get_level();
    KTK_Storefront::begin_campaign_product_response();
    KTK_Storefront::dequeue_empty_product_forms();
    $hooksExact = $before === $snapshot() && $level === ob_get_level();
}
require dirname(__DIR__, 2) . '/staging/wp-content/mu-plugins/ktk-staging-campaign-cache-context.php';
$cache = ktk_staging_campaign_cache_query_allowed($_SERVER, $_GET, $_COOKIE, $_POST);
if ($input['exerciseTemplate'] ?? false) { KTK_Storefront::use_storefront_template('owned-original-template.php'); }
$cookies = wp_unslash($_COOKIE); if (is_array($cookies)) { ksort($cookies, SORT_STRING); }
if ($http) { header('Content-Type: application/json'); }
echo json_encode(array('eligible' => $eligible, 'rendered' => is_array($result), 'result' => $result, 'asset' => $asset,
    'globalsExact' => $unchanged, 'hooksExact' => $hooksExact, 'cacheAllowed' => $cache, 'noCacheFlag' => defined('DONOTCACHEPAGE') && DONOTCACHEPAGE === true,
    'noCacheCalls' => $GLOBALS['nocache_calls'] ?? 0, 'requests' => $GLOBALS['requests'],
    'cookieDigest' => hash('sha256', json_encode($cookies, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE)),
    'cookieNames' => is_array($cookies) ? array_keys($cookies) : null), JSON_THROW_ON_ERROR);
