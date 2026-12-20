<?php
/** Offline WordPress hook and HTML contracts. No site requests, cookies or forms are sent. */
if (PHP_SAPI !== 'cli') { exit(1); }
const ABSPATH = __DIR__ . '/../staging/';
const MU = ABSPATH . 'wp-content/mu-plugins/';
const ORIGIN = 'https://krawlthroughkrakow.com';
$checks = 0;
$failures = array();
$admin = false;
$origin = ORIGIN;
function check($ok, $what) {
    ++$GLOBALS['checks'];
    if (!$ok) { $GLOBALS['failures'][] = $GLOBALS['base'] . ' ' . $what; }
}
function home_url($path) { return $GLOBALS['origin'] . $GLOBALS['base'] . $path; }
function content_url($path) { return home_url('/wp-content' . $path); }
function esc_url($value) { return htmlspecialchars($value, ENT_QUOTES); }
function is_admin() { return $GLOBALS['admin']; }
function add_action($name, $handler, $priority) {
    if ($name !== 'muplugins_loaded' || $priority !== -10003 || isset($GLOBALS['hook'])) {
        throw new RuntimeException('Unexpected hook');
    }
    $GLOBALS['hook'] = $handler;
}
function response($html) {
    ob_start();
    $depth = ob_get_level();
    ($GLOBALS['hook'])();
    echo $html;
    while (ob_get_level() > $depth) { ob_end_flush(); }
    return ob_get_clean();
}
function request($path, $method = 'GET', $query = array()) {
    $_GET = $query;
    $_COOKIE = $_POST = array();
    $params = http_build_query($query);
    $_SERVER = array(
        'HTTP_HOST' => 'krawlthroughkrakow.com', 'REQUEST_METHOD' => $method,
        'REQUEST_URI' => $GLOBALS['base'] . $path . ($params ? '?' . $params : ''), 'QUERY_STRING' => $params,
    );
}
require MU . 'ktk-navigation-journey.php';
$registry = require MU . 'ktk-code-pages-assets/registry.php';
$asset = MU . 'ktk-navigation-assets/navigation.js';
if (empty($registry['complete']) || empty($registry['routes']) || !is_file($asset) || is_link($asset) || filesize($asset) < 1) {
    throw new RuntimeException('Complete routes and built navigation.js required');
}
$consent = '<script id="ktk-consent-bootstrap">window.KTK_ANALYTICS_CONSENT=false;</script>';
$head = '<!doctype html><html><head><title>Kraków</title>' . $consent . '<script id="ktk-highlight-video"></script>';
$end = '<a href="/store2/pub-crawl-28/#book">Book</a><form id="untouched"></form><script id="booking"></script></body></html>';
$content = $head . '</head><body class="page ktk-code-page" data-ktk-page="about-us">' . $end;
$store = $head . '</head><body class="ktk-storefront-page public"><div id="ktk-storefront-root"></div>' . $end;
$home = $head . '</head><body class="ktk-homepage-standalone">' . $end;
foreach (array('', '/staging') as $base) {
    $src = ORIGIN . $base . '/wp-content/mu-plugins/ktk-navigation-assets/navigation.js?v=' . substr(hash_file('sha256', $asset), 0, 12);
    $script = '<script id="ktk-navigation-journey" data-cfasync="false" data-nowprocket data-no-optimize="1" defer src="' . $src . '"></script>';
    foreach (array_keys($registry['routes']) as $path) {
        request($path);
        check(KTK_Navigation_Journey::eligible(), 'Registered page ' . $path);
    }
    // Home still needs withdrawal cleanup. Its separate listener owns homepage clicks.
    foreach (array('/' => $home, '/about-us/how-to-join/' => $content, '/new-years-eve/' => $content,
        '/store/' => $store, '/store2/' => $store, '/store2/pub-crawl-28/' => $store, '/store2/nye-pub-crawl-32' => $store) as $path => $html) {
        request($path, 'GET', array('utm_source' => 'test'));
        $_COOKIE['ktk_consent_example'] = 'ordinary-preference';
        $before = array($_GET, $_COOKIE, $_SERVER);
        $output = response($html);
        check($output === str_replace('</head>', $script . '</head>', $html), 'Single deferred asset ' . $path);
        check(substr_count($output, $script) === 1 && str_replace($script, '', $output) === $html, 'Exact inverse ' . $path);
        check(response($output) === $output, 'Duplicate transform ' . $path);
        check(array($_GET, $_COOKIE, $_SERVER) === $before, 'Request globals preserved ' . $path);
        request($path, 'HEAD');
        check(KTK_Navigation_Journey::eligible(), 'Public HEAD ' . $path);
    }
    request('/about-us/');
    foreach (array(
        'missing consent' => str_replace($consent, '', $content),
        'recovery' => str_replace('ktk-consent-bootstrap', 'ktk-consent-recovery', $content),
        'recovery alongside bootstrap' => str_replace('</head>', '<script id="ktk-consent-recovery"></script></head>', $content),
        'two bootstraps' => str_replace($consent, $consent . $consent, $content),
        'missing head end' => str_replace('</head>', '', $content),
        'missing body end' => str_replace('</body>', '', $content),
        'unknown theme' => str_replace('ktk-code-page', 'legacy', $content),
        'partial class' => str_replace('ktk-code-page', 'ktk-code-page-other', $content),
        'data attribute' => str_replace(' class=', ' data-class=', $content),
        'multiple documents' => $content . $content,
        'large response' => $content . str_repeat(' ', 2097152),
    ) as $reason => $html) {
        check(response($html) === $html, 'Preserve ' . $reason);
    }
    foreach (array('/store2/cart/', '/store/cart/', '/store2/checkout/', '/store2/checkout/123/', '/store2/confirmation/',
        '/store2/pub-crawl-28/data.json', '/store2/missing-id/', '/store2/invalid-0/', '/store2/product-28/private/',
        '/wp-json/ktk-storefront/v1/products/pub-crawl-28', '/wp-admin/', '/wp-login.php', '/api', '/api/private/',
        '/admin/', '/checkout/', '/cart/', '/my-account/', '/order/123/', '/account/') as $path) {
        request($path);
        check(response($store) === $store, 'Excluded route ' . $path);
    }
    request('/about-us/');
    $_SERVER['REQUEST_URI'] = $base ? '/about-us/' : '/staging/about-us/';
    check(response($content) === $content, 'Cross-environment request');
    foreach (array('POST', 'PUT', 'OPTIONS') as $method) {
        request('/about-us/', $method);
        check(response($content) === $content, $method);
    }
    foreach (array('preview', 'preview_id', 'preview_nonce', 'et_fb', '_wpnonce', 'rest_route') as $key) {
        request('/about-us/', 'GET', array($key => 'test'));
        check(response($content) === $content, 'Private query ' . $key);
    }
    foreach (array('HTTP_AUTHORIZATION', 'REDIRECT_HTTP_AUTHORIZATION', 'PHP_AUTH_USER', 'HTTP_X_WP_NONCE') as $header) {
        request('/about-us/');
        $_SERVER[$header] = 'test';
        check(response($content) === $content, 'Private header ' . $header);
    }
    foreach (array('wordpress_logged_in_', 'wordpress_sec_', 'wp-postpass_') as $prefix) {
        request('/about-us/');
        $_COOKIE[$prefix . 'fixture'] = 'test';
        check(response($content) === $content, 'Private cookie ' . $prefix);
    }
    request('/about-us/');
    $admin = true;
    check(response($content) === $content, 'Admin screen');
    $admin = false;
    $_SERVER['HTTP_HOST'] = 'other.example';
    check(response($content) === $content, 'Foreign host');
    request('/about-us/');
    $origin = 'https://other.example';
    check(response($content) === $content, 'Foreign site URL');
    $origin = ORIGIN;
}
// Set these last as WordPress flags persist for the lifetime of the CLI process.
if (($argv[1] ?? '') === '--rest') { define('REST_REQUEST', true); }
else { define('WP_ADMIN', true); }
foreach (array('', '/staging') as $base) {
    request('/about-us/');
    check(response($content) === $content, 'Admin or REST request with an ordinary public path');
}
if ($failures) { throw new RuntimeException(implode(PHP_EOL, $failures)); }
echo "Navigation hook checks passed: $checks\n";
