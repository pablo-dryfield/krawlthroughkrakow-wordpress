<?php
/** Actual optional outer caller; no network, writes, messages or orders. */
require_once __DIR__ . '/storefront-public-stubs.php';
function is_admin() { return $GLOBALS['fixture_admin'] ?? false; }
function is_user_logged_in() { return $GLOBALS['fixture_logged'] ?? false; }
define( 'KTK_STOREFRONT_URL', 'https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/' );
$_SERVER['HTTP_HOST'] = 'krawlthroughkrakow.com';
$_SERVER['REQUEST_METHOD'] = 'GET';
$_SERVER['REQUEST_URI'] = '/staging/store2/pub-crawl-28/';
$_SERVER['QUERY_STRING'] = '';
$_GET = array(); $_POST = array(); $_COOKIE = array();
$GLOBALS['query']['ktk_storefront_path'] = 'pub-crawl-28';
$input = json_decode( stream_get_contents( STDIN ), true, 512, JSON_THROW_ON_ERROR );
$GLOBALS['fixture_admin'] = $input['admin'] ?? false;
$GLOBALS['fixture_logged'] = $input['logged'] ?? false;
foreach ( $input['server'] ?? array() as $key => $value ) { $_SERVER[$key] = $value; }
foreach ( $input['query'] ?? array() as $key => $value ) { $GLOBALS['query'][$key] = $value; }
if ( isset( $input['home'] ) ) { $GLOBALS['home'] = $input['home']; }
if ( isset( $input['site'] ) ) { $GLOBALS['site'] = $input['site']; }
if ( isset( $input['cookies'] ) ) { $_COOKIE = $input['cookies']; }
if ( isset( $input['get'] ) ) { $_GET = $input['get']; }
$data = $input['data'];
$result = KTK_Storefront::product_hydration_html( $data );
$template_output = null; $cache_exact = true;
if ( isset( $input['template'] ) ) {
    $GLOBALS['template'] = $input['template'];
    $GLOBALS['transients']['ktk_sf_' . md5( 'product_' . ( $data['product']['slug'] ?? '' ) )] = array(
        'product' => $data['product'], 'storefrontConfig' => array( 'cancellationPolicy' => $data['cancellationPolicy'] ?? null ),
    );
    $before = $GLOBALS['transients'];
    ob_start(); require dirname(__DIR__,2) . '/staging/wp-content/plugins/ktk-storefront/templates/storefront.php'; $template_output = ob_get_clean();
    $cache_exact = $before === $GLOBALS['transients'];
}
function language_attributes() { echo 'lang="en-GB"'; }
function bloginfo( $key ) { echo 'UTF-8'; }
function wp_head() { echo $GLOBALS['template']['head'] ?? ''; }
function body_class() { echo 'class="ktk-owned-template-fixture"'; }
function get_body_class() { return array( 'ktk-owned-template-fixture' ); }
function wp_body_open() { echo $GLOBALS['template']['bodyOpen'] ?? ''; }
function wp_footer() { echo $GLOBALS['template']['footer'] ?? ''; }
echo json_encode( array(
    'rendered' => is_array( $result ), 'result' => $result,
    'resolved' => KTK_Storefront_Public_Content::resolve( $data['product'] ),
    'requests' => $GLOBALS['requests'], 'transients' => $GLOBALS['transients'],
    'template' => $template_output, 'templateCacheExact' => $cache_exact,
), JSON_THROW_ON_ERROR );
