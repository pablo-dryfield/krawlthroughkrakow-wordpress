<?php
/** Hermetic option callbacks; native Options_Data/DelayJS execution is a separate proof. */
if (PHP_SAPI !== 'cli') { exit; }
$input = json_decode(stream_get_contents(STDIN), true, 512, JSON_THROW_ON_ERROR);
$root = $input['root'];
define('ABSPATH', !empty($input['wrongRoot']) ? $root . '/other/' : $root . '/');
define('KTK_FIRST_PARTY_CONSENT', $input['consentEnabled'] ?? true);
foreach ($input['flags'] ?? array() as $name => $value) { define($name, $value); }
function home_url($path = '/') { return $GLOBALS['input']['home'] ?? 'https://krawlthroughkrakow.com/staging/'; }
function site_url($path = '/') { return $GLOBALS['input']['site'] ?? 'https://krawlthroughkrakow.com/staging/'; }
$hooks = array();
function add_filter(...$args) { $GLOBALS['hooks'][] = $args; }
$_SERVER = array_merge(array('HTTP_HOST' => 'krawlthroughkrakow.com', 'REQUEST_METHOD' => 'GET', 'REQUEST_URI' => '/staging/store2/pub-crawl-28/', 'QUERY_STRING' => ''), $input['server'] ?? array());
$_GET = $input['get'] ?? array(); $_POST = $input['post'] ?? array(); $_COOKIE = $input['cookies'] ?? array();
http_response_code($input['status'] ?? 200);
$before = serialize(array($_SERVER, $_GET, $_POST, $_COOKIE, headers_list(), http_response_code()));
require $root . '/wp-content/mu-plugins/ktk-staging-pub-native-optimizers.php';
$values = array(null, false, true, 0, 1, 'opaque', array('opaque'));
$results = array();
foreach ($values as $value) {
    $results[] = array('input' => $value, 'delay' => KTK_Staging_Pub_Native_Optimizers::delay_js($value), 'concatenate' => KTK_Staging_Pub_Native_Optimizers::concatenate_js($value), 'unrecognisedBuffer' => KTK_Staging_Pub_Native_Optimizers::strip_priority_beacon($value));
}
$data = array('ajax_url' => 'https://krawlthroughkrakow.com/staging/wp-admin/admin-ajax.php', 'nonce' => 'abc123def4', 'url' => 'https://krawlthroughkrakow.com/staging/store2/pub-crawl-28', 'is_mobile' => true, 'status' => array('atf' => true, 'lrc' => true, 'preconnect_external_domain' => true));
$pair = '<script>var rocket_beacon_data = ' . json_encode($data, JSON_THROW_ON_ERROR) . '</script><script data-name="wpr-wpr-beacon" src=\'https://krawlthroughkrakow.com/staging/wp-content/plugins/wp-rocket/assets/js/wpr-beacon.js\' async></script>';
$original = '<!doctype html><html><head><link rel="preload" as="font" href="owned.woff2"><style id="owned-css">body{color:purple}</style></head><body><main id="ktk-storefront-root" data-ktk-product-hydration="1"><h1>Unchanged Pub Crawl</h1><p>Unchanged words: Kraków.</p><img src="owned.avif" fetchpriority="high"></main><style id="wpr-lazy-render-inline-css">.existing-native-rule{content-visibility:auto}</style><script id="ktk-consent-bootstrap">var unchanged=1;</script></body></html>';
$document = $input['html'] ?? str_replace('</body>', $pair . '</body>', $original);
$after = KTK_Staging_Pub_Native_Optimizers::strip_priority_beacon($document);
echo json_encode(array('scope' => KTK_Staging_Pub_Native_Optimizers::public_request(), 'values' => $results, 'hooks' => $hooks, 'html' => $document, 'afterHTML' => $after, 'pair' => $pair, 'originalWithoutPair' => $original, 'idempotent' => KTK_Staging_Pub_Native_Optimizers::strip_priority_beacon($after) === $after, 'globalsExact' => $before === serialize(array($_SERVER, $_GET, $_POST, $_COOKIE, headers_list(), http_response_code()))), JSON_THROW_ON_ERROR);
