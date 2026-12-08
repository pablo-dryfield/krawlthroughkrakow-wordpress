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
$before = serialize(array($_SERVER, $_GET, $_POST, $_COOKIE, headers_list(), http_response_code()));
require $root . '/wp-content/mu-plugins/ktk-staging-pub-native-optimizers.php';
$values = array(null, false, true, 0, 1, 'opaque', array('opaque'));
$results = array();
foreach ($values as $value) {
    $results[] = array('input' => $value, 'delay' => KTK_Staging_Pub_Native_Optimizers::delay_js($value), 'concatenate' => KTK_Staging_Pub_Native_Optimizers::concatenate_js($value), 'priority' => KTK_Staging_Pub_Native_Optimizers::priority_elements($value));
}
echo json_encode(array('scope' => KTK_Staging_Pub_Native_Optimizers::public_request(), 'values' => $results, 'hooks' => $hooks, 'globalsExact' => $before === serialize(array($_SERVER, $_GET, $_POST, $_COOKIE, headers_list(), http_response_code()))), JSON_THROW_ON_ERROR);
