<?php
/** Staging Pub Crawl experiment: request-time options only; stored settings stay exact. */
if (!defined('ABSPATH')) { exit; }

final class KTK_Staging_Pub_Native_Optimizers {
    private const CONTEXT_SHA256 = '2d43b96505d9660a6ba50e4ca98ef400f20adeda9ef377940e0dc9ebc1ece257';

    /** Only neutral, source-bound Pub Crawl HTML generation; never a cache authority. */
    public static function public_request() {
        $server = $_SERVER; $get = $_GET; $cookies = $_COOKIE; $post = $_POST;
        if (!is_array($server) || !is_array($get) || !is_array($cookies) || !is_array($post) || $cookies || $post
            || !function_exists('home_url') || !function_exists('site_url')
            || home_url('/') !== 'https://krawlthroughkrakow.com/staging/'
            || site_url('/') !== 'https://krawlthroughkrakow.com/staging/'
            || !defined('KTK_FIRST_PARTY_CONSENT') || KTK_FIRST_PARTY_CONSENT !== true
            || ($server['HTTP_HOST'] ?? null) !== 'krawlthroughkrakow.com'
            || !in_array($server['REQUEST_METHOD'] ?? null, array('GET', 'HEAD'), true)) { return false; }
        foreach (array('HTTP_COOKIE', 'HTTP_AUTHORIZATION', 'REDIRECT_HTTP_AUTHORIZATION', 'HTTP_X_WP_NONCE', 'PHP_AUTH_USER', 'PHP_AUTH_PW', 'REMOTE_USER', 'HTTP_ORIGIN') as $key) {
            if (($server[$key] ?? '') !== '') { return false; }
        }
        foreach (array('DONOTCACHEPAGE', 'DONOTROCKETOPTIMIZE', 'DOING_AJAX', 'REST_REQUEST', 'WP_ADMIN') as $flag) {
            if (defined($flag) && constant($flag)) { return false; }
        }
        $root = str_replace('\\', '/', (string)realpath(dirname(__DIR__, 2)));
        if (!$root || basename($root) !== 'staging' || !is_string(ABSPATH)
            || str_replace('\\', '/', (string)realpath(ABSPATH)) !== $root
            || str_replace('\\', '/', (string)realpath(__DIR__)) !== $root . '/wp-content/mu-plugins') { return false; }
        $context = __DIR__ . '/ktk-staging-campaign-cache-context.php';
        if (!is_file($context) || is_link($context) || hash_file('sha256', $context) !== self::CONTEXT_SHA256) { return false; }
        require_once $context;
        if (!ktk_staging_campaign_cache_context_ready()) { return false; }
        foreach (array(
            'inc/classes/admin/class-options-data.php' => 'c8efd0469da238a3f41eb19f92c748fce5ac36218e680bffc8a3876cb863ece2',
            'inc/Engine/Optimization/DelayJS/HTML.php' => '7131835ef3804afcf5ae6dcdf5b9f2b39aca38c5a2b8594143ec3a0b70acc4e3',
            'inc/Engine/Optimization/DelayJS/Subscriber.php' => 'eac5c8a4048a5ec6a156cf71d8a24477d78488c0f2b51c5547f550c1332078ae'
        ) as $relative => $expected) {
            $path = $root . '/wp-content/plugins/wp-rocket/' . $relative;
            if (!is_file($path) || is_link($path) || str_replace('\\', '/', (string)realpath($path)) !== $path || hash_file('sha256', $path) !== $expected) { return false; }
        }
        $path = '/staging/store2/pub-crawl-28/';
        $raw = $server['QUERY_STRING'] ?? null;
        $uri = $server['REQUEST_URI'] ?? null;
        if (!is_string($raw) || !is_string($uri) || strlen($raw) > 4096 || substr_count($raw, '&') > 10) { return false; }
        if ($raw === '') { return $get === array() && $uri === $path; }
        if ($uri !== $path . '?' . $raw) { return false; }
        // This is a template-option decision, not a cache authority. Parse a copy
        // of the raw query so WordPress's later magic quotes cannot change it.
        // The maintained parser still enforces the exact bounded public syntax.
        parse_str($raw, $get);
        if (!array_key_exists('ad_id', $get)) {
            $get['ad_id'] = 'ktk_public_option_scope';
            $raw .= '&ad_id=ktk_public_option_scope';
            $server['QUERY_STRING'] = $raw;
            $server['REQUEST_URI'] = $path . '?' . $raw;
        }
        return ktk_staging_campaign_cache_query_allowed($server, $get, array(), array());
    }

    public static function delay_js($value) {
        return self::public_request() ? 0 : $value;
    }

    public static function concatenate_js($value) {
        // DelayJS's existing subscriber suppresses this option while enabled.
        // Preserve that effective false value when this one-page delay is off.
        return self::public_request() ? false : $value;
    }
}

add_filter('pre_get_rocket_option_delay_js', array('KTK_Staging_Pub_Native_Optimizers', 'delay_js'), PHP_INT_MAX);
add_filter('pre_get_rocket_option_minify_concatenate_js', array('KTK_Staging_Pub_Native_Optimizers', 'concatenate_js'), PHP_INT_MAX);
