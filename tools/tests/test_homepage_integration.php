<?php
/** Run with: php tools/tests/test_homepage_integration.php */
error_reporting( E_ALL );
define( 'ABSPATH', dirname( __DIR__, 2 ) );
$ktk_test_front_page = true;
$ktk_test_home = 'https://krawlthroughkrakow.com/staging';
$ktk_test_environment = 'staging';
$ktk_test_actions = array();
$ktk_test_shortcodes = array();
$ktk_test_head = '';
$ktk_test_footer = '';

function add_action( $hook, $callback, $priority = 10 ) { $GLOBALS['ktk_test_actions'][ $hook ][ $priority ][] = $callback; }
function remove_action( $hook, $callback, $priority = 10 ) {}
function add_shortcode( $tag, $callback ) {
    if ( preg_match( '@[<>&/\[\]\x00-\x20=]@', $tag ) ) { throw new RuntimeException( 'WordPress rejects this shortcode tag: ' . $tag ); }
    $GLOBALS['ktk_test_shortcodes'][ $tag ] = $callback;
}
function is_front_page() { return $GLOBALS['ktk_test_front_page']; }
function is_page( $slug ) { return false; }
function home_url( $path = '/' ) { return $GLOBALS['ktk_test_home'] . $path; }
function site_url( $path = '/' ) { return home_url( $path ); }
function content_url( $path = '' ) { return home_url( '/wp-content' . $path ); }
function wp_get_environment_type() { return $GLOBALS['ktk_test_environment']; }
function get_option( $key, $default = false ) {
    return 'wp_rocket_settings' === $key ? array( 'cache_mobile' => true, 'do_caching_mobile_files' => true ) : $default;
}
class KTK_Test_Desktop_Detector {
    public function isMobile() { return false; }
    public function isTablet() { return false; }
}
class_alias( KTK_Test_Desktop_Detector::class, 'WP_Rocket\Dependencies\Detection\MobileDetect' );
function wp_json_encode( $value, $flags = 0 ) { return json_encode( $value, $flags ); }
function esc_attr( $value ) { return htmlspecialchars( $value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8' ); }
function esc_html( $value ) { return esc_attr( $value ); }
function esc_url( $value ) { return esc_attr( $value ); }
function esc_js( $value ) { return addslashes( $value ); }
function wp_head() { echo $GLOBALS['ktk_test_head']; }
function wp_footer() { echo $GLOBALS['ktk_test_footer']; }
function wp_dequeue_script( $handle ) { $GLOBALS['wp_scripts']->queue = array_values( array_diff( $GLOBALS['wp_scripts']->queue, array( $handle ) ) ); }
function wp_deregister_script( $handle ) { unset( $GLOBALS['wp_scripts']->registered[ $handle ] ); }
function wp_dequeue_style( $handle ) { $GLOBALS['wp_styles']->queue = array_values( array_diff( $GLOBALS['wp_styles']->queue, array( $handle ) ) ); }
function wp_deregister_style( $handle ) { unset( $GLOBALS['wp_styles']->registered[ $handle ] ); }
function ktk_test_check( $condition, $message ) { if ( ! $condition ) { throw new RuntimeException( $message ); } }
function ktk_test_asset( $deps = array(), $src = '' ) { return (object) array( 'src' => $src, 'deps' => $deps ); }

$template = file_get_contents( dirname( __DIR__ ) . '/homepage-shortcode-plugin-template.php' );
$template = strtr( $template, array(
    '__DIR__' => var_export( ABSPATH . '/staging/wp-content/mu-plugins', true ),
    '__CONTENT_FILE__' => 'ktk-homepage-shortcode-content.php',
    '__PAGE_SLUG__' => 'homepage-shortcode', '__SHORTCODE__' => '[ktk_homepage]',
    '__SOURCE_TITLE_JSON__' => '"Fixture"', '__SOURCE_EXPORTED_AT_JSON__' => '"2026-10-06T00:00:00Z"',
    '__SOURCE_SHA256__' => str_repeat( 'a', 64 ),
) );
eval( '?>' . $template );

$ktk_test_head = <<<'HTML'
<title>Old WordPress title</title><meta name="description" content="Old description"><meta name="robots" content="index, follow">
<meta property="og:title" content="Old Open Graph"><meta name="twitter:card" content="summary">
<meta name="google-site-verification" content="verification"><link rel="canonical" href="https://old.example/"><link rel="icon" href="favicon.png">
<link rel="alternate" type="application/rss+xml" href="https://example.test/feed/"><link rel="https://api.w.org/" href="/wp-json/">
<script type="application/ld+json">{"@type":"WebPage","name":"Old schema"}</script>
<script src="https://embeds.iubenda.com/widgets/92c90d2a-9d50-4f09-9c21-bcb72ccc2897.js"></script>
<script id="facebook-signal-js" src="facebook_signal.js"></script><script>fbq('init', 'existing'); var example = '<link rel="prefetch" href="example">';</script>
<link rel="stylesheet" id="contact-form-7-css" href="/plugins/contact-form-7/style.css">
<script id="ecwid-frontend-js-js" src="/plugins/ecwid-shopping-cart/frontend.js"></script>
<script id="iubenda-forms-js" src="forms.js"></script><script id="iubenda-cons-cdn-js" src="cons.js"></script>
<style id="ktk-homepage-header-inline-css">.ktk-homepage-header { font-size: 90px; }</style>
HTML;
$ktk_test_footer = <<<'HTML'
<a id="ktk-cta" href="store">BOOK NOW</a><style>#ktk-cta{position:fixed}</style><script>document.getElementById('ktk-cta');</script>
<noscript><img src="https://www.facebook.com/tr?id=existing" alt=""></noscript>
<script id="iubenda-wp-consent-api-integration-js" src="consent-api.js"></script>
HTML;
$wp_scripts = (object) array( 'registered' => array(), 'queue' => array() );
$wp_styles = (object) array( 'registered' => array(), 'queue' => array() );

$clean = ktk_homepage_captured_head();
foreach ( array( '<title', 'og:title', 'canonical', 'ld+json', 'contact-form-7', 'ecwid-', 'iubenda-forms', 'iubenda-cons-cdn', 'ktk-homepage-header', 'application/rss', '/wp-json/' ) as $removed ) {
    ktk_test_check( false === strpos( $clean, $removed ), 'Unexpected retained output: ' . $removed );
}
foreach ( array( 'google-site-verification', 'rel="icon"', 'embeds.iubenda', 'facebook-signal', 'fbq(', 'var example' ) as $retained ) {
    ktk_test_check( false !== strpos( $clean, $retained ), 'Missing integration: ' . $retained );
}
$footer = ktk_homepage_captured_footer();
ktk_test_check( false === strpos( $footer, 'ktk-cta' ), 'Legacy floating CTA remains' );
ktk_test_check( false !== strpos( $footer, 'facebook.com/tr?' ), 'Existing Meta noscript pixel removed' );
ktk_test_check( false !== strpos( $footer, 'consent-api.js' ), 'Consent API integration removed' );

$full = ktk_homepage_required_head_html( $clean );
ktk_test_check( 1 === substr_count( $full, 'embeds.iubenda.com/widgets/' ), 'Duplicate Iubenda widget' );
ktk_test_check( 1 === substr_count( $full, 'id="ktk-gtm-loader"' ), 'GTM loader missing or duplicated' );
ktk_test_check( 1 === substr_count( $full, 'id="ktk-clarity-loader"' ), 'Clarity loader missing or duplicated' );
ktk_test_check( 1 === substr_count( $full, 'id="ktk-google-ads-loader"' ), 'Google Ads loader missing or duplicated' );
ktk_test_check( trim( ktk_homepage_required_head_html( $full ) ) === trim( $full ), 'Required integrations are not idempotent' );
ktk_test_check( strpos( $full, 'ktk-clarity-consent-bridge' ) < strpos( $full, 'ktk-clarity-loader' ), 'Clarity loads before its consent bridge' );

$production_gtm = <<<'HTML'
<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'//www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','GTM-PHXGRZ');</script>
HTML;
foreach ( array( '!=', '!==' ) as $comparison ) {
    foreach ( array( '//', 'https://' ) as $protocol ) {
        $variant = str_replace( array( '!=', '//www.googletagmanager.com/' ), array( $comparison, $protocol . 'www.googletagmanager.com/' ), $production_gtm );
        ktk_test_check( '' === ktk_homepage_filter_hook_html( $variant ), 'Supported standalone GTM bootstrap remains in captured output' );
        ktk_test_check( '' === ktk_homepage_filter_hook_html( str_replace( "'", '"', $variant ) ), 'Double-quoted standalone GTM bootstrap remains in captured output' );
    }
}
$original_head = $ktk_test_head;
$original_footer = $ktk_test_footer;
$ktk_test_head .= $production_gtm;
$ktk_test_footer .= $production_gtm;
foreach ( range( 1, 2 ) as $capture ) {
    $captured_head = ktk_homepage_required_head_html( ktk_homepage_captured_head() );
    $captured_footer = ktk_homepage_captured_footer();
    ktk_test_check( 1 === substr_count( $captured_head . $captured_footer, 'googletagmanager.com/gtm.js?id=' ), 'Head/footer captures must produce exactly one GTM bootstrap' );
    ktk_test_check( false === strpos( $captured_footer, 'GTM-PHXGRZ' ), 'The legacy production footer GTM loader remains' );
    ktk_test_check( 1 === substr_count( $captured_head, 'id="ktk-gtm-loader"' ), 'The single GTM loader must be code-managed in the head' );
}
$other_gtm = str_replace( 'GTM-PHXGRZ', 'GTM-UNRELATED', $production_gtm );
$mixed_gtm = str_replace( '</script>', "window.keepOtherIntegration = true;</script>", $production_gtm );
foreach ( array( $other_gtm, $mixed_gtm, '<script>window.notes = "GTM-PHXGRZ googletagmanager.com/gtm.js?id=";</script>' ) as $unrelated ) {
    ktk_test_check( $unrelated === ktk_homepage_filter_hook_html( $unrelated ), 'GTM cleanup removed a different container or mixed integration block' );
}
$ktk_test_front_page = false;
ktk_test_check( $production_gtm === ktk_homepage_filter_hook_html( $production_gtm ), 'Production GTM must remain untouched on non-homepage routes' );
$ktk_test_front_page = true;
$ktk_test_head = $original_head;
$ktk_test_footer = $original_footer;

$production_divi_late_css = <<<'HTML'
<script type="application/javascript">
            (function() {
                var file     = ["https:\/\/krawlthroughkrakow.com\/wp-content\/et-cache\/278\/et-divi-dynamic-278-late.css"];
                var handle   = document.getElementById('divi-style-inline-inline-css');
                var location = handle.parentNode;

                if (0===document.querySelectorAll('link[href="' + file + '"]').length) {
                    var link  = document.createElement('link');
                    link.rel  = 'stylesheet';
                    link.id   = 'et-dynamic-late-css';
                    link.href = file;

                    location.insertBefore(link, handle.nextSibling);
                }
            })();
        </script>
HTML;
ktk_test_check( '' === ktk_homepage_filter_hook_html( $production_divi_late_css ), 'The production Divi late-CSS loader must not dereference its removed style handle' );
$archive_divi_late_css = str_replace( '278\\/et-divi-dynamic-278-late.css', 'taxonomy\\/category\\/51\\/et-divi-dynamic-late.css', $production_divi_late_css );
ktk_test_check( $archive_divi_late_css !== $production_divi_late_css && '' === ktk_homepage_filter_hook_html( $archive_divi_late_css ), 'Observed archive variant must not dereference the removed style handle' );
foreach ( array(
    str_replace( '</script>', 'window.keepOtherIntegration = true;</script>', $production_divi_late_css ),
    str_replace( 'et-divi-dynamic-278-late.css', 'unrelated.css', $production_divi_late_css ),
    str_replace( 'taxonomy\\/category\\/51', 'taxonomy\\/unknown\\/51', $archive_divi_late_css ),
    str_replace( '</script>', 'window.keepArchiveIntegration = true;</script>', $archive_divi_late_css ),
    '<script>document.querySelector("#other-style").parentNode; window.marker = "et-dynamic-late-css";</script>',
) as $unrelated ) {
    ktk_test_check( $unrelated === ktk_homepage_filter_hook_html( $unrelated ), 'Divi late-CSS cleanup removed an unrelated or mixed script' );
}
$ktk_test_footer .= $production_divi_late_css;
ktk_test_check( false === strpos( ktk_homepage_captured_footer(), 'et-dynamic-late-css' ), 'Captured footer still contains Divi late-CSS bootstrap' );
$ktk_test_front_page = false;
ktk_test_check( $production_divi_late_css === ktk_homepage_filter_hook_html( $production_divi_late_css ), 'Other Divi pages must keep their late-CSS loader' );
$ktk_test_front_page = true;
$ktk_test_footer = $original_footer;

ob_start();
ktk_homepage_metadata();
$metadata = ob_get_clean();
$head = $metadata . $full;
foreach ( array( '<title', 'name="description"', 'name="robots"', 'rel="canonical"', 'property="og:title"', 'name="twitter:card"', 'type="application/ld+json"' ) as $unique ) {
    ktk_test_check( 1 === substr_count( $head, $unique ), 'Missing or duplicate SEO metadata: ' . $unique );
}
ktk_test_check( false !== strpos( $head, 'noindex, nofollow' ), 'Staging must not be indexed' );
ktk_test_check( false !== strpos( $head, 'href="https://krawlthroughkrakow.com/staging/"' ), 'Staging canonical is incorrect' );

$ktk_test_front_page = false;
ktk_test_check( ktk_homepage_filter_hook_html( $ktk_test_head ) === $ktk_test_head, 'Another page was altered' );
ktk_test_check( '' === ktk_homepage_required_body_open_html(), 'Another page got a GTM noscript' );
$wp_scripts->queue = array( 'contact-form-7' );
$wp_scripts->registered = array( 'contact-form-7' => ktk_test_asset() );
ktk_homepage_prepare_assets();
ktk_test_check( array( 'contact-form-7' ) === $wp_scripts->queue, 'Form scripts removed from another page' );
$ktk_test_front_page = true;

$wp_styles = (object) array( 'registered' => array( 'contact-form-7' => ktk_test_asset() ), 'queue' => array( 'contact-form-7' ) );
$wp_scripts = (object) array( 'registered' => array(
    'jquery' => ktk_test_asset( array( 'jquery-core' ) ), 'jquery-core' => ktk_test_asset(),
    'iubenda-forms' => ktk_test_asset( array( 'jquery' ) ), 'facebook-signal' => ktk_test_asset(),
), 'queue' => array( 'jquery', 'jquery-core', 'iubenda-forms', 'facebook-signal' ) );
ktk_homepage_prepare_assets();
ktk_test_check( array( 'facebook-signal' ) === $wp_scripts->queue, 'Unused form/jQuery scripts remain' );
ktk_test_check( array() === $wp_styles->queue, 'Unused form style remains' );
$wp_scripts = (object) array( 'registered' => array(
    'jquery' => ktk_test_asset( array( 'jquery-core' ) ), 'jquery-core' => ktk_test_asset(), 'keeper' => ktk_test_asset( array( 'jquery' ) ),
), 'queue' => array( 'jquery', 'jquery-core', 'keeper' ) );
ktk_homepage_prepare_assets();
ktk_test_check( array( 'jquery', 'jquery-core', 'keeper' ) === $wp_scripts->queue, 'Required integration dependency removed' );

foreach ( $ktk_test_actions['init'] as $callbacks ) {
    foreach ( $callbacks as $callback ) { $callback(); }
}
ktk_test_check( isset( $ktk_test_shortcodes['ktk_homepage'] ), 'Homepage shortcode is not registered' );
ktk_test_check( isset( $ktk_test_actions['template_redirect'][0] ), 'Standalone route handler is not registered' );
// Exercise the reviewed 2026 booking flow even when CI runs outside the campaign.
$nye_instant = ( new DateTimeImmutable( '2026-12-31T23:59:59+01:00' ) )->getTimestamp();
$regular_instant = $nye_instant + 1;
// Match WordPress on staging, including both URL helpers. A plain homepage
// visit follows the Warsaw calendar even when the previous review URL matches.
ktk_test_check( ktk_homepage_is_staging() && 'https://krawlthroughkrakow.com/staging/' === site_url(), 'Exercise the normal staging URL' );
ktk_test_check( array( 'campaign' => 'nye', 'year' => 2026, 'preview' => false ) === ktk_homepage_hero_calendar( $nye_instant ), 'Staging must show NYE until Warsaw midnight without a preview flag' );
ktk_test_check( array( 'campaign' => 'regular', 'year' => 2027, 'preview' => false ) === ktk_homepage_hero_calendar( $regular_instant ), 'Staging must switch to the new year automatically' );
$body = ktk_homepage_static_body( $nye_instant );
ktk_test_check( false !== strpos( $body, ktk_homepage_seasonal_hero( $nye_instant ) ), 'The seasonal hero is not rendered through its PHP configuration' );
$document = new DOMDocument();
$document->loadHTML( '<!doctype html><html><body>' . $body . '</body></html>', LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING );
$xpath = new DOMXPath( $document );
$sections = $xpath->query( '//*[contains(concat(" ", normalize-space(@class), " "), " et_pb_section ")]' );
ktk_test_check( 5 === $sections->length, 'Keep the five core Divi sections and the separate gallery' );
$hero_sections = $xpath->query( '//*[contains(concat(" ", normalize-space(@class), " "), " et_pb_section_0 ")]' );
ktk_test_check( 1 === $hero_sections->length, 'The replacement hero must retain section index zero exactly once' );
$hero_links = $xpath->query( './/a[@data-book]', $hero_sections->item( 0 ) );
ktk_test_check( $hero_links->length > 0, 'The hero must provide a native booking link' );
foreach ( $hero_links as $anchor ) {
    $id = $anchor->getAttribute( 'data-product-id' );
    ktk_test_check( 1 === preg_match( '/^[1-9][0-9]*$/D', $id ), 'Hero booking links require an explicit positive product ID' );
    $url = parse_url( html_entity_decode( $anchor->getAttribute( 'href' ), ENT_QUOTES, 'UTF-8' ) );
    ktk_test_check( 'krawlthroughkrakow.com' === ( $url['host'] ?? '' ) && 0 === strpos( $url['path'] ?? '', '/staging/store2/' ), 'Hero booking links must remain in the staging storefront' );
    ktk_test_check( ( 'hero-nye' === $anchor->getAttribute( 'data-book' ) ? '' : 'book' ) === ( $url['fragment'] ?? '' ), 'NYE hero opens product top; other hero links retain the booking anchor' );
    foreach ( array( 'pub-crawl-28' => '28', 'nye-pub-crawl-32' => '32', 'halloween-pub-crawl-51' => '51' ) as $slug => $expected_id ) {
        if ( '/staging/store2/' . $slug . '/' === ( $url['path'] ?? '' ) ) {
            ktk_test_check( $expected_id === $id, 'Hero booking attribution does not match ' . $slug );
        }
    }
}
$review_rows = $xpath->query( './/nav[@class="ktk-hero-reviews"]', $hero_sections->item( 0 ) );
ktk_test_check( 1 === $review_rows->length, 'The hero must end with one independent-review row' );
$review_links = $xpath->query( './/a', $review_rows->item( 0 ) );
$review_sources = ktk_homepage_review_sources();
ktk_test_check( 3 === $review_links->length, 'The review row must contain all three platforms' );
foreach ( $review_links as $index => $anchor ) {
    $review = $review_sources[ $index ];
    ktk_test_check( $review['url'] === $anchor->getAttribute( 'href' ), 'Review destination must match the verified platform listing' );
    ktk_test_check( false !== strpos( $anchor->textContent, $review['name'] ), 'Review platform name is missing' );
    ktk_test_check( false !== strpos( $anchor->textContent, (string) (float) $review['rating'] . '/5' ), 'Review row must show the checked rating without zero decimals' );
    $count_label = empty( $review['count'] ) ? 'Read reviews' : $review['count'] . ' reviews';
    ktk_test_check( false !== strpos( $anchor->textContent, $count_label ), 'Review row must use the checked count or honest fallback' );
    ktk_test_check( ! $anchor->hasAttribute( 'aria-label' ) && ! $anchor->hasAttribute( 'aria-labelledby' ), 'Review names must use their complete visible platform/rating/count, not an overriding label' );
    $review_hint = $xpath->query( './/span[@id="ktk-review-new-tab-note"]', $review_rows->item( 0 ) );
    ktk_test_check( 'ktk-review-new-tab-note' === $anchor->getAttribute( 'aria-describedby' ) && 1 === $review_hint->length && 'Opens in a new tab' === $review_hint->item( 0 )->textContent, 'Each review link needs the real shared new-tab description' );
    $logos = $xpath->query( './/span[@class="ktk-hero-review-logo"]/img', $anchor );
    ktk_test_check( 1 === $logos->length, 'Each platform must have one local logo' );
    $logo = $logos->item( 0 );
    ktk_test_check( false !== strpos( $logo->getAttribute( 'src' ), '/ktk-homepage-assets/' . $review['logo'] ), 'Platform logos must be served from local assets' );
    ktk_test_check( '' === $logo->getAttribute( 'alt' ) && '40' === $logo->getAttribute( 'width' ) && '40' === $logo->getAttribute( 'height' ), 'Platform logos need reserved dimensions without redundant announcements' );
    ktk_test_check( '_blank' === $anchor->getAttribute( 'target' ) && 'noopener noreferrer' === $anchor->getAttribute( 'rel' ), 'External review links must open securely' );
}
ktk_test_check( '2,500+' === $review_sources[0]['count'], 'Google count must use the owner-requested display' );
ktk_test_check( false === strpos( $review_rows->item( 0 )->textContent, 'Ratings checked' ), 'The review row must omit the checked-date text as requested' );
ktk_test_check( false === strpos( $review_rows->item( 0 )->textContent, '5.0/5' ), 'Whole-number ratings must not retain zero decimals' );
$legacy_review_widgets = $xpath->query( '//div[contains(concat(" ", normalize-space(@class), " "), " cont_TA ")]' );
ktk_test_check( 0 === $legacy_review_widgets->length, 'The owner-removed lower review widgets must stay absent' );
ktk_test_check( false === strpos( $body, 'Take a look at 3,000+ reviews from our krawlers on TripAdvisor.' ), 'The owner-removed story review prompt must stay absent' );
foreach ( array( 'inclusions-ticket', 'inclusions-reserve' ) as $placement ) {
    $anchors = $xpath->query( '//a[@data-book="' . $placement . '" and @data-product-id="28"]' );
    ktk_test_check( 1 === $anchors->length && home_url( '/store2/pub-crawl-28/#book' ) === $anchors->item( 0 )->getAttribute( 'href' ), 'Missing regular booking link at ' . $placement );
}
$gallery = $xpath->query( '//section[@id="gallery-preview"]' );
ktk_test_check( 1 === $gallery->length && 1 === $xpath->query( './/img[@loading="lazy" and @width and @height and @alt!=""]', $gallery->item( 0 ) )->length, 'The gallery must feature one lazy-loaded photo' );
ktk_test_check( 1 === $xpath->query( './/a[@href="' . home_url( '/gallery/' ) . '"]', $gallery->item( 0 ) )->length, 'The gallery must link to the current site' );
ktk_test_check( 5 === $xpath->query( '//footer[@id="main-footer"]//*[@class="ktk-foot-socials"]/a[@target="_blank" and @rel="noopener noreferrer" and @aria-label]' )->length, 'Keep all five labelled footer profile links' );
$footer_links = $xpath->query( '//footer[@id="main-footer"]//nav[@aria-label="Policies and partners"]/a' );
$footer_paths = array( '/terms-and-conditions/', '/privacy-policy/', '/tour-service-disclaimer/', '/city-partners/' );
ktk_test_check( count( $footer_paths ) === $footer_links->length, 'Keep the three policies and City Partners together' );
foreach ( $footer_paths as $index => $path ) {
    ktk_test_check( home_url( $path ) === $footer_links->item( $index )->getAttribute( 'href' ), 'Footer link must use the current site for ' . $path );
}
ktk_test_check( 'City Partners' === trim( $footer_links->item( 3 )->textContent ), 'The partner directory must have a visible footer link' );
ktk_test_check( 1 === $xpath->query( '//*[@id="story"]//a[@href="https://maps.app.goo.gl/XYznqevfYK7WULX36"]' )->length, 'The story must link the meeting point to Google Maps' );
ktk_test_check( 2 === $xpath->query( '//*[@id="meeting"]//a[@href="https://maps.app.goo.gl/XYznqevfYK7WULX36"]' )->length, 'Both the meeting point text and the umbrella must open the map' );
ktk_test_check( false === strpos( $body, '__KTK_REVIEW_COUNT_' ), 'Review-count tokens must be resolved in the rendered HTML' );
$hero_css_hash = substr( hash_file( 'sha256', ABSPATH . '/staging/wp-content/mu-plugins/ktk-homepage-assets/hero.css' ), 0, 12 );
$font_resilience_hash = substr( hash_file( 'sha256', ABSPATH . '/staging/wp-content/mu-plugins/ktk-homepage-assets/font-resilience.css' ), 0, 12 );
ktk_test_check( false === strpos( $body, 'ktk-hero-panel--pink' ), 'The NYE campaign must retain the dark regular panel' );
ktk_test_check( 1 === $xpath->query( '//a[@data-book="hero-nye"]' )->length, 'The confirmed NYE campaign must render the NYE booking link' );
ktk_test_check( 1 === substr_count( $body, 'ktk-hero-banner--first' ) && 1 === substr_count( $body, 'ktk-hero-banner--last' ), 'Both halves of the shared poster caption must render exactly once' );
ktk_test_check( 'The original & best' === $xpath->evaluate( 'normalize-space(//p[contains(@class, "ktk-hero-banner--first")])' ) && 'Pub Crawl in Krakow' === $xpath->evaluate( 'normalize-space(//p[contains(@class, "ktk-hero-banner--last")])' ), 'The original cross-panel caption must remain selectable HTML' );
foreach ( array( 'hero-statue-regular-compact.svg', 'hero-statue-seasonal-compact.svg' ) as $statue_asset ) {
    ktk_test_check( 1 === substr_count( $body, $statue_asset ), 'Reviewed compact artwork missing or duplicated: ' . $statue_asset );
}
ktk_test_check( 7 === substr_count( ktk_homepage_hero_rays(), '<path ' ), 'Original radial fan must retain its seven vector rays' );
$regular_body = ktk_homepage_static_body( $regular_instant );
$october = ( new DateTimeImmutable( '2026-10-15T12:00:00+02:00' ) )->getTimestamp();
// A second header anywhere in the page disables early menu sizing on desktop.
foreach ( array( 'regular' => $regular_body, 'nye' => $body, 'halloween' => ktk_homepage_static_body( $october ) ) as $season => $markup ) {
    $navigation = ktk_homepage_nojs_navigation_body( $markup, home_url( '/' ) );
    ktk_test_check( 1 === preg_match_all( '/<header\b/i', $navigation ) && 1 === substr_count( $navigation, '</header>' ), 'Keep one site header on ' . $season );
    $desktop = ktk_homepage_early_menu_body( $navigation );
    ktk_test_check( 1 === substr_count( $desktop, '</header><script id="ktk-early-menu"' ), 'The early menu must run immediately after the site header on ' . $season );
    ktk_test_check( $desktop === ktk_homepage_early_menu_body( $desktop ), 'Do not install the early menu twice on ' . $season );
}
ktk_test_check( 1 === substr_count( $body, 'Copyright © 2026 ' ) && 1 === substr_count( $regular_body, 'Copyright © 2027 ' ), 'Footer year must roll over at Warsaw midnight' );
ktk_test_check( false !== strpos( $regular_body, ktk_homepage_seasonal_hero( $regular_instant ) ), 'The full homepage must switch at Warsaw midnight' );
ktk_test_check( 1 === substr_count( $regular_body, 'data-ktk-season="regular"' ) && false === strpos( $regular_body, 'ktk-hero-panel--seasonal' ), 'January must not retain either seasonal hero' );
ktk_test_check( 1 === substr_count( $regular_body, 'data-book="hero-regular"' ) && 1 === substr_count( $regular_body, 'id="ktk-hero-title"' ), 'The regular homepage keeps one primary heading and hero booking link' );
$regular_document = new DOMDocument();
$regular_document->loadHTML( '<!doctype html><html><body>' . $regular_body . '</body></html>', LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING );
$regular_xpath = new DOMXPath( $regular_document );
ktk_test_check( 'The original & best' === $regular_xpath->evaluate( 'normalize-space(//*[@class="ktk-poster-stack"]/p[@data-poster-fit="banner"])' ), 'Keep the regular poster caption as real text' );
ktk_test_check( 'Krawl Through' === $regular_xpath->evaluate( 'normalize-space(//*[@class="ktk-poster-stack"]/p[@data-poster-fit="brand"])' ), 'The regular heading completes the brand with Krakow' );
ktk_test_check( 0 === $regular_xpath->query( '//*[@class="ktk-poster-stack"]//*[@class="ktk-hero-bottomline"]' )->length, 'The redundant poster tagline must stay absent' );
ktk_test_check( 1 === $regular_xpath->query( '//a[@class="ktk-poster-umbrella" and @href="https://maps.app.goo.gl/XYznqevfYK7WULX36"]/svg[@aria-hidden="true"]' )->length, 'The inline umbrella opens the meeting point' );
ktk_test_check( 1 === $regular_xpath->query( '//a[@class="ktk-map-adam" and normalize-space(.)="Adam Statue" and @href="https://maps.app.goo.gl/XYznqevfYK7WULX36"]' )->length, 'Only the Adam Statue label links to the meeting point' );
ktk_test_check( 1 === $regular_xpath->query( '//a[@class="ktk-hero-statue-scene" and @href="https://maps.app.goo.gl/XYznqevfYK7WULX36" and not(ancestor::*[@inert])]' )->length, 'The regular statue links to the meeting point' );
ktk_test_check( 1 === preg_match( '~<source data-ktk-tablet-art [^>]+hero-statue-regular-compact\.svg[^>]*>\s*<source data-ktk-desktop-art ~', $regular_body ), 'The landscape tablet statue must precede the mobile placeholder' );
$motion = $regular_xpath->query( '//*[@id="ktk-seasonal-hero"]//video' );
ktk_test_check( 1 === $motion->length, 'The regular hero has one decorative background video' );
$loop = $motion->item( 0 );
ktk_test_check( 'none' === $loop->getAttribute( 'preload' ) && ! $loop->hasAttribute( 'src' ) && ! $loop->hasAttribute( 'autoplay' ) && 0 === $loop->getElementsByTagName( 'source' )->length, 'The hero must not request or start the loop before the motion checks' );
ktk_test_check( $loop->hasAttribute( 'muted' ) && $loop->hasAttribute( 'loop' ) && $loop->hasAttribute( 'playsinline' ) && 'true' === $loop->getAttribute( 'aria-hidden' ), 'The background loop must remain silent, inline and decorative' );
foreach ( array( 'data-small' => 'crawl-432.mp4', 'data-large' => 'crawl-1024.mp4', 'data-av1-small' => 'crawl-av1-432.mp4', 'data-av1-large' => 'crawl-av1-1024.mp4' ) as $attribute => $asset ) {
    ktk_test_check( ktk_homepage_asset( $asset ) === $loop->getAttribute( $attribute ) && is_file( ABSPATH . '/staging/wp-content/mu-plugins/ktk-homepage-assets/' . $asset ), 'Missing local loop asset: ' . $asset );
}
$wide_first = $regular_xpath->query( '../picture/source[@media="(min-width: 1100px)"]', $loop )->item( 0 );
$phone_first = $regular_xpath->query( '../picture/img[@alt=""]', $loop )->item( 0 );
ktk_test_check( ! $loop->hasAttribute( 'poster' ) && $wide_first && $phone_first, 'One responsive first frame without duplicate requests' );
foreach ( array( 'crawl-wide-first.webp' => $wide_first->getAttribute( 'srcset' ), 'crawl-first.webp' => $phone_first->getAttribute( 'src' ) ) as $asset => $url ) {
    ktk_test_check( ktk_homepage_asset( $asset ) === $url && is_file( ABSPATH . '/staging/wp-content/mu-plugins/ktk-homepage-assets/' . $asset ), 'Missing first frame: ' . $asset );
}
ktk_test_check( 1 === $regular_xpath->query( '../button[@type="button" and normalize-space(@aria-label)!=""]', $loop )->length, 'The background video needs a labelled playback button' );
ktk_test_check( 0 === $xpath->query( '//*[@id="ktk-seasonal-hero"]//video' )->length, 'The active NYE hero must not load a background loop' );
$_GET['ktk_hero'] = 'halloween';
$halloween_hero = ktk_homepage_seasonal_hero( $regular_instant );
$halloween_document = new DOMDocument();
$halloween_document->loadHTML( '<!doctype html><html><body>' . $halloween_hero . '</body></html>', LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING );
$halloween_xpath = new DOMXPath( $halloween_document );
ktk_test_check( false !== strpos( $halloween_hero, 'ktk-hero-panel--regular ktk-hero-panel--pink' ), 'Halloween must pair with the pink regular panel' );
ktk_test_check( false !== strpos( $halloween_hero, 'class="ktk-hero-halloween-detail"><strong>2027</strong>' ), 'Halloween must show the event year instead of an unconfirmed time' );
ktk_test_check( false === strpos( $halloween_hero, 'Join the regular crawl' ), 'Superseded Halloween schedule explanation remains' );
$halloween_links = $halloween_xpath->query( '//article[@data-campaign="halloween"]//a' );
ktk_test_check( 1 === $halloween_links->length, 'Halloween must render exactly one store link' );
ktk_test_check( '51' === $halloween_links->item( 0 )->getAttribute( 'data-product-id' ) && 'hero-halloween' === $halloween_links->item( 0 )->getAttribute( 'data-book' ), 'The Halloween button must identify the Halloween product' );
ktk_test_check( 'https://krawlthroughkrakow.com/staging/store2/halloween-pub-crawl-51/#book' === $halloween_links->item( 0 )->getAttribute( 'href' ), 'Halloween availability is determined in the store' );
ktk_test_check( 'Book now' === trim( $halloween_links->item( 0 )->textContent ), 'The Halloween button must say Book now' );
ktk_test_check( false !== strpos( $halloween_hero, '>Halloween</span>' ), 'The seasonal heading must use Halloween' );
ktk_test_check( false !== strpos( $halloween_hero, '31 October' ) && false === strpos( $halloween_hero, 'Thursday 29' ), 'Halloween must not reuse the previous multi-night schedule' );
ktk_test_check( false === strpos( $halloween_hero, 'Best costumes win prizes.' ), 'An unconfirmed Halloween must not promise prizes' );
ktk_test_check( false !== strpos( ktk_homepage_asset( 'hero.css' ), '?v=' . $hero_css_hash ), 'Hero stylesheet must use its content hash for cache invalidation' );
ktk_test_check( false !== strpos( ktk_homepage_asset( 'font-resilience.css' ), '?v=' . $font_resilience_hash ), 'Embedded font stylesheet must use its content hash for cache invalidation' );
ktk_test_check( false !== strpos( $body, 'https://krawlthroughkrakow.com/staging/store2/pub-crawl-28/#book' ), 'Book links leave the staging store' );
ktk_test_check( 1 === substr_count( $body, 'id="ktk-cta"' ), 'Production floating CTA must render exactly once' );
ktk_test_check( 0 === $xpath->query( '//*[contains(concat(" ", normalize-space(@class), " "), " et_pb_text_1 ")]' )->length, 'The owner-removed pink reserve tab must stay absent' );
ktk_test_check( false === strpos( $body, '<script' ), 'Captured content must not reintroduce production scripts' );
foreach ( array( 'data-cmp-info=', 'data-suppressedsrc=', '_iub_cs_activate' ) as $runtime_state ) {
    ktk_test_check( false === strpos( $body, $runtime_state ), 'Captured consent runtime state remains: ' . $runtime_state );
}
ktk_test_check( false === strpos( $body, '__KTK_' ), 'Unresolved portable URL marker' );
foreach ( range( 0, 4 ) as $section ) {
    ktk_test_check( 1 === preg_match( '/\bet_pb_section_' . $section . '\b/', $body ), 'Missing retained homepage section ' . $section );
}
foreach ( range( 5, 12 ) as $section ) {
    ktk_test_check( 0 === preg_match( '/\bet_pb_section_' . $section . '\b/', $body ), 'Owner-removed homepage section remains: ' . $section );
}
foreach ( array( 'player.vimeo.com/video/892352668', 'maps/d/embed' ) as $removed_embed ) {
    ktk_test_check( false === strpos( $body, $removed_embed ), 'Owner-removed embed remains: ' . $removed_embed );
}
ktk_test_check( false === strpos( $body, 'Hungry and Thirsty?' ), 'The brunch banner must stay removed' );
foreach ( array( 'main-header', 'mobile_menu', 'main-content', 'et_pb_gallery', 'id="story"', 'id="students"', 'id="crawl"', 'id="meeting"' ) as $required ) {
    ktk_test_check( false !== strpos( $body, $required ), 'Missing production content: ' . $required );
}
ktk_test_check( false !== strpos( $body, '/staging/wp-content/mu-plugins/ktk-homepage-assets/parity/' ), 'Production images are not localized' );
ktk_test_check( false === strpos( $body, 'href="https://krawlthroughkrakow.com/store2/' ), 'Production store link escaped localization' );
ktk_test_check( false !== strpos( ktk_homepage_parity_body_class(), 'et_non_fixed_nav' ), 'Production nonfixed header behavior is missing' );
$_GET['ktk_hero'] = 'nye';
$nye_hero = ktk_homepage_seasonal_hero( ( new DateTimeImmutable( '2026-10-15T12:00:00+02:00' ) )->getTimestamp() );
ktk_test_check( false === strpos( $nye_hero, 'ktk-hero-panel--pink' ), 'NYE must retain the dark regular panel' );
ktk_test_check( false !== strpos( $nye_hero, '>2027</text>' ) && false === strpos( $nye_hero, '>2024<' ), 'Original flag artwork must use the current event year, not historical AI copy' );
$document->loadHTML( '<!doctype html><html><body>' . $nye_hero . '</body></html>', LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING );
$xpath = new DOMXPath( $document );
$nye_links = $xpath->query( '//a[@data-book="hero-nye"]' );
ktk_test_check( 1 === $nye_links->length, 'The NYE preview must render exactly one seasonal booking link' );
ktk_test_check( '32' === $nye_links->item( 0 )->getAttribute( 'data-product-id' ), 'NYE must attribute booking clicks to product 32' );
ktk_test_check( 'https://krawlthroughkrakow.com/staging/store2/nye-pub-crawl-32/' === $nye_links->item( 0 )->getAttribute( 'href' ), 'NYE hero must open its own staging product at the top' );
ktk_test_check( 1 === $xpath->query( '//h1' )->length, 'The hero must have one semantic primary heading' );
foreach ( array( 'unknown', '"><script>alert(1)</script>', array( 'nye' ) ) as $invalid_campaign ) {
    $_GET['ktk_hero'] = $invalid_campaign;
    ktk_test_check( 'nye' === ktk_homepage_hero_campaign( $nye_instant ) && 'regular' === ktk_homepage_hero_campaign( $regular_instant ), 'Unsupported seasonal preview values must follow the calendar' );
}
$_GET['ktk_hero'] = 'nye';
$ktk_test_home = 'https://krawlthroughkrakow.com';
$ktk_test_environment = 'production';
ktk_test_check( 'regular' === ktk_homepage_hero_campaign( $regular_instant ), 'Preview parameters must not change a production campaign' );
ktk_test_check( 1 === substr_count( ktk_homepage_static_body( $regular_instant ), 'href="https://krawlthroughkrakow.com/city-partners/"' ), 'Production must link to the public partner directory once' );
$ktk_test_home = 'https://krawlthroughkrakow.com/staging';
$ktk_test_environment = 'staging';
unset( $_GET['ktk_hero'] );
echo "Homepage integration tests passed: cleanup, consent loaders, SEO, route scoping, dependencies, shortcode, seasonal hero, product attribution, and content.\n";
