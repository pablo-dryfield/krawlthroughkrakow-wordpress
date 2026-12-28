<?php
define('ABSPATH', dirname(__DIR__, 2));
function add_action(...$args) {}
$home_base = 'https://krawlthroughkrakow.com/staging';
$site_base = 'https://krawlthroughkrakow.com';
function home_url($path) { global $home_base; return $home_base . $path; }
function site_url($path) { global $site_base; return $site_base . $path; }
function content_url($path) { return home_url('/wp-content' . $path); }
function esc_attr($value) { return htmlspecialchars((string) $value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
function esc_html($value) { return esc_attr($value); }
function esc_url($value) { return esc_attr($value); }
$hero_staging = true;
function ktk_homepage_is_staging() { global $hero_staging; return $hero_staging; }
function ktk_homepage_asset($file) { return '/assets/' . $file; }
function ktk_homepage_product_url($slug) { return home_url('/store2/' . $slug . '/#book'); }
function ktk_homepage_icon($name, $class) { return '<svg class="' . esc_attr($class) . '"></svg>'; }
function ktk_homepage_review_sources() { return array(); }
require ABSPATH . '/staging/wp-content/mu-plugins/ktk-homepage-assets/hero.php';
require ABSPATH . '/staging/wp-content/mu-plugins/ktk-code-pages.php';
$assets = ABSPATH . '/staging/wp-content/mu-plugins/ktk-code-pages-assets/';
$page = require $assets . 'pages/new-years-eve.php';
$body = str_replace('__KTK_PAGE_MAIN_CONTENT__', file_get_contents($assets . $page['main_file']), file_get_contents($assets . $page['shell_file']));
$checks = 0;
function verify($pass, $name) { global $checks; $checks++; if (!$pass) { throw new RuntimeException($name); } }
function parse_markup($html) { $dom = new DOMDocument(); @$dom->loadHTML('<?xml encoding="UTF-8">' . $html); return new DOMXPath($dom); }

verify($page['event_promotion']['ends_at'] === 1798801200, 'Exact owner-approved noon epoch');
verify(count($page['event_promotion']['replacements']) === 11, 'Complete countdown/eight links/two copy targets');
foreach (array(1798757999, 1798758000, 1798758001, 1798801199, 1798801200, 1798801201, 1830337200) as $timestamp) {
    $hero_expired = $timestamp >= 1798758000;
    $expired = $timestamp >= 1798801200;
    verify(ktk_homepage_nye_promotion_expired($timestamp) === $hero_expired, 'Homepage ends at Warsaw midnight');
    verify(ktk_pages_event_promotion_expired($page, $timestamp) === $expired, 'Page boundary');
    $hero = parse_markup(ktk_homepage_seasonal_hero($timestamp));
    verify($hero->query('//*[@class="ktk-hero-times"]')->length === ($hero_expired ? 0 : 1), 'Hero group visibility');
    verify($hero->query('//a[@data-product-id="28" and contains(@href,"pub-crawl-28/")]')->length === 1, 'Regular crawl remains bookable');
    verify($hero->query('//a[@data-product-id="32"]')->length === ($hero_expired ? 0 : 1), 'No past-product booking identity');
    verify($hero->query('//a[@data-product-id="32" and @href="https://krawlthroughkrakow.com/staging/store2/nye-pub-crawl-32/"]')->length === ($hero_expired ? 0 : 1), 'NYE hero opens product top without booking fragment');
    verify($hero->query('//a[@data-product-id="28" and @href="https://krawlthroughkrakow.com/staging/store2/pub-crawl-28/#book"]')->length === 1, 'Main crawl keeps booking fragment');
    verify($hero->query('//article[@data-campaign]')->length === ($hero_expired ? 0 : 1), 'Regular hero replaces the seasonal panel');
    verify($hero->query('//*[@data-ktk-promotion-ends="1798758000"]')->length === ($hero_expired ? 0 : 1), 'Cached NYE sale follows the homepage midnight deadline');
    verify($hero->query('//*[local-name()="text" and text()="2027"]')->length === ($hero_expired ? 0 : 1), 'Welcome flag disappears at midnight');
    $rendered = ktk_pages_event_promotion_body($body, $page, $timestamp);
    $dom = parse_markup($rendered);
    verify($dom->query('//h1')->length === 1, 'One actual page H1');
    verify($dom->query('//*[@id="nye-updates" and not(ancestor::template)]')->length === ($expired ? 1 : 0), 'Future notice state');
    verify($dom->query('//a[contains(@href,"store2/nye-pub-crawl-32/")]')->length === ($expired ? 0 : 8), 'All eight event booking destinations transition');
    verify($dom->query('//a[@data-ktk-event-link and contains(@href,"new-years-eve/#nye-updates")]')->length === ($expired ? 8 : 0), 'All eight current-date updates destinations');
    verify($dom->query('//*[contains(concat(" ",normalize-space(@class)," ")," et_pb_countdown_timer ")]')->length === ($expired ? 0 : 1), 'Past countdown becomes useful notice');
    $head = ktk_pages_event_page_state($page, $timestamp);
    verify(str_contains($head['description'], 'Next dates are to be announced') === $expired, 'Server metadata matches visible state');
    verify(str_contains($head['metadata'], 'Next dates are to be announced') === $expired, 'Sharing metadata state');
    verify(ktk_pages_event_promotion_body($rendered, $page, $timestamp) === $rendered, 'Server transition is idempotent');
    if (!$expired) { verify($rendered === $body && $head === $page, 'Before-cutoff markup and head remain exact'); }
}
foreach (array(null, 'invalid', 1798801200.0) as $invalid) {
    if (null === $invalid) { continue; }
    foreach (array('hero', 'page') as $kind) {
        try { if ('hero' === $kind) { ktk_homepage_nye_promotion_expired($invalid); } else { ktk_pages_event_promotion_expired($page, $invalid); } verify(false, 'Reject ambiguous timestamp'); }
        catch (InvalidArgumentException $error) { verify(true, 'Explicit timestamp guard'); }
    }
}
$other = $page; $other['key'] = 'how-to-join';
verify(ktk_pages_event_promotion_body($body, $other, 1798801201) === $body, 'Unrelated page is byte-identical');
$stale = $page; $stale['event_promotion']['replacements'][10][0] = 'A changed final target';
try { ktk_pages_event_promotion_body($body, $stale, 1798801201); verify(false, 'Stale source must stop'); }
catch (RuntimeException $error) { verify(true, 'Stale source rejected before any replacement'); }
$guide = require $assets . 'pages/post-new-years-eve-in-krakow.php';
$guide_body = str_replace('__KTK_PAGE_MAIN_CONTENT__', file_get_contents($assets . $guide['main_file']), file_get_contents($assets . $guide['shell_file']));
$original_guide = parse_markup($guide_body);
verify($guide['event_promotion']['ends_at'] === 1798801200 && count($guide['event_promotion']['replacements']) === 1, 'Guide has one exact same-cutoff control');
verify(!isset($guide['event_promotion']['expired_head']), 'Guide does not invent a new Article head');
foreach (array(1798801199, 1798801200, 1798801201, 1830337200) as $timestamp) {
    $expired = $timestamp >= 1798801200;
    $rendered = ktk_pages_event_promotion_body($guide_body, $guide, $timestamp);
    $dom = parse_markup($rendered);
    verify(ktk_pages_event_promotion_expired($guide, $timestamp) === $expired, 'Guide boundary');
    verify($expired || $rendered === $guide_body, 'Guide before-cutoff source is exact');
    verify($dom->query('//h2[@id="book-nye"]/a')->length === 1, 'Guide meaningful heading/anchor preserved');
    verify($dom->query('//h2[@id="book-nye"]/a[contains(@href,"store2/nye-pub-crawl-32/")]')->length === ($expired ? 0 : 1), 'Guide checkout is current only');
    verify($dom->query('//h2[@id="book-nye"]/a[contains(@href,"new-years-eve/#nye-updates") and text()="Next NYE dates to be announced"]')->length === ($expired ? 1 : 0), 'Guide future label and information destination');
    verify($dom->query('//h1')->length === 1, 'Guide keeps sole article H1');
    verify($dom->query('//img')->length === $original_guide->query('//img')->length, 'Guide images preserved');
    verify($dom->query('//a[contains(@href,"pub-crawl-28/")]')->length === $original_guide->query('//a[contains(@href,"pub-crawl-28/")]')->length, 'Regular guide destinations unchanged');
    verify(ktk_pages_event_page_state($guide, $timestamp) === $guide, 'Guide title/byline/dates/descriptions/sharing/schema remain exact');
    verify(ktk_pages_event_promotion_body($rendered, $guide, $timestamp) === $rendered, 'Guide server transition is idempotent');
}
$other_guide = $guide; $other_guide['key'] = 'post-krakow-new-years-eve';
verify(ktk_pages_event_promotion_body($guide_body, $other_guide, 1798801201) === $guide_body, 'No blanket seasonal rewrite of other articles');
$stale_guide = $guide; $stale_guide['event_promotion']['replacements'][0][0] = 'Changed guide target';
try { ktk_pages_event_promotion_body($guide_body, $stale_guide, 1798801201); verify(false, 'Stale guide target must stop'); }
catch (RuntimeException $error) { verify(true, 'Stale guide rejected before mutation'); }
$registry = require $assets . 'registry.php'; $incoming = array();
foreach ($registry['routes'] as $entry) {
    $candidate = require $assets . $entry['file'];
    $candidate_body = str_replace('__KTK_PAGE_MAIN_CONTENT__', file_get_contents($assets . $candidate['main_file']), file_get_contents($assets . $candidate['shell_file']));
    $candidate_dom = parse_markup($candidate_body);
    $links = $candidate_dom->query('//a[contains(@href,"store2/nye-pub-crawl-32/")]');
    if (!$links->length) { continue; }
    $incoming[$candidate['key']] = $links->length;
    verify(in_array($candidate['key'], array('new-years-eve', 'post-new-years-eve-in-krakow'), true), 'New incoming NYE page requires an explicit cutoff policy');
    verify(($candidate['event_promotion']['ends_at'] ?? null) === 1798801200, 'Every incoming promotion shares the confirmed deadline');
    foreach ($links as $link) {
        verify($link->getAttribute('data-ktk-expired-href') === '__KTK_HOME_URL__new-years-eve/#nye-updates', 'Every incoming NYE control has the reviewed information destination');
        verify($link->getAttribute('data-ktk-event-promotion') === 'nye' || $candidate_dom->query('ancestor::*[@data-ktk-event-promotion="nye"]', $link)->length === 1, 'Every incoming NYE control belongs to its native lifecycle root');
    }
    verify(parse_markup(ktk_pages_event_promotion_body($candidate_body, $candidate, 1798801200))->query('//a[contains(@href,"store2/nye-pub-crawl-32/")]')->length === 0, 'No expired NYE checkout remains in any registered content page');
}
ksort($incoming);
verify($incoming === array('new-years-eve' => 8, 'post-new-years-eve-in-krakow' => 1), 'Complete registered incoming NYE inventory remains explicit');
$_GET['ktk_hero'] = 'halloween';
verify(ktk_homepage_seasonal_hero(1798801199) === ktk_homepage_seasonal_hero(1798801201), 'Halloween preview is untouched by NYE cutoff');
unset($_GET['ktk_hero']);

// UTC boundaries exercise both summer and winter offsets with a non-Warsaw PHP clock.
$timezone = date_default_timezone_get();
date_default_timezone_set('Pacific/Honolulu');
foreach (array(2026, 2027, 2028, 2029, 2030) as $year) {
    foreach (array(
        '01-01 00:00:00' => 'regular',
        '09-30 21:59:59' => 'regular',
        '09-30 22:00:00' => 'halloween',
        '10-31 22:59:59' => 'halloween',
        '10-31 23:00:00' => 'nye',
        '12-31 22:59:59' => 'nye',
        '12-31 23:00:00' => 'regular',
    ) as $utc => $expected) {
        $timestamp = strtotime("$year-$utc UTC");
        $local_year = '12-31 23:00:00' === $utc ? $year + 1 : $year;
        $calendar = ktk_homepage_hero_calendar($timestamp);
        verify($calendar === array('campaign' => $expected, 'year' => $local_year, 'preview' => false), "Warsaw calendar at $year-$utc UTC");
        $hero = parse_markup(ktk_homepage_seasonal_hero($timestamp));
        verify($hero->query("//section[@data-ktk-season='$expected' and @data-ktk-season-year='$local_year' and not(@data-ktk-season-preview)]")->length === 1, 'One live season and year');
        verify($hero->query('//h1')->length === 1 && $hero->query('//a[@data-product-id="28"]')->length === 1, 'One primary heading and main crawl CTA');
        verify($hero->query('//div[@class="ktk-hero-motion"]/video[@muted and @playsinline and @loop and @preload="none" and not(@poster) and ../picture/source[@srcset and @media] and ../picture/img[@src] and not(@src)]')->length === ('regular' === $expected ? 1 : 0), 'Only the regular hero includes deferred silent motion');
        if ('regular' === $expected) {
            verify($hero->query('//article[@data-campaign] | //*[@id="ktk-hero-season-title"] | //*[@data-product-id="32"]')->length === 0, 'No residual event or TBA panel');
            verify($hero->query('//article[contains(@class,"ktk-hero-panel--pink")]')->length === 0, 'Regular hero stays dark');
            continue;
        }
        $date = $year . ('nye' === $expected ? '-12-31' : '-10-31');
        verify($hero->query("//article[@data-campaign='$expected' and @data-event-date='$date' and @data-event-timezone='Europe/Warsaw']")->length === 1, 'Seasonal panel follows Warsaw date');
        if ('halloween' === $expected) {
            verify($hero->query('//p[@class="ktk-hero-season-line" and text()="31 October"]')->length === 1, 'Halloween date');
            verify($hero->query("//p[@class='ktk-hero-halloween-detail']/strong[text()='$year']")->length === 1, 'Halloween year');
            verify($hero->query('//article[@data-campaign]//a[@href="https://krawlthroughkrakow.com/staging/store2/halloween-pub-crawl-51/#book" and @data-book="hero-halloween" and @data-product-id="51"]')->length === 1, 'Halloween availability in the store');
            verify($hero->query('//article[@data-campaign]//*[@data-product-id!="51"] | //article[@data-campaign]//text()[contains(.,"prizes") or contains(.,"9 PM") or contains(.,"Thursday 29") or contains(.,"Friday 30")]')->length === 0, 'No previous Halloween terms');
        } else {
            $welcome = $year + 1;
            verify($hero->query("//p[@class='ktk-hero-date']/strong[text()='31 December $year']")->length === 1, 'December year');
            verify($hero->query("//*[local-name()='text' and text()='$welcome']")->length === 1, 'Flag welcomes following year');
            if (2026 === $year) {
                verify($hero->query('//a[@data-product-id="32"]')->length === 1 && $hero->query('//dd[text()="5:00 PM" or text()="7:30 PM"]')->length === 2, 'Current NYE retains both groups');
            } else {
                verify($hero->query('//article[@data-campaign]//a[@href="https://krawlthroughkrakow.com/staging/new-years-eve/" and not(@data-book)]')->length === 1, 'Future NYE information link');
                verify($hero->query('//article[@data-campaign]//*[@data-product-id] | //*[@class="ktk-hero-times"] | //*[@data-ktk-promotion-ends]')->length === 0, 'No prior NYE sales terms or timer carried forward');
            }
        }
    }
}
date_default_timezone_set($timezone);
$summer = strtotime('2027-06-01T10:00:00Z');
$selector = '//nav[@aria-label="Staging homepage preview"]';
$preview_urls = array(
    'auto' => home_url('/'),
    'regular' => home_url('/?ktk_hero=regular'),
    'halloween' => home_url('/?ktk_hero=halloween'),
    'nye' => home_url('/?ktk_hero=nye'),
);
foreach (array('regular', 'halloween', 'nye', 'invalid', array('nye')) as $candidate) {
    $_GET['ktk_hero'] = $candidate;
    $hero_staging = true;
    $valid = in_array($candidate, array('regular', 'halloween', 'nye'), true);
    $calendar = ktk_homepage_hero_calendar($summer);
    verify($calendar['campaign'] === ($valid ? $candidate : 'regular') && $calendar['preview'] === $valid, 'Allowlisted staging preview');
    verify(str_contains(ktk_homepage_seasonal_hero($summer), 'data-ktk-season-preview="true"') === $valid, 'Only forced previews opt out of rollover');
    $runtime = parse_markup(ktk_homepage_hero_runtime($summer));
    verify($runtime->query($selector)->length === 1 && $runtime->query("$selector/a")->length === 4, 'One four-option selector on staging');
    foreach ($preview_urls as $url) {
        verify($runtime->query("$selector/a[@href='$url' and @rel='nofollow']")->length === 1, 'Staging selector links use the staging homepage');
    }
    verify($runtime->query("$selector/a[@aria-current='page']")->length === 1 &&
        $runtime->evaluate("string($selector/a[@aria-current='page']/@href)") === $preview_urls[$valid ? $candidate : 'auto'], 'Only the selected mode is marked current');
    $hero_staging = false;
    verify(ktk_homepage_hero_calendar($summer) === array('campaign' => 'regular', 'year' => 2027, 'preview' => false), 'Production ignores preview controls');
    verify(parse_markup(ktk_homepage_hero_runtime($summer))->query($selector)->length === 0, 'No selector if staging is disabled');
}
unset($_GET['ktk_hero']);
// Normal staging requests follow the same schedule as production, even
// with both WordPress URL helpers pointing to the staging site.
$winter = strtotime('2026-12-26T19:00:00Z');
$hero_staging = true;
verify(ktk_homepage_hero_calendar($winter)['campaign'] === 'nye', 'No override when site URL differs');
$site_base = $home_base;
verify(ktk_homepage_hero_calendar($winter) === array('campaign'=>'nye', 'year'=>2026, 'preview'=>false), 'No automatic preview on the staging homepage');
verify(parse_markup(ktk_homepage_hero_runtime($winter))->evaluate("string($selector/a[@aria-current='page']/@href)") === home_url('/'), 'Staging defaults to automatic');
verify(!str_contains(ktk_homepage_seasonal_hero($winter), 'data-ktk-season-preview="true"'), 'Staging client follows the calendar');
verify(str_contains(ktk_homepage_hero_runtime($winter), '<template id="ktk-season-regular">') && str_contains(ktk_homepage_hero_runtime($winter), 'hero-motion.js'), 'Keep the regular panel inert until the seasonal switch');
verify(ktk_homepage_hero_calendar(1798758000) === array('campaign'=>'regular', 'year'=>2027, 'preview'=>false), 'Staging switches at Warsaw midnight');
verify(ktk_homepage_hero_calendar(strtotime('2027-12-26T19:00:00Z'))['campaign'] === 'nye', 'Next seasonal window is retained');
$_GET['ktk_hero'] = 'nye';
verify(ktk_homepage_hero_calendar($winter)['campaign'] === 'nye', 'Explicit staging preview remains available');
unset($_GET['ktk_hero']);
$home_base = 'https://krawlthroughkrakow.com';
$_GET['ktk_hero'] = 'regular';
verify(ktk_homepage_hero_calendar($winter) === array('campaign'=>'nye', 'year'=>2026, 'preview'=>false), 'Production home ignores preview query even with an incorrect staging flag');
verify(!str_contains(ktk_homepage_hero_runtime($winter), 'ktk_hero='), 'No staging links on the root domain with a forced query');
unset($_GET['ktk_hero']);
verify(ktk_homepage_hero_calendar($winter)['campaign'] === 'nye', 'Production home remains on calendar even with a staging flag');
define('KTK_HOMEPAGE_HERO_CAMPAIGN', 'halloween');
verify(ktk_homepage_hero_calendar($winter) === array('campaign'=>'nye', 'year'=>2026, 'preview'=>false), 'Production home ignores a forced constant even with an incorrect staging flag');
verify(parse_markup(ktk_homepage_hero_runtime($winter))->query($selector)->length === 0, 'No selector on the root domain with a forced constant');
$site_base = $home_base;
$hero_staging = false;
verify(ktk_homepage_hero_calendar($winter) === array('campaign'=>'nye', 'year'=>2026, 'preview'=>false), 'Production identity keeps this NYE');
verify(!str_contains(ktk_homepage_hero_runtime($winter), 'ktk_hero='), 'Production never emits preview links');
echo "NYE promotion PHP: $checks/$checks passed; no requests, orders or settings changed\n";
