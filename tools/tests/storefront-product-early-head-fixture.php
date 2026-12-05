<?php
/** One local copied-plugin head render; no WordPress/account/backend connection. */
define('ABSPATH', __DIR__);
define('WP_CONTENT_DIR', $argv[1] . '/wp-content');
$kind = $argv[2];
$GLOBALS['home'] = $GLOBALS['site'] = 'https://krawlthroughkrakow.com/staging/';
$GLOBALS['path'] = 'pub-crawl-28';
define('KTK_STOREFRONT_URL', $kind === 'asset-origin' ? 'https://foreign.test/' : 'https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/');
$_SERVER = array('HTTP_HOST'=>'krawlthroughkrakow.com','REQUEST_URI'=>'/staging/store2/pub-crawl-28/','REQUEST_METHOD'=>'GET','QUERY_STRING'=>'');
if (in_array($kind, array('HEAD','POST','PUT','DELETE'), true)) $_SERVER['REQUEST_METHOD'] = $kind;
if ($kind === 'query') { $_SERVER['QUERY_STRING'] = 'utm_source=fixture'; $_SERVER['REQUEST_URI'] .= '?utm_source=fixture'; }
if (in_array($kind, array('cart','checkout','nye-pub-crawl-32'), true)) { $GLOBALS['path'] = $kind; $_SERVER['REQUEST_URI'] = '/staging/store2/' . $kind . '/'; }
if ($kind === 'production') $GLOBALS['home'] = $GLOBALS['site'] = 'https://krawlthroughkrakow.com/';
if ($kind === 'foreign-site') $GLOBALS['site'] = 'https://foreign.test/staging/';
if ($kind === 'host') $_SERVER['HTTP_HOST'] = 'foreign.test';
function home_url($path='/') { return $GLOBALS['home']; }
function site_url($path='/') { return $GLOBALS['site']; }
function get_query_var($name) { return $name === 'ktk_storefront' ? '1' : $GLOBALS['path']; }
function is_admin() { return $GLOBALS['kind'] === 'admin'; }
function is_user_logged_in() { return $GLOBALS['kind'] === 'signed-in'; }
function wp_json_encode($value, $flags=0) { return json_encode($value, $flags); }
function add_action(...$arguments) {}
function add_filter(...$arguments) {}
$GLOBALS['io'] = array('requests'=>0,'databaseReads'=>0,'databaseWrites'=>0);
function wp_remote_get(...$arguments) { $GLOBALS['io']['requests']++; throw new RuntimeException('Unexpected network request'); }
function get_option(...$arguments) { $GLOBALS['io']['databaseReads']++; throw new RuntimeException('Unexpected database read'); }
function get_transient(...$arguments) { $GLOBALS['io']['databaseReads']++; throw new RuntimeException('Unexpected cached-data read'); }
function update_option(...$arguments) { $GLOBALS['io']['databaseWrites']++; throw new RuntimeException('Unexpected database write'); }
require WP_CONTENT_DIR . '/mu-plugins/ktk-product-api-cache.php';
require WP_CONTENT_DIR . '/plugins/ktk-storefront/includes/class-ktk-storefront.php';
ob_start(); KTK_Storefront::output_product_early_read(); $html = ob_get_clean();
echo json_encode(array_merge(array('html'=>$html), $GLOBALS['io']), JSON_THROW_ON_ERROR);
