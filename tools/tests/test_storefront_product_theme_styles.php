<?php
/** Exact public-head reduction and atomic fallback; executed only in an isolated mirror. */
ini_set('display_errors', 'stderr');
require __DIR__ . '/storefront-public-stubs.php';
require __DIR__ . '/storefront-style-processor-stub.php';
define('KTK_FIRST_PARTY_CONSENT', true);
define('KTK_STOREFRONT_URL', 'https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/');
$root = dirname(__DIR__, 2);
if (dirname(realpath($root)) !== realpath(sys_get_temp_dir())
    || !str_starts_with(basename($root), 'ktk-product-theme-styles-')
    || !is_file($root.'/.ktk-theme-test-owned')
    || file_get_contents($root.'/.ktk-theme-test-owned') !== basename($root)) {
    throw new RuntimeException('Run this mutating dependency test through its isolated Node contract');
}
$input = json_decode(file_get_contents($root . '/tools/catalog-style-inputs.json'), true, 512, JSON_THROW_ON_ERROR);
$fixture = json_decode(file_get_contents(__DIR__ . '/fixtures/product-theme-styles.json'), true, 512, JSON_THROW_ON_ERROR);
$GLOBALS['bodyClasses'] = $input['bodyClasses'];
$GLOBALS['bundleReady'] = true;
function get_body_class() { return $GLOBALS['bodyClasses']; }
function is_admin() { return $GLOBALS['admin'] ?? false; }
function is_user_logged_in() { return $GLOBALS['loggedIn'] ?? false; }
function ktk_consent_bundle_ready() { return $GLOBALS['bundleReady']; }
$GLOBALS['query']['ktk_storefront_path'] = 'pub-crawl-28';
$_SERVER = array('HTTP_HOST'=>'krawlthroughkrakow.com', 'REQUEST_METHOD'=>'GET', 'QUERY_STRING'=>'', 'REQUEST_URI'=>'/staging/store2/pub-crawl-28/');
$head = '';
foreach ($input['styles'] as $id=>$style) { $head .= '<style id="'.$id.'">'.$style['css'].'</style>'; }
$head .= $input['stylesheetLink'];
ob_start(); KTK_Storefront::output_font_preloads(); $head .= ob_get_clean();
$raw_head = $head;
$head = KTK_Storefront_Catalog_View::product_initial_head($head);
// Reuse existing renderer output, including its complete exact CSS/font payloads.
$head = preg_replace('~<style id="divi-dynamic-critical-inline-css">.*?</style>~s', '', $head);
foreach ($fixture['blocks'] as $block) {
    if (hash('sha256', $block['block']) !== $block['sha256']) { throw new RuntimeException('Corrupt style witness'); }
    $head .= $block['block'];
}
$head .= '<style id="ktk-product-consent-font-reuse" data-no-minify="1" data-no-optimize="1" nowprocket>#ktk-consent{font-family:Montserrat,Arial,sans-serif}</style>';
$body = '<body><div id="ktk-storefront-root"><form><label>Existing label<input name="name"></label><button>Existing action</button></form></div><script>window.__unchanged=1;</script></body>';
$before = '<!DOCTYPE html><html><head>'.$head.'</head>'.$body.'</html>';
$expected = str_replace(array_column($fixture['blocks'], 'block'), '', $before);
$checks = 0;
function theme_check($yes, $label) { $GLOBALS['checks']++; if (!$yes) { throw new RuntimeException($label); } }
$state = array($GLOBALS['requests'], $GLOBALS['transients']);
theme_check($expected !== $before, 'Three witnessed blocks really differ');
theme_check(KTK_Storefront_Catalog_View::product_theme_styles_head($before) === $expected, 'Only the three known complete style elements leave');
theme_check(KTK_Storefront::performance_head_html($before) === $expected, 'Normal complete Rocket pipeline uses the same reduction');
theme_check(KTK_Storefront::performance_head_html($expected) === $expected, 'Repeated complete passes are idempotent');
theme_check(str_contains($expected, $body), 'All existing form/body/script bytes remain exact');
theme_check(str_contains($expected, 'id="divi-style-inline-inline-css"') && str_contains($expected, 'id="et-divi-customizer-global-cached-inline-styles"'), 'Original reset and typography remain');
theme_check(KTK_Storefront_Catalog_View::product_theme_styles_head($head) === $head, 'Template head fragments remain exact');
foreach (array(null, false, 3, array('unchanged'), str_repeat('x', 2097153), gzencode($before), str_replace('<head>', '', $before), str_replace('</head>', '', $before), str_replace('</body>', '', $before), str_replace('id="ktk-storefront-root"', 'id="changed-root"', $before), str_replace('id="ktk-product-consent-font-reuse"', 'id="changed-rule"', $before)) as $bad) {
    theme_check(KTK_Storefront_Catalog_View::product_theme_styles_head($bad) === $bad, 'Unknown or incomplete input retains every byte');
}
foreach ($fixture['blocks'] as $entry) {
    $block = $entry['block'];
    foreach (array(str_replace($block, '', $before), str_replace($block, $block.$block, $before), str_replace($block, str_replace('<style ', '<style nonce="unreviewed" ', $block), $before), str_replace($block, str_replace('</style>', ' /* drift */</style>', $block), $before), str_replace($block, '<!--'.$block.'-->', $before), str_replace('</head>', '</head>'.$block, str_replace($block, '', $before))) as $bad) {
        theme_check(KTK_Storefront_Catalog_View::product_theme_styles_head($bad) === $bad, 'Missing, changed, duplicated, fake and misplaced dependencies fall back atomically');
    }
}
foreach (array('cart', 'checkout', 'orders', 'beauty-the-beast-31', '') as $path) {
    $GLOBALS['query']['ktk_storefront_path'] = $path; $_SERVER['REQUEST_URI'] = '/staging/store2/'.$path.'/';
    theme_check(KTK_Storefront_Catalog_View::product_theme_styles_head($before) === $before, 'Other routes retain original presentation');
}
$GLOBALS['query']['ktk_storefront_path'] = 'pub-crawl-28'; $_SERVER['REQUEST_URI'] = '/staging/store2/pub-crawl-28/';
// Build NYE through its actual initial-head path: its complete font file is preloaded externally.
$GLOBALS['query']['ktk_storefront_path'] = 'nye-pub-crawl-32'; $_SERVER['REQUEST_URI'] = '/staging/store2/nye-pub-crawl-32/';
$nye_head = KTK_Storefront_Catalog_View::product_initial_head($raw_head);
$nye_head = preg_replace('~<style id="divi-dynamic-critical-inline-css">.*?</style>~s', '', $nye_head);
foreach ($fixture['blocks'] as $entry) { $nye_head .= $entry['block']; }
$nye_head .= '<style id="ktk-product-consent-font-reuse" data-no-minify="1" data-no-optimize="1" nowprocket>#ktk-consent{font-family:Montserrat,Arial,sans-serif}</style>';
$nye_before = '<!DOCTYPE html><html><head>'.$nye_head.'</head>'.$body.'</html>';
$nye_expected = str_replace(array_column($fixture['blocks'], 'block'), '', $nye_before);
theme_check($nye_before !== $before, 'The fixture exercises the actual distinct NYE font delivery');
// Both routes reuse the same witnessed unused blocks; unknown/query targets still fall back.
foreach (array('GET', 'HEAD') as $method) {
    $GLOBALS['query']['ktk_storefront_path'] = 'nye-pub-crawl-32'; $_SERVER['REQUEST_METHOD'] = $method;
    foreach (array('/staging/store2/nye-pub-crawl-32', '/staging/store2/nye-pub-crawl-32/') as $uri) {
        $_SERVER['REQUEST_URI'] = $uri;
        theme_check(KTK_Storefront_Catalog_View::product_theme_styles_head($nye_before) === $nye_expected, 'NYE exact GET/HEAD targets reuse only known unused blocks');
        theme_check(KTK_Storefront_Catalog_View::product_theme_styles_head($before) === $before, 'A Pub Crawl font head cannot satisfy NYE source guards');
    }
    $_SERVER['REQUEST_URI'] = '/staging/store2/nye-pub-crawl-32/?utm_source=ktk'; $_SERVER['QUERY_STRING'] = 'utm_source=ktk';
    theme_check(KTK_Storefront_Catalog_View::product_theme_styles_head($nye_before) === $nye_before, 'NYE attribution queries keep the original head');
    $_SERVER['QUERY_STRING'] = ''; $_SERVER['REQUEST_URI'] = '/staging/store2/pub-crawl-28/';
    theme_check(KTK_Storefront_Catalog_View::product_theme_styles_head($nye_before) === $nye_before, 'Mismatched NYE route and Pub Crawl target keep the original head');
}
$GLOBALS['query']['ktk_storefront_path'] = 'pub-crawl-28'; $_SERVER['REQUEST_URI'] = '/staging/store2/pub-crawl-28/'; $_SERVER['REQUEST_METHOD'] = 'GET';
foreach (array('POST', 'PUT', 'DELETE') as $method) {
    $_SERVER['REQUEST_METHOD'] = $method;
    theme_check(KTK_Storefront_Catalog_View::product_theme_styles_head($before) === $before, 'Writes retain original presentation');
}
$_SERVER['REQUEST_METHOD'] = 'GET';
foreach (array('admin', 'loggedIn') as $flag) {
    $GLOBALS[$flag] = true;
    theme_check(KTK_Storefront_Catalog_View::product_theme_styles_head($before) === $before, 'Privileged contexts retain every byte');
    $GLOBALS[$flag] = false;
}
$_SERVER['QUERY_STRING'] = 'utm_source=ktk';
theme_check(KTK_Storefront_Catalog_View::product_theme_styles_head($before) === $before, 'Attribution queries retain original presentation');
$_SERVER['QUERY_STRING'] = '';
$_SERVER['HTTP_HOST'] = 'other.invalid';
theme_check(KTK_Storefront_Catalog_View::product_theme_styles_head($before) === $before, 'Foreign host retains original presentation');
$_SERVER['HTTP_HOST'] = 'krawlthroughkrakow.com';
$_SERVER['REQUEST_URI'] .= '?unexpected=1';
theme_check(KTK_Storefront_Catalog_View::product_theme_styles_head($before) === $before, 'Unknown raw request target retains original presentation');
$_SERVER['REQUEST_URI'] = '/staging/store2/pub-crawl-28/';
foreach (array('home', 'site') as $key) {
    $old = $GLOBALS[$key]; $GLOBALS[$key] = 'https://krawlthroughkrakow.com/';
    theme_check(KTK_Storefront_Catalog_View::product_theme_styles_head($before) === $before, 'Production identity retains original presentation');
    $GLOBALS[$key] = $old;
}
$GLOBALS['bundleReady'] = false;
theme_check(KTK_Storefront_Catalog_View::product_theme_styles_head($before) === $before, 'Consent recovery retains original styles');
$GLOBALS['bundleReady'] = true;
$_SERVER['REQUEST_METHOD'] = 'HEAD';
theme_check(KTK_Storefront_Catalog_View::product_theme_styles_head($before) === $expected, 'Public HEAD matches GET');
$_SERVER['REQUEST_METHOD'] = 'GET';
$client = $root.'/staging/wp-content/plugins/ktk-storefront/assets/storefront.js';
$original = file_get_contents($client); $symlinkChecked = false;
try {
    unlink($client);
    theme_check(KTK_Storefront_Catalog_View::product_theme_styles_head($before) === $before, 'Missing client falls back');
    file_put_contents($client, $original.' ');
    theme_check(KTK_Storefront_Catalog_View::product_theme_styles_head($before) === $before, 'Changed size falls back');
    file_put_contents($client, str_repeat('x', strlen($original)));
    theme_check(KTK_Storefront_Catalog_View::product_theme_styles_head($before) === $before, 'Same-size source drift falls back');
    unlink($client); $target = $client.'.exact-link-target'; file_put_contents($target, $original);
    if (@symlink($target, $client)) {
        $symlinkChecked = true;
        theme_check(KTK_Storefront_Catalog_View::product_theme_styles_head($before) === $before, 'Exact-content symlink is rejected');
        unlink($client);
    } elseif (PHP_OS_FAMILY !== 'Windows') { throw new RuntimeException('Required native symlink setup failed'); }
    unlink($target);
} finally {
    if (is_link($client)) { unlink($client); }
    file_put_contents($client, $original);
}
theme_check(KTK_Storefront_Catalog_View::product_theme_styles_head($before) === $expected, 'Restored dependency re-enables exact reduction');
theme_check($state === array($GLOBALS['requests'], $GLOBALS['transients']), 'No API or storage activity');
echo json_encode(array('passed'=>true, 'checks'=>$checks, 'symlinkChecked'=>$symlinkChecked, 'clientRestored'=>hash_file('sha256', $client)===hash('sha256', $original)), JSON_THROW_ON_ERROR);
