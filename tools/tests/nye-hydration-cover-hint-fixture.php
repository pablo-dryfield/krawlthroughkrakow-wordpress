<?php
require_once __DIR__ . '/storefront-public-stubs.php';
require_once __DIR__ . '/storefront-style-processor-stub.php';
function add_filter($name, $callback, $priority=10, $arguments=1) { $GLOBALS['hint_filters'][$name][]=$callback; }
function is_admin() { return $GLOBALS['fixture_admin'] ?? false; }
function is_user_logged_in() { return $GLOBALS['fixture_logged'] ?? false; }
define('KTK_STOREFRONT_URL', 'https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/');
$input = json_decode(stream_get_contents(STDIN), true, 512, JSON_THROW_ON_ERROR);
$_SERVER = array('HTTP_HOST'=>'krawlthroughkrakow.com','REQUEST_METHOD'=>'GET','REQUEST_URI'=>'/staging/store2/nye-pub-crawl-32/','QUERY_STRING'=>'');
$_GET = $input['get'] ?? array(); $_POST = array(); $_COOKIE = $input['cookies'] ?? array();
$GLOBALS['query']['ktk_storefront_path'] = 'nye-pub-crawl-32';
foreach ($input['server'] ?? array() as $key=>$value) { $_SERVER[$key]=$value; }
foreach ($input['query'] ?? array() as $key=>$value) { $GLOBALS['query'][$key]=$value; }
if (isset($input['home'])) { $GLOBALS['home']=$input['home']; }
if (isset($input['site'])) { $GLOBALS['site']=$input['site']; }
$GLOBALS['fixture_admin'] = $input['admin'] ?? false; $GLOBALS['fixture_logged'] = $input['logged'] ?? false;
$GLOBALS['transients']['ktk_sf_' . md5('product_nye-pub-crawl-32')] = array('product'=>$input['product'],'storefrontConfig'=>array('cancellationPolicy'=>null));
$before = $GLOBALS['transients'];
require dirname(__DIR__,2) . '/staging/wp-content/mu-plugins/ktk-nye-hydration-cover-hint.php';
ob_start(); ktk_nye_hydration_cover_hint(); $hint=ob_get_clean();
ob_start(); ktk_nye_hydration_cover_hint(); $second=ob_get_clean();
$cleaned = $input['cleanupHTML'] ?? null;
if (is_string($cleaned)) { foreach ($GLOBALS['hint_filters']['rocket_buffer'] ?? array() as $callback) { $cleaned=$callback($cleaned); } }
echo json_encode(array('hint'=>$hint,'secondHint'=>$second,'cleanedHTML'=>$cleaned,'requests'=>$GLOBALS['requests'],'transientsExact'=>$before===$GLOBALS['transients']),JSON_THROW_ON_ERROR);
