<?php
/** Source-bound staging Pub Crawl image hint; no inputs, caching or provider changes. */
if (!defined('ABSPATH')) { exit; }

final class KTK_Staging_Cover_Preload {
    private const PRODUCT_ENTRY = 'storefront-product-0ccfe37919b0ea63.js'; // Generated product entry.
    private const CONTEXT_SHA256 = 'd579e6c9339ac549201e5f0bfc6ef7aadc0ae0340c66a4a1753667639e9d028e';
    private const SOURCESET_SHA256 = 'f7079636c901252138f1de660c7928fcae3af938b4b7f023ddd86debe20f69d5';
    private const SIZES_SHA256 = 'd5c694bde9f7d8f2c83322d493a232d2a9a00c22718b05a5b7697cf6f151bb8e';
    private const FALLBACK_SHA256 = '91af1b04674bd7b4daee57b7899807e3b4af22454c212d3fc1517688e5e57d80';
    private const PRELOAD_ID = 'ktk-pub-crawl-cover-preload';
    private static $started = false;

    /** Same public routes only; original globals remain untouched. */
    public static function request_scope() {
        if (class_exists('KTK_Storefront_Catalog_View')
            && is_callable(array('KTK_Storefront_Catalog_View', 'product_saved_browser_request_eligible'))
            && KTK_Storefront_Catalog_View::product_saved_browser_request_eligible()) { return true; }
        if (!function_exists('home_url') || !function_exists('site_url') || !function_exists('get_query_var')
            || home_url('/') !== 'https://krawlthroughkrakow.com/staging/'
            || site_url('/') !== 'https://krawlthroughkrakow.com/staging/'
            || !defined('KTK_STOREFRONT_URL') || KTK_STOREFRONT_URL !== 'https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/'
            || !defined('KTK_FIRST_PARTY_CONSENT') || KTK_FIRST_PARTY_CONSENT !== true
            || ($_SERVER['HTTP_HOST'] ?? '') !== 'krawlthroughkrakow.com'
            || !in_array($_SERVER['REQUEST_METHOD'] ?? '', array('GET', 'HEAD'), true)
            || (string)get_query_var('ktk_storefront') !== '1' || (string)get_query_var('ktk_storefront_path') !== 'pub-crawl-28'
            || !empty($_POST) || !empty($_COOKIE)
            || (function_exists('is_admin') && is_admin()) || (function_exists('is_user_logged_in') && is_user_logged_in())) { return false; }
        foreach (array('HTTP_COOKIE', 'HTTP_AUTHORIZATION', 'REDIRECT_HTTP_AUTHORIZATION', 'HTTP_X_WP_NONCE', 'PHP_AUTH_USER', 'PHP_AUTH_PW', 'REMOTE_USER', 'HTTP_ORIGIN') as $key) {
            if (($_SERVER[$key] ?? '') !== '') { return false; }
        }
        foreach (array('DOING_AJAX', 'REST_REQUEST', 'WP_ADMIN', 'DONOTCACHEPAGE') as $flag) {
            if (defined($flag) && constant($flag)) { return false; }
        }
        $uri = $_SERVER['REQUEST_URI'] ?? null;
        if (!is_string($uri)) { return false; }
        if (($_SERVER['QUERY_STRING'] ?? '') === '' && empty($_GET)
            && in_array($uri, array('/staging/store2/pub-crawl-28', '/staging/store2/pub-crawl-28/'), true)) { return true; }
        return class_exists('KTK_Storefront_Catalog_View')
            && is_callable(array('KTK_Storefront_Catalog_View', 'product_attribution_request_eligible'))
            && KTK_Storefront_Catalog_View::product_attribution_request_eligible();
    }

    private static function dependencies_ready() {
        $context = __DIR__ . '/ktk-staging-campaign-cache-context.php';
        if (!is_file($context) || is_link($context) || !hash_equals(self::CONTEXT_SHA256, hash_file('sha256', $context))
            || !function_exists('ktk_staging_campaign_cache_context_ready')
            || str_replace('\\', '/', (string)(new ReflectionFunction('ktk_staging_campaign_cache_context_ready'))->getFileName()) !== str_replace('\\', '/', (string)realpath($context))
            || !ktk_staging_campaign_cache_context_ready()
            || !function_exists('ktk_consent_bundle_ready') || ktk_consent_bundle_ready() !== true
            || !class_exists('KTK_Storefront_Product_View') || !is_callable(array('KTK_Storefront_Product_View', 'client_asset'))
            || KTK_Storefront_Product_View::client_asset() !== self::PRODUCT_ENTRY
            || !class_exists('WP_HTML_Tag_Processor') || !method_exists('WP_HTML_Tag_Processor', 'is_tag_closer')) { return false; }
        foreach (array('product-images/pub-crawl-01-360-323c9da70fb0.avif'=>'323c9da70fb0835be2fa33282da8dfe36f986df2009e4d86b8e68ad2f4817497','product-images/pub-crawl-01-720-bac596a38487.avif'=>'bac596a38487dab93f7c900fb76ab3a6a468ccdf45bb156f2ed5987273776c1c','product-images/pub-crawl-01-1080-99b420e4fffa.avif'=>'99b420e4fffa0cc4797d2c81665ed7c239d703d993ab0918dbba34a5c23fa9a2','product-images/pub-crawl-01-1440-bfedec97859e.avif'=>'bfedec97859ede3a76251ef47af390845dac39cb9befd95d29fefe864788efe6') as $relative => $expected) {
            $path = dirname(__DIR__) . '/plugins/ktk-storefront/assets/' . $relative;
            if (!is_file($path) || is_link($path) || !hash_equals($expected, hash_file('sha256', $path))) { return false; }
        }
        return true;
    }

    public static function begin() {
        if (self::$started || !self::request_scope()) { return; }
        if (ob_start(array(__CLASS__, 'transform'))) { self::$started = true; }
    }

    /** Only the new link is inserted. Unknown documents retain every original byte. */
    public static function transform($html) {
        if (!is_string($html) || strlen($html) > 2097152 || preg_match('//u', $html) !== 1) { return $html; }
        try {
            if (!self::request_scope() || http_response_code() !== 200 || !self::dependencies_ready()) { return $html; }
            $viewport = '<meta name="viewport" content="width=device-width, initial-scale=1">';
            if (substr_count($html, $viewport) !== 1) { return $html; }
            $seen = array('html' => 0, 'htmlEnd' => 0, 'head' => 0, 'headEnd' => 0, 'body' => 0, 'bodyEnd' => 0, 'charset' => 0, 'viewport' => 0, 'canonical' => 0, 'root' => 0, 'stage' => 0, 'source' => 0, 'image' => 0, 'module' => 0, 'h1' => 0);
            $depth = 0; $root = null; $stage = null; $source = null; $in_head = false;
            $processor = new WP_HTML_Tag_Processor($html);
            while ($processor->next_tag(array('tag_closers' => 'visit'))) {
                $tag = $processor->get_tag();
                if ($processor->is_tag_closer()) {
                    if ($tag === 'HTML') { $seen['htmlEnd']++; }
                    if ($tag === 'HEAD') { $seen['headEnd']++; $in_head = false; }
                    if ($tag === 'BODY') { $seen['bodyEnd']++; }
                    if ($tag === 'DIV') {
                        if ($stage === $depth) { $stage = null; }
                        if ($root === $depth) { $root = null; }
                        $depth--;
                    }
                    continue;
                }
                if ($tag === 'DIV') { $depth++; }
                $id = $processor->get_attribute('id');
                if ($id === self::PRELOAD_ID) { return $html; }
                if ($tag === 'HTML') { $seen['html']++; }
                if ($tag === 'HEAD') { $seen['head']++; $in_head = true; }
                if ($tag === 'BODY') {
                    if ($in_head || $seen['headEnd'] !== 1) { return $html; }
                    $seen['body']++;
                }
                if ($tag === 'META' && $processor->get_attribute('charset') !== null) {
                    if (!$in_head || strtoupper((string)$processor->get_attribute('charset')) !== 'UTF-8') { return $html; }
                    $seen['charset']++;
                }
                if ($tag === 'META' && $processor->get_attribute('name') === 'viewport') {
                    if (!$in_head || $processor->get_attribute('content') !== 'width=device-width, initial-scale=1') { return $html; }
                    $seen['viewport']++;
                }
                if ($tag === 'LINK') {
                    $rel = preg_split('/\s+/', strtolower(trim((string)$processor->get_attribute('rel'))));
                    if (in_array('preload', $rel, true) && strtolower((string)$processor->get_attribute('as')) === 'image') { return $html; }
                    if (in_array('canonical', $rel, true)) {
                        if (!$in_head || $processor->get_attribute('href') !== 'https://krawlthroughkrakow.com/staging/store2/pub-crawl-28/') { return $html; }
                        $seen['canonical']++;
                    }
                }
                if ($id === 'ktk-storefront-root') {
                    if ($tag !== 'DIV' || $processor->get_attribute('data-ktk-product-hydration') !== '1') { return $html; }
                    $seen['root']++; $root = $depth;
                }
                if ($tag === 'SCRIPT') {
                    $src = $processor->get_attribute('src');
                    if ($src === 'https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/assets/' . self::PRODUCT_ENTRY) {
                        if ($processor->get_attribute('type') !== 'module') { return $html; }
                        $seen['module']++;
                    } elseif (is_string($src) && preg_match('~/ktk-storefront/assets/storefront\.js(?:\?|$)~D', $src)) { return $html; }
                }
                if ($root === null) { continue; }
                if ($tag === 'H1') { $seen['h1']++; }
                if ($tag === 'DIV') {
                    $classes = preg_split('/\s+/', trim((string)$processor->get_attribute('class')));
                    if (in_array('ktk-gallery__stage', $classes, true)) { $seen['stage']++; $stage = $depth; }
                }
                if ($stage === null) { continue; }
                if ($tag === 'SOURCE') {
                    if ($processor->get_attribute('type') !== 'image/avif') { return $html; }
                    $srcset = $processor->get_attribute('srcset'); $sizes = $processor->get_attribute('sizes');
                    if (!is_string($srcset) || !is_string($sizes) || !hash_equals(self::SOURCESET_SHA256, hash('sha256', $srcset))
                        || !hash_equals(self::SIZES_SHA256, hash('sha256', $sizes))) { return $html; }
                    $seen['source']++; $source = array($srcset, $sizes);
                }
                if ($tag === 'IMG') {
                    $src = $processor->get_attribute('src');
                    if (!is_string($src) || !hash_equals(self::FALLBACK_SHA256, hash('sha256', $src))
                        || $processor->get_attribute('alt') !== 'Pub Crawl experience'
                        || $processor->get_attribute('fetchpriority') !== 'high'
                        || !in_array($processor->get_attribute('loading'), array(null, 'eager'), true)) { return $html; }
                    $seen['image']++;
                }
            }
            if (array_values($seen) !== array_fill(0, count($seen), 1) || $source === null || $depth !== 0 || $root !== null || $stage !== null) { return $html; }
            $preload = '<link id="' . self::PRELOAD_ID . '" rel="preload" as="image" type="image/avif" imagesrcset="'
                . htmlspecialchars($source[0], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') . '" imagesizes="'
                . htmlspecialchars($source[1], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') . '" fetchpriority="high">';
            return str_replace($viewport, $viewport . $preload, $html);
        } catch (Throwable $error) { return $html; }
    }
}
add_action('template_redirect', array('KTK_Staging_Cover_Preload', 'begin'), -9);
