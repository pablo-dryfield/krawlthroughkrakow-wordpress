<?php
/** Store-only optional font alias; no HTTP, cookie, storage or account mutation. */
require __DIR__ . '/storefront-public-stubs.php';
require __DIR__ . '/storefront-style-processor-stub.php';
define('KTK_FIRST_PARTY_CONSENT', true);
define('KTK_STOREFRONT_URL', 'https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/');
$GLOBALS['ready'] = true; $GLOBALS['scope'] = true;
function ktk_consent_bundle_ready() { return $GLOBALS['ready']; }
function ktk_consent_request_scope() { return $GLOBALS['scope']; }
function is_admin() { return $GLOBALS['admin'] ?? false; }
function is_user_logged_in() { return $GLOBALS['loggedIn'] ?? false; }
function get_body_class() { return $GLOBALS['bodyClasses']; }
$input = json_decode(file_get_contents(dirname(__DIR__) . '/catalog-style-inputs.json'), true, 512, JSON_THROW_ON_ERROR);
$GLOBALS['bodyClasses'] = $input['bodyClasses'];
$_SERVER = array('REQUEST_METHOD' => 'GET', 'QUERY_STRING' => '', 'REQUEST_URI' => '/staging/store2/', 'HTTP_HOST' => 'krawlthroughkrakow.com');
$_GET = array(); $_COOKIE = array();
$head = '<html><head><meta name="test" content="unchanged"><script>window.__sentinel=1;</script><script id="ktk-consent-bootstrap">window.__consentSentinel=1;</script>';
foreach ($input['styles'] as $id => $style) { $head .= '<style id="' . $id . '">' . $style['css'] . '</style>'; }
$head .= $input['stylesheetLink'] . KTK_Storefront::catalog_inline_font_html();
ob_start(); KTK_Storefront::output_font_preloads(); $head .= ob_get_clean();
$link = '<link rel="stylesheet" href="https://krawlthroughkrakow.com/staging/wp-content/mu-plugins/ktk-consent-assets/consent.css?v=f4d8445ebc13">';
$head .= $link . '</head><body><section id="ktk-consent"><button data-action="preferences">Customise</button></section><main><form><input name="existing"><button>Existing action</button></form></main></body></html>';
$original = KTK_Storefront_Catalog_View::initial_head($head);
if (in_array('--expect-disabled', $argv ?? array(), true)) {
    if (KTK_Storefront::catalog_consent_font_html($original) !== $original || $GLOBALS['requests'] !== array() || $GLOBALS['transients'] !== array()) { throw new RuntimeException('Changed source must retain the complete original response without side effects'); }
    echo "Changed catalogue/consent source retained exactly\n"; return;
}
$checks = 0;
function catalog_font_check($yes, $label) { $GLOBALS['checks']++; if (!$yes) { throw new RuntimeException($label); } }
$state = array($GLOBALS['requests'], $GLOBALS['transients'], $_COOKIE, $_GET);
$new = KTK_Storefront::catalog_consent_font_html($original);
catalog_font_check($new !== $original, 'Known complete catalogue enables font reuse');
preg_match('~<style id="ktk-catalog-consent-font-alias"[^>]*>.*?</style>~s', $new, $matches);
$style = $matches[0] ?? '';
catalog_font_check($style !== '' && str_replace($style, '', $new) === $original, 'Every original document byte retains an exact CSS-only inverse');
catalog_font_check(str_contains($style, 'font-display:optional;') && str_contains($style, 'font-weight:100 900;') && !str_contains($style, 'font-display:swap'), 'Original optional loading and complete weight range remain');
catalog_font_check(str_contains($style, 'storefront-montserrat-latin.woff2') && str_contains($style, '#ktk-consent{font-family:"KTK Catalog Consent Montserrat",Arial,sans-serif}'), 'Only the consent family aliases the already preloaded source font');
catalog_font_check(KTK_Storefront::catalog_consent_font_html($new) === $new, 'Repeated full transform is idempotent');
catalog_font_check(KTK_Storefront::performance_head_html($head) === $new, 'Actual renderer pipeline adds only the verified rule');
catalog_font_check(KTK_Storefront::performance_head_html($new) === $new, 'Actual repeated full pipeline is idempotent');
$offset = strlen('<html><head>'); $fragment = substr($original, $offset, strpos($original, '</head>') - $offset);
catalog_font_check(KTK_Storefront::catalog_consent_font_html($fragment) === $fragment . $style, 'Known wp_head fragment gets the same rule');
$pending = str_replace(array('<script id="ktk-consent-bootstrap">window.__consentSentinel=1;</script>', $link), '', $fragment);
catalog_font_check(KTK_Storefront::catalog_consent_font_html($pending) === $pending . $style, 'Pinned outer consent buffer may insert its markers later');
catalog_font_check(KTK_Storefront::catalog_consent_font_html($pending . $style) === $pending . $style, 'Pending fragment stays idempotent');
foreach (array('ready', 'scope', 'admin', 'loggedIn') as $flag) {
    $prior = $GLOBALS[$flag] ?? false; $GLOBALS[$flag] = in_array($flag, array('ready', 'scope'), true) ? false : true;
    catalog_font_check(KTK_Storefront::catalog_consent_font_html($original) === $original, 'Consent/private recovery keeps the original response: ' . $flag); $GLOBALS[$flag] = $prior;
}
foreach (array('QUERY_STRING', 'HTTP_COOKIE', 'HTTP_AUTHORIZATION', 'REDIRECT_HTTP_AUTHORIZATION', 'HTTP_X_WP_NONCE', 'HTTP_ORIGIN') as $header) {
    foreach (array('0', 'test') as $value) { $_SERVER[$header] = $value; catalog_font_check(KTK_Storefront::catalog_consent_font_html($original) === $original, 'Private and query headers cannot enable font reuse'); }
    unset($_SERVER[$header]);
}
foreach (array('POST', 'PUT', 'DELETE', 'OPTIONS') as $method) { $_SERVER['REQUEST_METHOD'] = $method; catalog_font_check(KTK_Storefront::catalog_consent_font_html($original) === $original, 'Writes and unknown methods remain exact'); }
foreach (array('GET', 'HEAD') as $method) { $_SERVER['REQUEST_METHOD'] = $method; foreach (array('/staging/store2', '/staging/store2/') as $uri) { $_SERVER['REQUEST_URI'] = $uri; catalog_font_check(KTK_Storefront::catalog_consent_font_html($original) === $new, 'Canonical public GET/HEAD variants share the same rule'); } }
$_SERVER['REQUEST_METHOD'] = 'GET'; $_SERVER['REQUEST_URI'] = '/staging/store2/';
foreach (array('/store2/', '/staging/store/', '/staging/store2//', '/staging/store2/?x=1', '/staging/store2/pub-crawl-28/', '/staging/store2/data.json') as $uri) { $_SERVER['REQUEST_URI'] = $uri; catalog_font_check(KTK_Storefront::catalog_consent_font_html($original) === $original, 'Other routes retain original output'); }
$_SERVER['REQUEST_URI'] = '/staging/store2/';
foreach (array('pub-crawl-28', 'nye-pub-crawl-32', 'airport-transfer-42', 'cart', 'checkout', 'orders', 'saved-carts', 'order-confirmation') as $path) { $GLOBALS['query']['ktk_storefront_path'] = $path; catalog_font_check(KTK_Storefront::catalog_consent_font_html($original) === $original, 'Every product and transactional context remains exact'); }
$GLOBALS['query']['ktk_storefront_path'] = '';
foreach (array('home', 'site') as $key) { $old = $GLOBALS[$key]; $GLOBALS[$key] = 'https://krawlthroughkrakow.com/'; catalog_font_check(KTK_Storefront::catalog_consent_font_html($original) === $original, 'Production identity stays exact'); $GLOBALS[$key] = $old; }
foreach (array('www.krawlthroughkrakow.com', 'other.test', '') as $host) { $_SERVER['HTTP_HOST'] = $host; catalog_font_check(KTK_Storefront::catalog_consent_font_html($original) === $original, 'Unreviewed host cannot enable alias'); }
$_SERVER['HTTP_HOST'] = 'krawlthroughkrakow.com';
$_GET = array('utm_source' => 'test'); catalog_font_check(KTK_Storefront::catalog_consent_font_html($original) === $original, 'Attribution query state remains exact'); $_GET = array();
$_COOKIE = array('test' => '0'); catalog_font_check(KTK_Storefront::catalog_consent_font_html($original) === $original, 'Even a zero-valued cookie remains excluded'); $_COOKIE = array();
$badInputs = array(null, false, 3, array('unchanged'), str_repeat('x', 2097153), gzencode($original), str_replace($link, '', $original), str_replace($link, $link . $link, $original), str_replace('consent.css?v=f4d8445ebc13', 'consent.css?v=unknown', $original), str_replace('id="ktk-consent-bootstrap"', 'id="missing-bootstrap"', $original), str_replace('<script id="ktk-consent-bootstrap">', '<span id="ktk-consent-bootstrap">', $original), str_replace('<section id="ktk-consent">', '<div id="ktk-consent">', $original), str_replace('</head>', '</head></head>', $original), str_replace('</head>', '', $original), str_replace('url(#ktk-cup-red)', 'url(#changed-cup)', $original));
foreach (array('ktk-catalog-initial-css', 'ktk-catalog-oswald') as $id) {
    preg_match('~<style id="' . $id . '"[^>]*>.*?</style>~s', $original, $match); $tag = $match[0];
    foreach (array('', $tag . $tag, '<script type="text/plain">' . $tag . '</script>', '<!--' . $tag . '-->', '<div id="' . $id . '"></div>') as $fake) { $badInputs[] = str_replace($tag, $fake, $original); }
}
preg_match('~<link\b[^>]*href="[^"]*storefront-montserrat-latin.woff2"[^>]*>~', $original, $match); $preload = $match[0];
foreach (array('', $preload . $preload, str_replace('as="font"', 'as="script"', $preload), str_replace(' crossorigin', '', $preload), '<script type="text/plain">' . $preload . '</script>', '<!--' . $preload . '-->') as $fake) { $badInputs[] = str_replace($preload, $fake, $original); }
foreach ($badInputs as $bad) { catalog_font_check(KTK_Storefront::catalog_consent_font_html($bad) === $bad, 'Missing, changed, duplicate, fake or invalid input stays exact'); }
catalog_font_check($state === array($GLOBALS['requests'], $GLOBALS['transients'], $_COOKIE, $_GET), 'No HTTP, storage, cookie or query mutation');
echo 'Catalogue optional consent font: ' . $checks . '/' . $checks . " passed\n";
