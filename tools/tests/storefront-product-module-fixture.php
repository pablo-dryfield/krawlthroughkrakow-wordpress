<?php
/** Actual optional enqueue/filter caller; all APIs, orders and messages remain absent. */
$input = json_decode( stream_get_contents( STDIN ), true, 512, JSON_THROW_ON_ERROR );
define( 'KTK_STOREFRONT_URL', $input['plugin'] ?? 'https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/' );
define( 'KTK_STOREFRONT_DIR', dirname( __DIR__, 2 ) . '/staging/wp-content/plugins/ktk-storefront/' );
define( 'KTK_STOREFRONT_VERSION', 'owned-module-fixture' );
if ( $input['core'] ?? false ) { require __DIR__ . '/storefront-module-processor-stub.php'; }
require __DIR__ . '/storefront-public-stubs.php';
function is_admin() { return $GLOBALS['fixture_admin'] ?? false; }
function is_user_logged_in() { return $GLOBALS['fixture_logged'] ?? false; }
function rest_url( $path = '' ) { return home_url( '/wp-json/' ) . $path; }
function esc_url_raw( $value ) { return $value; }
function wp_json_encode( $value ) { return json_encode( $value, JSON_THROW_ON_ERROR ); }
function wp_enqueue_script( ...$args ) { $GLOBALS['scripts'][] = $args; }
function wp_enqueue_style( ...$args ) { $GLOBALS['styles'][] = $args; }
function wp_add_inline_script( ...$args ) { $GLOBALS['inline'][] = $args; }
$_SERVER = array( 'HTTP_HOST' => 'krawlthroughkrakow.com', 'REQUEST_METHOD' => 'GET', 'REQUEST_URI' => '/staging/store2/pub-crawl-28/', 'QUERY_STRING' => '' );
$_GET = array(); $_POST = array(); $_COOKIE = array();
$GLOBALS['query']['ktk_storefront_path'] = 'pub-crawl-28';
foreach ( $input['server'] ?? array() as $key => $value ) { $_SERVER[$key] = $value; }
foreach ( $input['query'] ?? array() as $key => $value ) { $GLOBALS['query'][$key] = $value; }
foreach ( array( 'home', 'site' ) as $key ) { if ( isset( $input[$key] ) ) { $GLOBALS[$key] = $input[$key]; } }
$_COOKIE = $input['cookies'] ?? array(); $_GET = $input['get'] ?? array();
$GLOBALS['fixture_admin'] = $input['admin'] ?? false; $GLOBALS['fixture_logged'] = $input['logged'] ?? false;
$before = array( $_SERVER, $_GET, $_POST, $_COOKIE, $GLOBALS['query'], $GLOBALS['home'], $GLOBALS['site'] );
KTK_Storefront::enqueue_assets();
$script = $GLOBALS['scripts'][0] ?? null;
$src = $script[1] . ( null === $script[3] ? '' : '?ver=' . $script[3] );
$tag = $input['tag'] ?? '<script id="ktk-storefront-js" src="' . esc_attr( $src ) . '" nonce="owned-nonce" data-owned="retained"></script>';
if ( $input['combined'] ?? false ) {
    // Native WP_Scripts::do_item filters this entire fragment, not just its loader.
    $fragment_before = '<script id="owned-translations">window.__ownedTranslations = "retained";</script>' . "\n"
        . '<script id="ktk-storefront-js-before">' . $GLOBALS['inline'][0][1] . '</script>' . "\n";
    $fragment_after = "\n" . '<script id="ktk-storefront-js-after">window.__ownedAfter = "retained";</script>';
    $tag = $fragment_before . $tag . $fragment_after;
}
$tag .= $input['suffix'] ?? '';
$filtered = KTK_Storefront::product_module_script_tag( $tag, $input['handle'] ?? 'ktk-storefront', $src );
echo json_encode( array( 'scripts' => $GLOBALS['scripts'], 'styles' => $GLOBALS['styles'], 'inline' => $GLOBALS['inline'], 'originalTag' => $tag, 'tag' => $filtered,
    'requests' => $GLOBALS['requests'], 'transients' => $GLOBALS['transients'],
    'inputsExact' => $before === array( $_SERVER, $_GET, $_POST, $_COOKIE, $GLOBALS['query'], $GLOBALS['home'], $GLOBALS['site'] ) ), JSON_THROW_ON_ERROR );
