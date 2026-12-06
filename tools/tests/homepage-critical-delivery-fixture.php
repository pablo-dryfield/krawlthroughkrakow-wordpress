<?php
/** Read-only isolated fixture: no WordPress, network, storage or account mutation. */
$root = dirname( __DIR__, 2 );
$context = json_decode( stream_get_contents( STDIN ), true, 512, JSON_THROW_ON_ERROR );
define( 'ABSPATH', $root . '/staging/' );
$_SERVER = array_merge( array( 'HTTP_HOST' => 'krawlthroughkrakow.com', 'REQUEST_METHOD' => 'GET', 'REQUEST_URI' => '/staging/', 'QUERY_STRING' => '' ), $context['server'] ?? array() );
$_GET = $context['get'] ?? array();
function home_url( $path = '/' ) { return ( $GLOBALS['context']['home'] ?? 'https://krawlthroughkrakow.com/staging/' ) . ltrim( $path, '/' ); }
function site_url( $path = '/' ) { return ( $GLOBALS['context']['site'] ?? 'https://krawlthroughkrakow.com/staging/' ) . ltrim( $path, '/' ); }
function content_url( $path ) { return ( $GLOBALS['context']['content'] ?? 'https://krawlthroughkrakow.com/staging/wp-content' ) . $path; }
function is_admin() { return $GLOBALS['context']['admin'] ?? false; }
function is_user_logged_in() { return $GLOBALS['context']['loggedIn'] ?? false; }
function ktk_consent_bundle_ready() { return $GLOBALS['context']['bundleReady'] ?? true; }
function esc_url( $value ) { return htmlspecialchars( $value, ENT_QUOTES, 'UTF-8' ); }
function add_action( $name, $callback, $priority = 10 ) { $GLOBALS['hooks'][] = array( 'name' => $name, 'priority' => $priority ); }
function ktk_homepage_asset( $name ) {
    $file = dirname( __DIR__, 2 ) . '/staging/wp-content/mu-plugins/ktk-homepage-assets/' . $name;
    return content_url( '/mu-plugins/ktk-homepage-assets/' . $name ) . '?v=' . ( is_file( $file ) ? substr( hash_file( 'sha256', $file ), 0, 12 ) : '1' );
}
if ( empty( $context['withoutParser'] ) ) { require __DIR__ . '/storefront-style-processor-stub.php'; }
require $root . '/staging/wp-content/mu-plugins/ktk-homepage-assets/performance-delivery.php';
$head = '<head><meta name="viewport" content="width=device-width, initial-scale=1">';
$head .= '<script id="ktk-consent-bootstrap">window.fixtureConsent={purposes:{1:true,4:false,5:false}};</script>';
foreach ( array( 'parity.css', 'font-resilience.css', 'parity-runtime.css', 'hero.css' ) as $name ) {
    $head .= '<link rel="stylesheet" href="' . esc_url( ktk_homepage_asset( $name ) ) . '">';
}
$consent_file = $root . '/staging/wp-content/mu-plugins/ktk-consent-assets/consent.css';
$head .= '<link rel="stylesheet" href="' . content_url( '/mu-plugins/ktk-consent-assets/consent.css?v=' . ( is_file( $consent_file ) ? substr( hash_file( 'sha256', $consent_file ), 0, 12 ) : '1' ) ) . '">';
$html = '<!doctype html><html>' . $head . '</head><body><main><h1>Original page</h1><a href="/staging/store2/pub-crawl-28/#book">Book now</a></main><script src="' . esc_url( ktk_homepage_asset( 'parity.js' ) ) . '" defer></script><script type="text/plain" data-ktk-purpose="5">window.fixtureMetaCall();</script></body></html>';
if ( isset( $context['html'] ) ) { $html = $context['html']; }
$request_before = array($_SERVER, $_GET);
$result = !empty($context['nativeLoadingOnly']) ? ktk_homepage_performance_remove_unused_rocket($html) : ktk_homepage_performance_document( $html );
echo json_encode( array( 'requestExact' => $request_before === array($_SERVER, $_GET), 'html' => $result, 'input' => $html, 'hooks' => $GLOBALS['hooks'], 'unchanged' => $result === $html ), JSON_THROW_ON_ERROR );
