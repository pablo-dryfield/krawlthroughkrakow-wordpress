<?php
/** Offline checks for the final WordPress response transform, with no hosting or API calls. */
if (PHP_SAPI !== 'cli') { exit(1); }
const ABSPATH = __DIR__ . '/../staging/';
const MU = ABSPATH . 'wp-content/mu-plugins/';
function add_action($name, $handler, $priority) {
    if ($name !== 'muplugins_loaded' || $priority !== -10002) { throw new RuntimeException('Unexpected hook'); }
    $GLOBALS['hook'] = $handler;
}
function home_url($path) { return 'https://krawlthroughkrakow.com' . $GLOBALS['base'] . $path; }
function content_url($path) { return home_url('/wp-content' . $path); }
function wp_json_encode($v, $flags) { return json_encode($v, $flags); }
function esc_url($v) { return htmlspecialchars($v, ENT_QUOTES); }
function esc_html($v) { return htmlspecialchars($v, ENT_QUOTES); }
function ktk_homepage_seasonal_hero() { return '<div id="unchanged-seasonal-hero"></div>'; }
function ktk_homepage_hero_calendar($instant) { return array('year' => 2026); }
function ktk_homepage_hero_offer_facts() { return array('regularTime' => '9 PM'); }
function ktk_homepage_meeting_map_attributes($name = '') { return 'href="https://maps.app.goo.gl/xgdUD4eQQCDhtPXq6"'; }
function check($ok, $what) {
    if (!$ok) { throw new RuntimeException($what); }
    ++$GLOBALS['checks'];
}
require MU . 'ktk-highlight-video.php';
require MU . 'ktk-homepage-assets/reviews.php';
require MU . 'ktk-homepage-assets/parity-seasonal-content.php';
$_SERVER['HTTP_HOST'] = 'krawlthroughkrakow.com';
$_SERVER['REQUEST_METHOD'] = 'GET';
$base = '';
$checks = 0;
if (($argv[1] ?? '') === '--render') {
    if (($argv[3] ?? '') === 'staging') { $base = '/staging'; }
    echo KTK_Highlight_Video::render(stream_get_contents(STDIN), $argv[2] ?? '');
    exit;
}
foreach (array('', '/staging') as $base) {
    $paths = array('/' => 'home', '/new-years-eve/' => 'nye', '/store2/' => 'store', '/store2/pub-crawl-28/' => 'store',
        '/store2/nye-pub-crawl-32/' => 'store', '/store2/another-experience-999/' => 'store',
        '/store2/cart/' => '', '/store2/checkout/' => '', '/store2/checkout/123/' => '', '/contact/' => '',
        '/wp-json/ktk-storefront/v1/products/pub-crawl-28' => '', '/wp-admin/' => '', '/about-us/' => '');
    foreach ($paths as $path => $route) {
        $_SERVER['REQUEST_URI'] = $base . $path . '?utm_source=test';
        check(KTK_Highlight_Video::route() === $route, $path);
    }
    $_SERVER['REQUEST_URI'] = $base ? '/' : '/staging/';
    check(KTK_Highlight_Video::route() === '', 'Cross-environment route');
    $_SERVER['REQUEST_URI'] = $base . '/';
    $_SERVER['REQUEST_METHOD'] = 'POST';
    check(KTK_Highlight_Video::route() === '', 'POST');
    $_SERVER['REQUEST_METHOD'] = 'GET';
    $_SERVER['HTTP_HOST'] = 'other.example';
    check(KTK_Highlight_Video::route() === '', 'Other host');
    $_SERVER['HTTP_HOST'] = 'krawlthroughkrakow.com';
    $start = '<!doctype html><html><head><script id="ktk-consent-bootstrap">window.test=true;</script>';
    $end = '<form id="unchanged"></form><script id="booking"></script></body></html>';
    $home = $start . '</head><body class="ktk-homepage-standalone">' . ktk_homepage_static_body() . $end;
    $boundary = '<!--ktk-home-highlight-end-->';
    $legacy = '<div class="et_pb_module et_pb_blurb et_pb_blurb_6 fallback"></div>';
    foreach (array('', $boundary . $boundary, $boundary . $legacy) as $ambiguous) {
        $incomplete = str_replace($boundary, $ambiguous, $home);
        check(KTK_Highlight_Video::render($incomplete, 'home') === $incomplete, 'Unknown or duplicate gallery boundary');
    }
    $previous = KTK_Highlight_Video::render(str_replace($boundary, $legacy, $home), 'home');
    check(str_contains($previous, 'data-ktk-video="home_cover"') && str_contains($previous, $legacy), 'Preserve legacy schedule during upgrades');
    $nye = $start . '<style id="ktk-embed-preview-styles">.example{}</style><script id="ktk-embed-preview-script"></script>'
        . '</head><body data-ktk-page="new-years-eve">' . file_get_contents(MU . 'ktk-code-pages-assets/content/new-years-eve.html') . $end;
    $store = $start . '</head><body class="ktk-storefront-page"><div id="ktk-storefront-root"></div>' . $end;
    foreach (array('home' => $home, 'nye' => $nye, 'store' => $store) as $route => $html) {
        $out = KTK_Highlight_Video::render($html, $route);
        check(substr_count($out, 'id="ktk-highlight-video"') === 1, 'Missing installation ' . $route);
        check(str_starts_with($out, $start) && str_contains($out, '<form id="unchanged"></form><script id="booking"></script>'), 'Preserve consent and form');
        check(KTK_Highlight_Video::render($out, $route) === $out, 'Duplicate transform');
        check(!str_contains($out, '<video ') && !str_contains($out, 'as="video"'), 'No early player');
        check(!str_contains($out, 'uyoNnHguaOc') && !str_contains($out, 'ktk-embed-preview-script'), 'Old embed');
        if ($route === 'home') {
            check(!str_contains($out, $boundary) && !str_contains($out, 'et_pb_gallery_0 '), 'Replace the entire home gallery');
            $last = -1;
            foreach (array('data-book="inclusions-ticket"', 'id="crawl-details"', 'data-book="inclusions-reserve"', 'data-ktk-video="home_cover"', 'id="story"') as $marker) {
                $position = strpos($out, $marker);
                check($position !== false && $position > $last, 'Home section order at ' . $marker);
                $last = $position;
            }
        }
        if ($route === 'store') {
            check(str_contains($out, 'ktk:product-video') && !str_contains($out, '.mp4') && !str_contains($out, 'fetch('), 'Deferred product event');
        } else {
            check(str_contains($out, content_url('/mu-plugins/ktk-highlight-video-assets/cover-' . ($route === 'home' ? 'square' : 'confetti') . '.avif?v=')), 'Cover');
            check(str_contains($out, 'button.ktkreel i {font-style:normal;'), 'Play icon must not load the italic font');
            check(str_contains($out, 'data-ktk-video="' . $route . '_cover"'), 'Placement');
            check(str_contains($out, $route === 'home' ? 'unchanged-seasonal-hero' : 'data-ktk-event-link="2"'), 'CTA preserved');
        }
        foreach (array(str_replace('ktk-consent-bootstrap', 'ktk-consent-recovery', $html), str_replace('</head>', '', $html), $html . $html) as $invalid) {
            check(KTK_Highlight_Video::render($invalid, $route) === $invalid, 'Unknown response');
        }
    }
    foreach (array('home' => str_replace('et_pb_gallery_0 ', 'unknown ', $home), 'nye' => str_replace('uyoNnHguaOc', 'another', $nye)) as $route => $html) {
        check(KTK_Highlight_Video::render($html, $route) === $html, 'Unknown source');
    }
    $extra = str_replace($end, '<iframe data-ktk-map-src="https://example.org"></iframe>' . $end, $nye);
    $out = KTK_Highlight_Video::render($extra, 'nye');
    check(str_contains($out, 'ktk-embed-preview-script') && str_contains($out, 'ktk-film-nye'), 'Preserve unrelated embed');
    ob_start();
    $hook();
    echo $home;
    ob_end_flush();
    check(ob_get_clean() === KTK_Highlight_Video::render($home, 'home'), 'Actual outer hook');
}
echo "Highlight response checks passed: $checks\n";
