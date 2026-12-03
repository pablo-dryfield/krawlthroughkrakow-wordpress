<?php
/** Synthetic protocol/state tests: no WordPress server, network or real secrets. */
define( 'ABSPATH', __DIR__ . '/synthetic-cache-site/' );
$GLOBALS['cache_test_home'] = 'https://krawlthroughkrakow.com/';
$GLOBALS['cache_test_options'] = array( 'unrelated_business_option' => 'preserve-me' );
$GLOBALS['cache_test_hooks'] = array();
function home_url( $path = '/' ) { return $GLOBALS['cache_test_home']; }
function site_url( $path = '/' ) { return $GLOBALS['cache_test_home']; }
function wp_salt( $scheme ) { return 'synthetic-only-salt'; }
function get_option( $key, $default = false ) { return $GLOBALS['cache_test_options'][$key] ?? $default; }
function add_option( $key, $value, $unused = '', $autoload = false ) { if ( array_key_exists( $key, $GLOBALS['cache_test_options'] ) ) { return false; } $GLOBALS['cache_test_options'][$key] = $value; return true; }
function update_option( $key, $value, $autoload = false ) { $GLOBALS['cache_test_options'][$key] = $value; return true; }
function wp_cache_delete( $key, $group ) {}
function add_action( $hook, $callback ) { $GLOBALS['cache_test_hooks'][$hook] = $callback; }
function register_rest_route( $namespace, $route, $args ) { $GLOBALS['cache_test_route'] = array( $namespace, $route, $args ); }
class WP_Error {
    public function __construct( public $code, public $message, public $data ) {}
}
function is_wp_error( $value ) { return $value instanceof WP_Error; }
class CacheTestResponse {
    public $headers = array();
    public function __construct( public $data ) {}
    public function header( $key, $value ) { $this->headers[$key] = $value; }
}
function rest_ensure_response( $value ) { return new CacheTestResponse( $value ); }
class CacheTestDatabase {
    public $options = 'wp_options';
    public function prepare( $query, ...$args ) { return array( $query, $args ); }
    public function query( $prepared ) {
        if ( $prepared[0] !== 'DELETE FROM wp_options WHERE option_name=%s AND option_value=%s' ) { throw new RuntimeException( 'Unexpected SQL mutation' ); }
        list( $key, $value ) = $prepared[1];
        if ( $key !== KTK_Storefront_Cache_Refresh::LOCK_OPTION ) { throw new RuntimeException( 'Unrelated option delete' ); }
        if ( get_option( $key ) === $value ) { unset( $GLOBALS['cache_test_options'][$key] ); return 1; }
        return 0;
    }
}
$GLOBALS['wpdb'] = new CacheTestDatabase();
require __DIR__ . '/../../staging/wp-content/mu-plugins/ktk-storefront-cache-refresh.php';
class CacheTestRequest {
    public function __construct( public $body, public $timestamp, public $signature, public $method = 'POST' ) {}
    public function get_method() { return $this->method; }
    public function get_body() { return $this->body; }
    public function get_header( $key ) { return $key === 'x-ktk-cache-timestamp' ? $this->timestamp : $this->signature; }
}
$checks = 0;
function check_cache( $condition, $name ) { global $checks; $checks++; if ( ! $condition ) { throw new RuntimeException( 'FAIL: ' . $name ); } }
function rejects_cache( callable $callback, $name ) { $threw = false; try { $callback(); } catch ( Throwable $error ) { $threw = true; } check_cache( $threw, $name ); }
function cache_message( $products, $generation = '1', $action = 'refresh' ) {
    $value = array( 'version' => 1, 'environment' => KTK_Storefront_Cache_Refresh::environment(), 'action' => $action, 'generation' => $generation, 'revision' => hash( 'sha256', KTK_Storefront_Cache_Refresh::canonical_json( $products ) ) );
    if ( $action !== 'ack' ) { $value['products'] = $products; }
    return $value;
}
$secret = str_repeat( 'synthetic-only-key-', 3 );
$product = array( 'id' => 28, 'slug' => 'pub-crawl-28', 'digest' => str_repeat( 'a', 64 ) );
$products = array( $product );
$message = cache_message( $products );
$body = json_encode( $message ); $timestamp = (string) time();
$request = new CacheTestRequest( $body, $timestamp, hash_hmac( 'sha256', $timestamp . '.' . $body, $secret ) );
check_cache( KTK_Storefront_Cache_Refresh::authenticate( $request )->data['status'] === 503, 'unconfigured receiver denies requests' );
$sealed = KTK_Storefront_Cache_Refresh::seal_key( $secret );
check_cache( ! str_contains( json_encode( $sealed ), $secret ), 'secret stored as authenticated ciphertext' );
update_option( KTK_Storefront_Cache_Refresh::KEY_OPTION, $sealed, false );
check_cache( KTK_Storefront_Cache_Refresh::authenticate( $request ) === true, 'valid signature accepted' );
foreach ( array( array( $body . ' ', $timestamp, $request->signature, 'POST', 403 ), array( $body, (string) ( time() - 301 ), $request->signature, 'POST', 403 ), array( $body, $timestamp, str_repeat( '0', 64 ), 'POST', 403 ), array( $body, $timestamp, $request->signature, 'GET', 405 ), array( str_repeat( 'x', 1048577 ), $timestamp, $request->signature, 'POST', 413 ) ) as $case ) {
    $error = KTK_Storefront_Cache_Refresh::authenticate( new CacheTestRequest( $case[0], $case[1], $case[2], $case[3] ) );
    check_cache( $error instanceof WP_Error && $error->data['status'] === $case[4], 'bad signature/time/method/body rejected' );
}
$GLOBALS['cache_test_home'] = 'https://krawlthroughkrakow.com/staging/';
check_cache( KTK_Storefront_Cache_Refresh::authenticate( $request ) instanceof WP_Error, 'production secret cannot be used on staging' );
$GLOBALS['cache_test_home'] = 'https://other.example/';
rejects_cache( fn() => KTK_Storefront_Cache_Refresh::validate( $message ), 'foreign installation rejected' );
$GLOBALS['cache_test_home'] = 'https://krawlthroughkrakow.com/';
$native_calls = array();
$native = static function ( $paths, $preview ) use ( &$native_calls ) { $native_calls[] = array( 'paths' => $paths, 'preview' => $preview ); };
$first = KTK_Storefront_Cache_Refresh::process( $message, $native );
check_cache( $first['paths'] === array( '/store2/pub-crawl-28/' ), 'first valid product plan' );
check_cache( count( $native_calls ) === 1 && ! get_option( KTK_Storefront_Cache_Refresh::LOCK_OPTION ), 'native once and lock released' );
$duplicate = KTK_Storefront_Cache_Refresh::process( $message, $native );
check_cache( count( $native_calls ) === 1 && $duplicate['duplicate'] === true && $duplicate['paths'] === $first['paths'], 'same generation returns its retained edge plan without native replay' );
$ack = cache_message( $products, '1', 'ack' ); KTK_Storefront_Cache_Refresh::process( $ack, $native );
check_cache( get_option( KTK_Storefront_Cache_Refresh::STATE_OPTION )['pending_paths'] === array(), 'acknowledgement clears only pending paths' );
$renamed = array( array( 'id' => 28, 'slug' => 'renamed-pub-crawl-28', 'digest' => str_repeat( 'b', 64 ) ) );
$second = KTK_Storefront_Cache_Refresh::process( cache_message( $renamed, '2' ), $native );
check_cache( $second['paths'] === array( '/store2/pub-crawl-28/', '/store2/renamed-pub-crawl-28/' ), 'rename clears old and new paths' );
$third = KTK_Storefront_Cache_Refresh::process( cache_message( $products, '3' ), $native );
check_cache( $third['paths'] === $second['paths'], 'new generation preserves unacknowledged edge paths after reverting content' );
$old_ack = KTK_Storefront_Cache_Refresh::process( cache_message( $renamed, '2', 'ack' ), $native );
check_cache( $old_ack instanceof WP_Error && $old_ack->data['status'] === 409, 'late old acknowledgement cannot clear newer work' );
KTK_Storefront_Cache_Refresh::process( cache_message( $products, '3', 'ack' ), $native );
$reordered = array( array( 'digest' => $product['digest'], 'slug' => $product['slug'], 'id' => $product['id'] ) );
check_cache( KTK_Storefront_Cache_Refresh::paths( $products, $reordered ) === array(), 'object key order is not a content change' );
$before = $GLOBALS['cache_test_options'];
$preview = KTK_Storefront_Cache_Refresh::process( cache_message( array(), '4', 'preview' ), $native );
check_cache( $GLOBALS['cache_test_options'] === $before && $preview['preview'] && end( $native_calls )['preview'], 'preview verifies a plan without state mutation' );
rejects_cache( fn() => KTK_Storefront_Cache_Refresh::process( cache_message( array(), '4' ), static function () { throw new RuntimeException( 'synthetic native failure' ); } ), 'native failure surfaces' );
check_cache( $GLOBALS['cache_test_options'] === $before, 'native failure does not acknowledge generation or retain a lock' );
foreach ( array( '/', '/store2/', '/store2/cart/', '/store2/checkout/', '/contact/', '/store2/../pub-crawl-28/', '/staging/store2/pub-crawl-28/' ) as $path ) { rejects_cache( fn() => KTK_Storefront_Cache_Refresh::paths( array(), array(), array( $path ) ), 'non-product native plan rejected' ); }
foreach ( array( array_merge( $message, array( 'environment' => 'staging' ) ), array_merge( $message, array( 'generation' => '01' ) ), array_merge( $message, array( 'revision' => str_repeat( '0', 64 ) ) ), array_merge( $message, array( 'extra' => 'field' ) ), cache_message( array( $product, $product ) ), cache_message( array( array_merge( $product, array( 'slug' => 'wrong-29' ) ) ) ) ) as $invalid ) {
    rejects_cache( fn() => KTK_Storefront_Cache_Refresh::process( $invalid, $native ), 'malformed signed data rejected before writes' );
    check_cache( $GLOBALS['cache_test_options'] === $before, 'invalid request preserves all options' );
}
$GLOBALS['cache_test_home'] = 'https://krawlthroughkrakow.com/staging/';
update_option( KTK_Storefront_Cache_Refresh::KEY_OPTION, KTK_Storefront_Cache_Refresh::seal_key( str_repeat( 'stage-only-', 5 ) ), false );
unset( $GLOBALS['cache_test_options'][KTK_Storefront_Cache_Refresh::STATE_OPTION] );
$staging = KTK_Storefront_Cache_Refresh::process( cache_message( $products ), $native );
check_cache( $staging['paths'] === array( '/staging/store2/pub-crawl-28/' ), 'staging path remains isolated' );
check_cache( get_option( 'unrelated_business_option' ) === 'preserve-me', 'unrelated business option retained' );
$GLOBALS['cache_test_hooks']['rest_api_init']();
check_cache( $GLOBALS['cache_test_route'][0] === 'ktk-storefront-cache/v1' && $GLOBALS['cache_test_route'][2]['methods'] === 'POST', 'only dedicated POST route registered' );
// Real local filesystem fixture proves catalogue files cannot widen to all products.
$root = str_replace( '\\', '/', sys_get_temp_dir() ) . '/ktk-cache-plan-' . bin2hex( random_bytes( 8 ) );
mkdir( $root ); $host = $root . '/krawlthroughkrakow.com'; mkdir( $host );
function fixture_remove_cache( $directory, $owned_root ) {
    $directory = str_replace( '\\', '/', $directory );
    if ( ! str_starts_with( $directory . '/', $owned_root . '/' ) || ! preg_match( '~/ktk-cache-plan-[a-f0-9]{16}$~', $owned_root ) ) { throw new RuntimeException( 'Fixture cleanup outside owned root' ); }
    foreach ( new DirectoryIterator( $directory ) as $entry ) {
        if ( $entry->isDot() ) { continue; }
        if ( $entry->isDir() && ! $entry->isLink() ) { fixture_remove_cache( $entry->getPathname(), $owned_root ); }
        else { unlink( $entry->getPathname() ); }
    }
    rmdir( $directory );
}
try {
    foreach ( array( '/store2/pub-crawl-28', '/store2/unrelated-99', '/staging/store2/pub-crawl-28' ) as $directory ) { mkdir( $host . $directory, 0700, true ); file_put_contents( $host . $directory . '/index.html', 'synthetic-only' ); }
    foreach ( array( 'index.html', 'index-mobile.html_gzip', 'index-tablet.html.gz', 'index-https.html_br', 'not-an-index.html' ) as $name ) { file_put_contents( $host . '/store2/' . $name, 'synthetic-only' ); }
    $GLOBALS['cache_test_home'] = 'https://krawlthroughkrakow.com/';
    $plan = KTK_Storefront_Cache_Refresh::cache_file_plan( array( '/store2/pub-crawl-28/' ), $root, array( $host ) );
    check_cache( count( $plan ) === 5 && in_array( 'https://krawlthroughkrakow.com/store2/pub-crawl-28/', $plan, true ), 'one product directory plus four precise catalogue variant files' );
    check_cache( ! in_array( 'https://krawlthroughkrakow.com/store2/', $plan, true ) && ! str_contains( json_encode( $plan ), 'unrelated-99' ), 'catalogue directory and untouched product excluded' );
    check_cache( file_get_contents( $host . '/store2/unrelated-99/index.html' ) === 'synthetic-only', 'filesystem planner never mutates files' );
    rejects_cache( fn() => KTK_Storefront_Cache_Refresh::cache_file_plan( array(), $root, array( sys_get_temp_dir() ) ), 'host directory outside root rejected' );
    file_put_contents( $host . '/staging/store2/index.html', 'synthetic-only' );
    $GLOBALS['cache_test_home'] = 'https://krawlthroughkrakow.com/staging/';
    $stage_plan = KTK_Storefront_Cache_Refresh::cache_file_plan( array( '/staging/store2/pub-crawl-28/' ), $root, array( $host ) );
    check_cache( count( $stage_plan ) === 2 && ! str_contains( json_encode( $stage_plan ), '.com/store2/' ), 'staging catalogue planning excludes production files' );
    for ( $i = 0; $i < 33; $i++ ) { file_put_contents( $host . '/staging/store2/index-test' . $i . '.html', 'synthetic-only' ); }
    rejects_cache( fn() => KTK_Storefront_Cache_Refresh::cache_file_plan( array(), $root, array( $host ) ), 'catalogue variant count bounded before any purge' );
    // Windows may lack symlink creation privileges; Linux CI exercises this case.
    $symlink_checked = @symlink( $host . '/store2/unrelated-99', $host . '/store2/linked-77' );
    if ( getenv( 'CI' ) && PHP_OS_FAMILY !== 'Windows' ) { check_cache( $symlink_checked, 'Linux CI must exercise its real symlink boundary' ); }
    if ( $symlink_checked ) {
        $GLOBALS['cache_test_home'] = 'https://krawlthroughkrakow.com/';
        rejects_cache( fn() => KTK_Storefront_Cache_Refresh::cache_file_plan( array( '/store2/linked-77/' ), $root, array( $host ) ), 'symlink product directory rejected' );
    }
} finally { fixture_remove_cache( $root, $root ); }
echo json_encode( array( 'passed' => $checks, 'failed' => 0, 'symlinkFixtureExercised' => $symlink_checked, 'networkRequests' => 0, 'realProductWrites' => 0 ) ) . PHP_EOL;
