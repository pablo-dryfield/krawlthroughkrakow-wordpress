<?php
/** CLI-only isolated carrier. It never loads WordPress or connects to a service. */
if (PHP_SAPI !== 'cli') exit;
$input = json_decode(stream_get_contents(STDIN), true, 512, JSON_THROW_ON_ERROR);
define('ABSPATH', $input['root'] . '/');
define('WP_CONTENT_DIR', $input['root'] . '/wp-content');
define('WP_ROCKET_ADVANCED_CACHE', true);
define('KTK_FIRST_PARTY_CONSENT', $input['consent'] ?? true);
foreach (($input['flags'] ?? array()) as $flag => $value) {
    if (!in_array($flag, array('WP_ADMIN', 'DOING_AJAX', 'REST_REQUEST', 'DONOTCACHEPAGE'), true)) throw new RuntimeException('Unexpected fixture flag');
    define($flag, $value);
}
$_SERVER = $input['server'] ?? array();
$_GET = $input['get'] ?? array();
$_COOKIE = $input['cookies'] ?? array();
$_POST = $input['post'] ?? array();
$original = serialize(array($_SERVER, $_GET, $_COOKIE, $_POST));
$GLOBALS['fixture_hooks'] = array();
function home_url($path = '/') { return $GLOBALS['fixture_input']['home'] ?? 'https://krawlthroughkrakow.com/staging/'; }
function site_url($path = '/') { return $GLOBALS['fixture_input']['site'] ?? 'https://krawlthroughkrakow.com/staging/'; }
function add_filter(...$args) { $GLOBALS['fixture_hooks'][] = $args; }
if (!empty($input['nativeFilterApi'])) {
    function has_filter($tag, $callback) {
        foreach ($GLOBALS['fixture_hooks'] as $hook) {
            if (($hook[0] ?? null) === $tag && ($hook[1] ?? null) === $callback) return $hook[2] ?? 10;
        }
        return false;
    }
}
$GLOBALS['fixture_input'] = $input;
$mode = $input['mode'];
if ($mode === 'query') {
    require $input['source'];
    $result = array(
        'pure' => ktk_staging_campaign_cache_query_allowed($_SERVER, $_GET, $_COOKIE, $_POST),
        'guarded' => ktk_staging_campaign_cache_request_allowed($_SERVER, $_GET, $_COOKIE, $_POST),
        'sourcesReady' => ktk_staging_campaign_cache_context_ready(),
    );
} elseif ($mode === 'producer') {
    require $input['source'];
    $buffer = $input['buffer'];
    $files = $input['files'] ?? array(WP_CONTENT_DIR . '/wp-rocket-config/krawlthroughkrakow.com.staging.php');
    $after = ktk_staging_campaign_cache_config($buffer, $files);
    $result = array('after' => $after, 'repeat' => ktk_staging_campaign_cache_config($after, $files), 'hooks' => $GLOBALS['fixture_hooks']);
} elseif ($mode === 'include') {
    $rocket_cache_ignored_parameters = array('utm_source' => 0);
    require $input['source'];
    $result = array('keys' => array_keys($rocket_cache_ignored_parameters), 'privateCalls' => $GLOBALS['fixture_private_calls'] ?? 0);
} elseif ($mode === 'privacy') {
    require $input['source'];
    $result = array(
        'ready' => ktk_staging_saved_campaign_private_response(),
        'noCacheFlag' => defined('DONOTCACHEPAGE') && DONOTCACHEPAGE === true,
        'generationDenied' => ktk_staging_saved_campaign_disable_generation(true) === false,
        'hooks' => $GLOBALS['fixture_hooks'],
        'maximumPriority' => PHP_INT_MAX,
    );
} else {
    throw new RuntimeException('Unknown fixture mode');
}
$result['globalsExact'] = $original === serialize(array($_SERVER, $_GET, $_COOKIE, $_POST));
echo json_encode($result, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES);
