<?php
/** CLI-only real render/consent pipeline; native dependency witnesses are inert. */
if (PHP_SAPI !== 'cli') { exit; }
$input = json_decode(stream_get_contents(STDIN), true, 512, JSON_THROW_ON_ERROR);
$root = $input['root']; $repo = $input['repo'];
define('ABSPATH', $root . '/');
define('KTK_FIRST_PARTY_CONSENT', $input['consentEnabled'] ?? true);
define('KTK_STOREFRONT_URL', 'https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/');
foreach ($input['flags'] ?? array() as $name => $value) { define($name, $value); }
$hooks = array(); $actions = array();
function add_filter(...$args) { $GLOBALS['hooks'][] = $args; }
function add_action(...$args) { $GLOBALS['actions'][] = $args; }
function home_url($path = '/') { return $GLOBALS['input']['home'] ?? 'https://krawlthroughkrakow.com/staging/'; }
function site_url($path = '/') { return $GLOBALS['input']['site'] ?? 'https://krawlthroughkrakow.com/staging/'; }
function get_query_var($name) { return array('ktk_storefront' => '1', 'ktk_storefront_path' => 'pub-crawl-28')[$name] ?? ''; }
function is_admin() { return false; }
function is_user_logged_in() { return false; }
function apply_filters($name, $value) { return $value; }
function sanitize_text_field($value) { return strip_tags($value); }
function esc_attr($value) { return htmlspecialchars((string)$value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
function esc_html($value) { return esc_attr($value); }
function esc_url($value) { return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
function get_body_class() { return $GLOBALS['bodyClasses']; }
$_SERVER = array_merge(array('HTTP_HOST' => 'krawlthroughkrakow.com', 'REQUEST_METHOD' => 'GET', 'REQUEST_URI' => '/staging/store2/pub-crawl-28/', 'QUERY_STRING' => ''), $input['server'] ?? array());
$_GET = $input['get'] ?? array(); $_POST = $input['post'] ?? array(); $_COOKIE = $input['cookies'] ?? array();
http_response_code($input['status'] ?? 200);
$before = serialize(array($_SERVER, $_GET, $_POST, $_COOKIE, headers_list(), http_response_code()));
if (is_file($root . '/wp-content/mu-plugins/ktk-staging-pub-native-optimizers.php')) {
    require $root . '/wp-content/mu-plugins/ktk-staging-pub-native-optimizers.php';
}
require $repo . '/tools/tests/storefront-style-processor-stub.php';
require $repo . '/staging/wp-content/plugins/ktk-storefront/includes/class-ktk-storefront.php';
require $repo . '/staging/wp-content/mu-plugins/ktk-consent.php';
require $root . '/wp-content/mu-plugins/ktk-staging-pub-initial-presentation.php';

$styles = json_decode(file_get_contents($repo . '/tools/catalog-style-inputs.json'), true, 512, JSON_THROW_ON_ERROR);
$GLOBALS['bodyClasses'] = $styles['bodyClasses'];
$legacy = file_get_contents($repo . '/tools/tests/fixtures/consent-current.html');
preg_match('~<head>(.*?)</head>~s', $legacy, $match);
$head = preg_replace('~<style\b[^>]*>.*?</style>|<link\b[^>]*>~is', '', $match[1]);
foreach ($styles['styles'] as $id => $style) { $head .= '<style id="' . $id . '">' . $style['css'] . '</style>'; }
$head .= $styles['stylesheetLink']; ob_start(); KTK_Storefront::output_font_preloads(); $head .= ob_get_clean();
$head = KTK_Storefront::performance_head_html($head);
// Test-only style witnesses; the actual current tags are checked privately.
foreach ($input['vendorStyles'] ?? array() as $style) { $head .= $style; }
$raw = str_replace($match[1], $head, $legacy);
$raw = str_replace('</body>', '<div id="ktk-storefront-root" data-ktk-product-hydration="1"><h1>Pub Crawl</h1><p>Price PLN 120; Rynek Główny.</p><form><input name="unchanged"><button>Unchanged action</button></form></div></body>', $raw);
$document = $input['html'] ?? ktk_consent_transform($raw);
$after = KTK_Staging_Pub_Initial_Presentation::transform($document);
$buffered = null;
if (!empty($input['buffers'])) {
    ob_start(); KTK_Staging_Pub_Initial_Presentation::begin();
    ob_start('ktk_consent_transform'); echo $raw; ob_end_flush(); ob_end_flush();
    $buffered = ob_get_clean();
}
echo json_encode(array('scope' => KTK_Staging_Pub_Initial_Presentation::request_scope(), 'bundleReady' => ktk_consent_bundle_ready(), 'fontsReady' => KTK_Storefront_Catalog_View::product_fonts_in_head($document),
    'html' => $document, 'after' => $after, 'buffered' => $buffered,
    'idempotent' => KTK_Staging_Pub_Initial_Presentation::transform($after) === $after,
    'globalsExact' => $before === serialize(array($_SERVER, $_GET, $_POST, $_COOKIE, headers_list(), http_response_code())),
    'actions' => $actions), JSON_THROW_ON_ERROR);
