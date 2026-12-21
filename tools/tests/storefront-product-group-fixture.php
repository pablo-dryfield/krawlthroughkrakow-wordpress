<?php
// The full plugin boots with hooks stubbed. Only explicit shortcode evaluation may enqueue these files.
define( 'ABSPATH', __DIR__ . '/' );
$plugin_url = 'https://ktk.example/staging/wp-content/plugins/ktk-storefront/';
function plugin_dir_url( $file ) { return $GLOBALS['plugin_url']; }
function plugin_dir_path( $file ) { return dirname( $file ) . '/'; }
function add_shortcode( $tag, $callback ) { $GLOBALS['shortcodes'][ $tag ] = $callback; }
function add_action() {}
function add_filter() {}
function register_activation_hook() {}
function register_deactivation_hook() {}
function esc_attr( $value ) { return htmlspecialchars( $value, ENT_QUOTES ); }
function esc_url( $value ) { return esc_attr( $value ); }
function rest_url( $path ) { return 'https://ktk.example/staging/wp-json/' . $path; }
function home_url( $path ) { return 'https://ktk.example/staging' . $path; }
function wp_script_is( $name ) { return isset( $GLOBALS['scripts'][ $name ] ); }
function wp_enqueue_script( $name, ...$args ) { $GLOBALS['scripts'][ $name ] = $args; }
function wp_enqueue_style( $name, ...$args ) { $GLOBALS['styles'][ $name ] = $args; }
require dirname( __DIR__, 2 ) . '/staging/wp-content/plugins/ktk-storefront/ktk-storefront.php';
$render = $shortcodes['ktk_product_group'];
foreach ( array( '', '<script>', 'bad key', 'BadKey', 'double--dash', str_repeat( 'a', 65 ), array() ) as $bad ) {
	if ( '' !== $render( array( 'key' => $bad ) ) ) { throw new Exception( 'Invalid group key rendered' ); }
}
if ( isset( $scripts ) || isset( $styles ) ) { throw new Exception( 'Unrequested assets' ); }
$html = $render( array( 'key' => 'recommended', 'url' => 'https://untrusted.invalid/' ) );
$html .= $render( array( 'key' => 'stag-do' ) );
echo json_encode( compact( 'html', 'scripts', 'styles' ), JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES );
