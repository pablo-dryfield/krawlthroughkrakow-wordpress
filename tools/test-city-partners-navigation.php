<?php
/** Offline checks for the final public response, independent of the WordPress database. */
define('ABSPATH', dirname(__DIR__));
$mu = ABSPATH . '/staging/wp-content/mu-plugins/';
function add_action(...$args) {}
function is_admin() { return false; }
function home_url($path) { return rtrim($GLOBALS['root'], '/') . $path; }
function check($ok, $label) {
    if (!$ok) { throw new RuntimeException($label); }
    $GLOBALS['checks']++;
}
$checks = 0;
require $mu . 'ktk-city-partners-navigation.php';
$base = $mu . 'ktk-code-pages-assets/';
require $base . 'nojs-navigation.php';
$routes = (require $base . 'registry.php')['routes'];
$routes['/city-partners/'] = array('file'=>'city-partners.php');
function filter_response($route, $html) {
    $_SERVER['REQUEST_URI'] = parse_url(home_url($route), PHP_URL_PATH) . '?utm_medium=referral';
    $_SERVER['HTTP_HOST'] = 'krawlthroughkrakow.com';
    $_SERVER['REQUEST_METHOD'] = 'GET';
    ob_start();
    $level = ob_get_level();
    KTK_City_Partners_Navigation::start();
    echo $html;
    if (ob_get_level() > $level) { ob_end_flush(); }
    return ob_get_clean();
}
foreach (array('https://krawlthroughkrakow.com/', 'https://krawlthroughkrakow.com/staging/') as $root) {
    $link = '<a href="' . $root . 'city-partners/">City Partners</a>';
    foreach ($routes as $route => $entry) {
        $page = require $base . $entry['file'];
        $shell = file_get_contents($base . $page['shell_file']);
        $body = str_replace('__KTK_PAGE_MAIN_CONTENT__', file_get_contents($base . $page['main_file']), $shell);
        $body = ktk_pages_nojs_navigation_body(str_replace('__KTK_HOME_URL__', $root, $body), $root);
        $source = '<html><head></head><body class="page ktk-code-page">' . $body . '</body></html>';
        $result = filter_response($route, $source);
        check(substr_count($result, 'class="menu-item menu-item-type-custom menu-item-object-custom menu-item-city-partners">' . $link) === 2, $route . ' menus');
        check(str_contains($result, '<div id="footer-info">' . $link), $route . ' footer');
        check(str_contains($result, '<li>' . $link . '</li>'), $route . ' no JS');
        check(filter_response($route, $result) === $result, $route . ' idempotence');
        check(substr_count($result, '<form') === substr_count($source, '<form'), $route . ' forms');
        check(substr_count($result, '<script') === substr_count($source, '<script'), $route . ' scripts');
    }
    $store = '<html><head></head><body class="ktk-storefront-page"><div id="main-content" class="ktk-storefront-main"><div id="ktk-storefront-root"></div></div></body></html>';
    foreach (array('/store2/', '/store2/pub-crawl-28/', '/store2/nye-pub-crawl-32/') as $route) {
        $result = filter_response($route, $store);
        check(str_contains($result, '</div></div><footer id="main-footer" class="ktk-partner-footer">' . $link), 'Outside the storefront application');
        check(filter_response($route, $result) === $result, $route . ' idempotence');
    }
    foreach (array('/store2/checkout/', '/store2/cart/', '/store2/success/', '/wp-admin/', '/wp-json/', '/my-account/') as $route) {
        check(filter_response($route, $store) === $store, $route . ' excluded');
    }
    check(filter_response('/', '<html><head></head><body>Other</body></html>') === '<html><head></head><body>Other</body></html>', 'Leave other templates alone');
}
echo "City Partners navigation: $checks passed\n";
