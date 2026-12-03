<?php
if (PHP_SAPI !== 'cli-server' || !in_array($_SERVER['REMOTE_ADDR'] ?? '', array('127.0.0.1', '::1'), true)) { http_response_code(403); exit; }
define('ABSPATH', dirname(__DIR__, 3));
$environment = $_GET['environment'] ?? 'production';
$home = $_GET['fixture_home'] ?? 'https://krawlthroughkrakow.com' . ($environment === 'staging' ? '/staging' : '');
$site = $_GET['fixture_site'] ?? $home; $hooks = array();
$_SERVER['HTTP_HOST'] = $_GET['fixture_host'] ?? 'krawlthroughkrakow.com';
$query = $_GET['preserved_query'] ?? '';
$_SERVER['REQUEST_URI'] = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) . ($query !== '' ? '?' . $query : '');
function home_url($path = '/') { return $GLOBALS['home'] . $path; }
function site_url($path = '/') { return $GLOBALS['site'] . $path; }
function add_action($name, $callback, $priority = 10) { $GLOBALS['hooks'][$name][] = $callback; }
function nocache_headers() { header('Cache-Control: no-cache, no-store'); }
function wp_safe_redirect($url, $code, ...$unused) { http_response_code($code); header('Location: ' . $url); }
require ABSPATH . '/staging/wp-content/mu-plugins/ktk-reviewed-legacy-routes.php';
ktk_reviewed_legacy_register();
foreach ($hooks['template_redirect'] ?? array() as $callback) { $callback(); }
echo 'untouched';
