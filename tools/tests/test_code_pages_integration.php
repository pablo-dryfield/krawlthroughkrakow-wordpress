<?php
define('ABSPATH', dirname(__DIR__, 2));
$home = 'https://krawlthroughkrakow.com/staging';
$is_page = true;
$is_feed = false;
$is_embed = false;
function home_url($path) { global $home; return $home . $path; }
function site_url($path) { return ($GLOBALS['site'] ?? $GLOBALS['home']) . $path; }
function content_url($path) { global $home; return $home . '/wp-content' . $path; }
function is_page($slug) { global $is_page; return $is_page && $slug === 'how-to-join'; }
function is_feed() { global $is_feed; return $is_feed; }
function is_embed() { global $is_embed; return $is_embed; }
function add_action(...$args) {}
function esc_attr($value) { return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
function esc_html($value) { return esc_attr($value); }
function esc_url($value) { return esc_attr($value); }
function esc_js($value) { return addslashes($value); }
function admin_url($path) { return home_url('/wp-admin/' . $path); }
function rest_url($path) { return home_url('/wp-json/' . $path); }
function wp_salt($purpose) { return 'test-only'; }
function wp_create_nonce($action) { return 'test-only'; }
require ABSPATH . '/staging/wp-content/mu-plugins/ktk-code-pages.php';
$checks = 0;
function check($condition, $message) { global $checks; $checks++; if (!$condition) { throw new RuntimeException($message); } }
$_SERVER['REQUEST_URI'] = '/staging/about-us/how-to-join/';
check(ktk_pages_shortcode_is_replica_page(), 'Staging page selected');
$_SERVER['REQUEST_URI'] .= '?utm_source=test';
check(ktk_pages_shortcode_is_replica_page(), 'Query does not alter route');
foreach (array('/staging/', '/staging/store/', '/staging/store2/', '/staging/about-us/how-to-join-extra/', '/about-us/how-to-join/', '/staging/unknown/') as $path) {
    $_SERVER['REQUEST_URI'] = $path;
    check(!ktk_pages_shortcode_is_replica_page(), 'Unrelated route isolated: ' . $path);
}
$_SERVER['REQUEST_URI'] = '/staging/about-us/how-to-join/';
$home = 'https://krawlthroughkrakow.com';
check(!ktk_pages_shortcode_is_replica_page(), 'Never active on production');
$home = 'https://krawlthroughkrakow.com/staging';
$is_feed = true;
check(!ktk_pages_shortcode_is_replica_page(), 'Feed isolated');
$is_feed = false; $is_embed = true;
check(!ktk_pages_shortcode_is_replica_page(), 'Embed isolated');
$is_embed = false;
$_SERVER['HTTP_HOST'] = 'krawlthroughkrakow.com';
$legacy_brunch = '/staging/store/Bottomless-Brunch-p661114244';
check(ktk_pages_staging_brunch_alias($legacy_brunch) === home_url('/store2/bottomless-brunch-29/#book'), 'Approved exact staging brunch alias');
check(ktk_pages_staging_brunch_alias($legacy_brunch . '?utm_source=partner&gclid=example') === home_url('/store2/bottomless-brunch-29/?utm_source=partner&gclid=example#book'), 'Legacy attribution preserved, never invented');
foreach (array('/store/Bottomless-Brunch-p661114244', '/staging/store/', '/staging/store/cart/', '/staging/store/Bottomless-Brunch-p661114244/', '/staging/store/Other-p123', '/staging/store2/cart/', $legacy_brunch . "?x=\r\n") as $path) {
    check(null === ktk_pages_staging_brunch_alias($path), 'Other legacy/private/unsafe route is untouched');
}
$_SERVER['REQUEST_METHOD'] = 'POST';
check(null === ktk_pages_staging_brunch_alias($legacy_brunch), 'No commerce POST redirection');
$_SERVER['REQUEST_METHOD'] = 'HEAD';
check(null !== ktk_pages_staging_brunch_alias($legacy_brunch), 'HEAD shares safe GET redirect');
$_SERVER['REQUEST_METHOD'] = 'GET';
$home = 'https://krawlthroughkrakow.com';
check(null === ktk_pages_staging_brunch_alias($legacy_brunch), 'No production alias activation');
$home = 'https://krawlthroughkrakow.com/staging'; $GLOBALS['site'] = 'https://other.example/staging';
check(null === ktk_pages_staging_brunch_alias($legacy_brunch), 'Site identity required');
unset($GLOBALS['site']); $_SERVER['HTTP_HOST'] = 'other.example';
check(null === ktk_pages_staging_brunch_alias($legacy_brunch), 'Foreign host is excluded');
$_SERVER['HTTP_HOST'] = 'krawlthroughkrakow.com';
check(count(ktk_pages_registry()['routes']) === 116, 'Complete explicit registry');
$_SERVER['REQUEST_URI'] = '/staging/city-partners/?utm_source=partner';
check(ktk_pages_shortcode_is_replica_page(), 'Native partner directory is available on staging');
check(ktk_pages_page_policy(ktk_pages_definition())['x_robots_tag'] === 'noindex, nofollow', 'Staging directory stays private to crawlers');
check(ktk_pages_route_redirect('/city-partners') === array('target' => '/city-partners/', 'status' => 301), 'Directory canonical slash');
check(null === ktk_pages_route_entry('/city-partners/other/'), 'Directory subpaths are not claimed');
check(str_contains(ktk_pages_static_body(), 'href="' . home_url('/best-pub-crawls-in-europe/') . '"'), 'Staging guide destination');
foreach (ktk_pages_registry()['routes'] as $route => $entry) {
    $_SERVER['REQUEST_URI'] = '/staging' . $route;
    check(ktk_pages_shortcode_is_replica_page(), 'Explicit content route: ' . $route);
    check(ktk_pages_definition()['key'] === $entry['key'], 'Matching content definition');
}
$_SERVER['REQUEST_URI'] = '/staging/about-us/how-to-join/';
$body = ktk_pages_static_body();
foreach (array('HOW TO JOIN THE PUB CRAWL', '9 PM EVERY NIGHT', 'ADAM STATUE', '120 zl', 'RESERVE YOUR SPOT!', 'THE MEETING POINT', 'Follow us!', 'Contact us:') as $text) {
    check(str_contains($body, $text), 'Complete content: ' . $text);
}
check(str_contains($body, '18 or over') && str_contains($body, 'Bringing a valid ID is recommended'), 'Confirmed eligibility is rendered without inventing mandatory ID');
// P02-C01 owner review restores the production introduction with meeting/age inserts.
$intro_start = strpos($body, 'Joining the Crawl is easy!');
$meeting_start = strpos($body, 'The pub crawl starts at');
$questions_start = strpos($body, 'If you do have any questions at all');
$age_start = strpos($body, 'Guests must be');
check(false !== $intro_start && false !== $meeting_start && false !== $questions_start && false !== $age_start && $intro_start < $meeting_start && $meeting_start < $questions_start && $questions_start < $age_start, 'Owner-selected introduction and meeting/age paragraph order');
check(str_contains($body, '120 zl') && !str_contains(strtolower($body), 'wristband'), 'Owner-selected main-product price without obsolete wristband instructions');
check(!preg_match('/<script\b|\son\w+\s*=/i', $body), 'No captured scripts/handlers');
check(!str_contains($body, '__KTK_'), 'All portable tokens resolved');
check(!preg_match('#href="https://krawlthroughkrakow.com/(?!staging/)#', $body), 'All internal navigation remains in staging');
check(str_contains($body, '/staging/store2/pub-crawl-28/#book'), 'Correct staging booking target');
check(substr_count($body, 'data-ktk-embed-src=') === 2 && substr_count($body, 'src="about:blank"') === 2, 'Map requests withheld before consent');
check(!preg_match('/codex-test|test-click-id|utm_source=/i', $body), 'No test attribution baked into links');
$head = ktk_pages_required_head_html('');
foreach (array('ktk-gtm-loader', 'ktk-google-ads-loader', 'ktk-clarity-loader', 'ktk-iubenda-widget', 'google-site-verification') as $id) check(substr_count($head, $id) === 1, 'One integration: ' . $id);
$foreign = '<script src="https://example.test/unrelated.js"></script>';
check(ktk_pages_filter_hook_html($foreign) === $foreign, 'Unrelated integration retained');
check(ktk_pages_filter_hook_html('<script src="/wp-content/themes/Divi/runtime.js"></script>') === '', 'Divi runtime removed');
$home = 'https://krawlthroughkrakow.com';
check(ktk_pages_filter_hook_html($foreign) === $foreign, 'No production integration filtering');
check(!ktk_pages_is_production_enabled(), 'Production requires explicit opt-in');
define('KTK_CODE_PAGES_PRODUCTION_ENABLED', true);
$_SERVER['REQUEST_URI'] = '/city-partners/';
check(ktk_pages_shortcode_is_replica_page(), 'Native partner page is available on enabled production');
check(ktk_pages_page_policy(ktk_pages_definition())['canonical'] === array(home_url('/city-partners/')), 'City Partners production canonical');
$partners_body = ktk_pages_nojs_navigation_body(ktk_pages_static_body(), home_url('/'));
check(substr_count($partners_body, '<h1') === 1 && str_contains($partners_body, 'id="cp-map" hidden'), 'Directory placeholder and title available before activation');
check(!str_contains($partners_body, '<iframe') && !str_contains($partners_body, '__KTK_'), 'No partner requests or unresolved tokens in initial page');
$_SERVER['REQUEST_URI'] = '/best-pub-crawls-in-europe/';
check(str_contains(ktk_pages_static_body(), 'href="' . home_url('/city-partners/') . '"'), 'Production Europe guide links to the directory');
foreach (ktk_pages_registry()['routes'] as $route => $entry) {
    $_SERVER['REQUEST_URI'] = $route;
    check(ktk_pages_shortcode_is_replica_page(), 'Opted-in production route: ' . $route);
    $page = ktk_pages_definition();
    $policy = ktk_pages_page_policy($page);
    check($policy['robots'] === array(array('name' => 'robots', 'content' => 'max-image-preview:large')), 'Preserve source indexing policy');
    check(null === $policy['x_robots_tag'], 'Do not copy staging noindex header to production');
    check($policy['canonical'] === ('post-krakow-team-building-activities' === $entry['key'] ? array() : array(home_url($route))), 'Preserve source canonical presence/value');
}
foreach (array('/', '/store/', '/store2/', '/wp-admin/', '/wp-json/', '/unknown/', '/staging/contact/') as $route) {
    $_SERVER['REQUEST_URI'] = $route;
    check(!ktk_pages_shortcode_is_replica_page(), 'Opt-in still excludes protected routes: ' . $route);
}
$_SERVER['REQUEST_URI'] = '/contact/';
foreach (array('http://krawlthroughkrakow.com', 'https://example.test', 'https://krawlthroughkrakow.com/clone', 'https://krawlthroughkrakow.com:444') as $invalid_home) {
    $home = $invalid_home;
    check(!ktk_pages_shortcode_is_replica_page(), 'Production opt-in is bound to canonical site: ' . $home);
}
$home = 'https://krawlthroughkrakow.com';
$_SERVER['HTTP_HOST'] = 'www.krawlthroughkrakow.com';
check(!ktk_pages_shortcode_is_replica_page(), 'Leave hostname aliases to the existing WordPress redirect');
$_SERVER['HTTP_HOST'] = 'krawlthroughkrakow.com';
$is_feed = true;
check(!ktk_pages_shortcode_is_replica_page(), 'Production feed isolated');
$is_feed = false; $is_embed = true;
check(!ktk_pages_shortcode_is_replica_page(), 'Production embed isolated');
$is_embed = false;
$home = 'https://krawlthroughkrakow.com/staging';
$_SERVER['REQUEST_URI'] = '/staging/contact/';
check(ktk_pages_page_policy(ktk_pages_definition())['robots'][0]['content'] === 'noindex, nofollow', 'Staging stays noindex even with production opt-in');
$font_registry = ktk_pages_registry(); $font_targets = array(); $font_preserved = 0;
$asset = ABSPATH . '/staging/wp-content/mu-plugins/ktk-code-pages-assets/';
$base = 'https://krawlthroughkrakow.com/staging/wp-content/mu-plugins/ktk-code-pages-assets/';
foreach ($font_registry['routes'] as $route => $entry) {
    $page = require $asset . $entry['file'];
    $html = ktk_pages_font_preload_html($page, $base);
    if (!ktk_pages_variable_fonts_enabled($page['css'] ?? null)) {
        check('' === $html, 'Every other actual route must emit no preload: ' . $route); $font_preserved++; continue;
    }
    $font_targets[] = $route;
    check(is_string($page['key']) && is_string($page['css']), 'Exact eligible compiled page identity');
    $dom = new DOMDocument(); @$dom->loadHTML('<!doctype html><html><head>' . $html . '</head><body></body></html>');
    $links = $dom->getElementsByTagName('link'); check(1 === $links->length, 'One native preload reuses the variable file for all original weights');
    foreach ($links as $i => $link) {
        check('preload' === $link->getAttribute('rel') && 'font' === $link->getAttribute('as') && 'font/woff2' === $link->getAttribute('type') && 'anonymous' === $link->getAttribute('crossorigin'), 'Font destination and matching anonymous CORS');
        $font = '../ktk-homepage-assets/montserrat-variable-latin.woff2';
        check($base . $font === $link->getAttribute('href') && false === strpos($link->getAttribute('href'), '?'), 'Exact shared font URL without duplicate cache variant');
        $css = ktk_pages_variable_font_html($page['css'], $base . '../ktk-homepage-assets/'); check(false !== strpos($css, $base . $font), 'The preload and every normal weight reuse the actual late-face URL');
        check('wOF2' === substr(file_get_contents($asset . $font), 0, 4), 'Reviewed variable font format retained');
    }
    check(ktk_pages_font_preload_html($page, '/ktk-code-pages-assets/') === str_replace($base, '/ktk-code-pages-assets/', $html), 'Local preview uses identical link attributes and original unversioned URLs');
}
foreach (array(array(), array('key' => 'post-krakow-safety-guide-other'), array('key' => 'POST-KRAKOW-SAFETY-GUIDE'), array('key' => 'pub-crawl-28')) as $other) { check('' === ktk_pages_font_preload_html($other, $base), 'Absent, similar or booking page keys emit nothing'); }
check(count($font_registry['routes']) === 116 && count($font_targets) === 113 && $font_preserved === 3, 'Exact complete route census; retained archive and Halloween typography');
$icon_targets = 0; $full_icon_targets = 0;
foreach ($font_registry['routes'] as $route => $entry) {
    $page = require $asset . $entry['file'];
    $icons = ktk_pages_icon_font_html($page['css'], '/home-fonts/', '/content-fonts/');
    check(false === strpos($icons, '__KTK_'), 'No unresolved icon font placeholders: ' . $route);
    check(false === strpos($icons, '<script'), 'Icon delivery is CSS only: ' . $route);
    if ('' !== $icons) {
        $icon_targets++;
        check(1 === substr_count($icons, 'id="ktk-content-icon-fonts"') && false !== strpos($icons, 'unicode-range: U+E07B, U+F262;'), 'One bounded original-glyph declaration: ' . $route);
        if (false !== strpos($icons, '/home-fonts/etmodules-full.woff2')) { $full_icon_targets++; }
    }
}
check($icon_targets === 32 && $full_icon_targets === 22, 'Exact icon route census; existing smaller subsets retained');

$nye_preload = ktk_pages_image_preload_html(array('key'=>'new-years-eve'));
check(substr_count($nye_preload, 'rel="preload"') === 3 && substr_count($nye_preload, 'fetchpriority="high"') === 3, 'Only the hero photograph gets the three mutually exclusive priority hints');
check(str_contains($nye_preload, '(max-width: 480px)') && str_contains($nye_preload, '(min-width: 481px) and (max-width: 767px)') && str_contains($nye_preload, '(min-width: 768px)') && str_contains($nye_preload, 'nye-fireworks-phone-824-d54967326841.avif') && !str_contains($nye_preload, 'image/webp'), 'Phone crop and original wider AVIF hints preserve breakpoints without duplicating fallback downloads');
check(ktk_pages_image_preload_html(array('key'=>'how-to-join')) === '' && ktk_pages_image_preload_html(array()) === '', 'No image preload on other pages');
// Real How to Join source/route boundary and complete body inverse.
$nav_context = array($home, $GLOBALS['site'] ?? null, $_SERVER, $_GET);
$home = 'https://krawlthroughkrakow.com/staging'; $GLOBALS['site'] = $home;
$_SERVER['REQUEST_METHOD'] = 'GET'; $_SERVER['REQUEST_URI'] = '/staging/about-us/how-to-join/'; $_SERVER['QUERY_STRING'] = ''; $_GET = array();
$nav_page = require $asset . 'pages/how-to-join.php';
$nav_body = '<header id="main-header"><div id="et-top-navigation"><ul id="top-menu"></ul><ul id="mobile_menu"></ul></div></header><main>Original content</main>';
$nav_result = ktk_pages_how_to_join_navigation_body($nav_body, $nav_page);
check($nav_result !== $nav_body && substr_count($nav_result, 'id="ktk-how-to-join-early-navigation"') === 1, 'Current complete How to Join sources select one early initializer');
check(preg_replace('~<script id="ktk-how-to-join-early-navigation"[^>]*>.*?</script>~s', '', $nav_result) === $nav_body, 'Complete body inverse; every original byte remains');
check(ktk_pages_how_to_join_navigation_body($nav_result, $nav_page) === $nav_result, 'Early navigation is idempotent');
check(str_contains($nav_result, 'nowprocket data-cfasync="false"') && !str_contains($nav_result, "document.addEventListener('DOMContentLoaded',initialize,{once:true})"), 'Initial layout runs after the header; original event listeners retain their normal runtime ordering');
foreach (array('key', 'route', 'main_file', 'shell_file', 'css') as $field) { $wrong = $nav_page; $wrong[$field] = 'unreviewed'; check(ktk_pages_how_to_join_navigation_body($nav_body, $wrong) === $nav_body, 'Unknown How to Join metadata retains original body: ' . $field); }
$home = 'https://krawlthroughkrakow.com'; $GLOBALS['site'] = $home;
check(ktk_pages_how_to_join_navigation_body($nav_body, $nav_page) === $nav_body, 'This enhancement is inactive in production');
$home = 'https://krawlthroughkrakow.com/staging'; $GLOBALS['site'] = $home;
$_SERVER['REQUEST_METHOD'] = 'POST'; check(ktk_pages_how_to_join_navigation_body($nav_body, $nav_page) === $nav_body, 'No POST enhancement'); $_SERVER['REQUEST_METHOD'] = 'GET';
$_SERVER['QUERY_STRING'] = 'preview=1'; check(ktk_pages_how_to_join_navigation_body($nav_body, $nav_page) === $nav_body, 'Query-bearing context retains normal original navigation'); $_SERVER['QUERY_STRING'] = '';
foreach (array(str_replace('id="main-header"', 'id="other-header"', $nav_body), $nav_body . '<header id="main-header"></header>', str_replace('id="mobile_menu"', 'id="other-menu"', $nav_body)) as $wrong) { check(ktk_pages_how_to_join_navigation_body($wrong, $nav_page) === $wrong, 'Incomplete or duplicate header is not enhanced'); }
check(ktk_pages_how_to_join_navigation_body(null, $nav_page) === null && ktk_pages_how_to_join_navigation_body($nav_body, null) === $nav_body, 'Unexpected input types remain untouched');
$untouched_navigation_routes = 0;
foreach ($font_registry['routes'] as $entry) {
    $other_page = require $asset . $entry['file'];
    if ($other_page['key'] === 'how-to-join') { continue; }
    check(ktk_pages_how_to_join_navigation_body($nav_body, $other_page) === $nav_body, 'Other registered page retains exact body: ' . $other_page['key']);
    $untouched_navigation_routes++;
}
check($untouched_navigation_routes === 115, 'Complete other-route navigation census remains unchanged');
// Select complete original400 faces only when every reviewed source and public request matches.
$font_name = 'styles/how-to-join-passion-400-bb49e67cc03b.css';
check(ktk_pages_font_resilience_stylesheet($nav_page) === $font_name, 'Current How to Join sources select the two complete original400 faces');
foreach ($font_registry['routes'] as $entry) {
    $other = require $asset . $entry['file'];
    if ($other['key'] !== 'how-to-join') { check(ktk_pages_font_resilience_stylesheet($other) === 'font-resilience.css', 'All other font stylesheet choices remain: ' . $other['key']); }
}
$font_server = $_SERVER;
foreach (array('REQUEST_METHOD'=>'POST','REQUEST_URI'=>'/staging/about-us/how-to-join/?x=1','HTTP_HOST'=>'other.example','QUERY_STRING'=>'x=1','HTTP_AUTHORIZATION'=>'Bearer test','HTTP_X_WP_NONCE'=>'test') as $field=>$value) {
    $_SERVER[$field]=$value; check(ktk_pages_font_resilience_stylesheet($nav_page)==='font-resilience.css','Private or unreviewed font request keeps original: '.$field); $_SERVER=$font_server;
}
$_COOKIE=array('test'=>'1'); check(ktk_pages_font_resilience_stylesheet($nav_page)==='font-resilience.css','Cookie context retains full stylesheet'); $_COOKIE=array();
$home='https://krawlthroughkrakow.com'; $GLOBALS['site']=$home;
check(ktk_pages_font_resilience_stylesheet($nav_page)==='font-resilience.css','Staging font manifest never activates in production');
$home='https://krawlthroughkrakow.com/staging'; $GLOBALS['site']=$home;
$font_temp=sys_get_temp_dir().'/ktk-font-'.bin2hex(random_bytes(6)).'/'; mkdir($font_temp,0700,true);
$font_manifest=json_decode(file_get_contents($asset.'how-to-join-fonts.json'),true);
$font_inputs=array_merge(array('how-to-join-fonts.json'),array_keys($font_manifest['sources']),array($font_name));
try {
    foreach($font_inputs as $name){if(!is_dir(dirname($font_temp.$name)))mkdir(dirname($font_temp.$name),0700,true);copy($asset.$name,$font_temp.$name);}
    check(is_array(ktk_pages_how_to_join_font_bundle($font_temp)),'Exact copied bundle validates through actual renderer');
    foreach($font_inputs as $name){$bytes=file_get_contents($font_temp.$name);file_put_contents($font_temp.$name,$bytes.' ');check(null===ktk_pages_how_to_join_font_bundle($font_temp),'Changed source fails closed: '.$name);file_put_contents($font_temp.$name,$bytes);unlink($font_temp.$name);check(null===ktk_pages_how_to_join_font_bundle($font_temp),'Missing source fails closed: '.$name);file_put_contents($font_temp.$name,$bytes);}
    if(PHP_OS_FAMILY!=='Windows'){unlink($font_temp.$font_name);symlink($asset.$font_name,$font_temp.$font_name);check(null===ktk_pages_how_to_join_font_bundle($font_temp),'Linked source fails closed');}
} finally {
    foreach(array_reverse($font_inputs)as$name){if(is_file($font_temp.$name)||is_link($font_temp.$name))unlink($font_temp.$name);}
    foreach(array('pages','content','shells','styles')as$directory){rmdir($font_temp.$directory);}rmdir($font_temp);
}
list($home, $nav_site, $_SERVER, $_GET) = $nav_context;
if ($nav_site === null) { unset($GLOBALS['site']); } else { $GLOBALS['site'] = $nav_site; }

echo "Code page integration: {$checks}/{$checks} passed\n";
