<?php
define('ABSPATH', dirname(__DIR__, 2));
$callbacks = array();
function add_action($name, $callback, $priority = 10, ...$args) { global $callbacks; $callbacks[$name][$priority][] = $callback; }
function home_url($path) { return 'https://krawlthroughkrakow.com/staging' . $path; }
function content_url($path) { return 'https://krawlthroughkrakow.com/staging/wp-content' . $path; }
function esc_url($value) { return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
function ktk_consent_enabled() { return $GLOBALS['consent_enabled'] ?? true; }
require ABSPATH . '/staging/wp-content/mu-plugins/ktk-code-pages.php';
$checks = 0;
function ensure($pass, $name) { global $checks; $checks++; if (!$pass) { throw new RuntimeException($name); } }
$hash = 'f4d8445ebc135d17f2d387b6ceb2719927fa3107e04627e538c79dbcb9dd4191';
$link = '<link rel="stylesheet" href="' . content_url('/mu-plugins/ktk-consent-assets/consent.css?v=f4d8445ebc13') . '">';
$script = '<script id="ktk-consent-bootstrap">window.fixture = "unchanged";</script>';
$before = '<html><head>' . $script . $link . '</head><body data-ktk-page="new-years-eve"><button>Keep</button></body></html>';
$after = ktk_pages_nye_inline_consent_css($before);
$css = file_get_contents(ABSPATH . '/staging/wp-content/mu-plugins/ktk-consent-assets/consent.css');
$css = str_replace('url("../ktk-homepage-assets/montserrat-variable-latin.woff2")', 'url("' . content_url('/mu-plugins/ktk-homepage-assets/montserrat-variable-latin.woff2') . '")', $css);
$inline = '<style id="ktk-nye-consent-styles" data-source-sha256="' . $hash . '">' . $css . '</style>';
ensure(str_replace($inline, $link, $after) === $before && $after !== $before, 'Complete exact response inverse');
ensure(substr_count($after, $script) === 1, 'Consent script and existing body bytes retained');
ensure(ktk_pages_nye_inline_consent_css($after) === $after, 'Idempotent second pass');
$with_selector = str_replace('<head>', '<head><style>body[data-ktk-page="new-years-eve"]{color:inherit}</style>', $before);
ensure(ktk_pages_nye_inline_consent_css($with_selector) !== $with_selector, 'Inline route selectors are not mistaken for another body');
foreach (array(null, '', str_repeat('x', 2097153), str_replace('new-years-eve', 'how-to-join', $before), str_replace($link, '', $before), str_replace($link, $link . $link, $before), str_replace($script, '', $before), str_replace('v=f4d8445ebc13', 'v=unknown', $before)) as $bad) {
    ensure(ktk_pages_nye_inline_consent_css($bad) === $bad, 'Unknown scope or source retains original response');
}
$root = sys_get_temp_dir() . '/ktk-nye-consent-css-' . bin2hex(random_bytes(12)); mkdir($root); mkdir($root . '/ktk-consent-assets');
$source = ABSPATH . '/staging/wp-content/mu-plugins/ktk-consent-assets/consent.css'; $fixture = $root . '/ktk-consent-assets/consent.css'; copy($source, $fixture);
$f = new ReflectionFunction('ktk_pages_nye_inline_consent_css'); $code = implode('', array_slice(file($f->getFileName()), $f->getStartLine() - 1, $f->getEndLine() - $f->getStartLine() + 1));
eval(str_replace(array('function ktk_pages_nye_inline_consent_css(', '__DIR__'), array('function ktk_nye_consent_fixture(', var_export($root, true)), $code));
try { ensure(ktk_nye_consent_fixture($before) === $after, 'Exact private fixture activates'); file_put_contents($fixture, file_get_contents($fixture) . ' '); ensure(ktk_nye_consent_fixture($before) === $before, 'CSS drift retains linked fallback'); unlink($fixture); ensure(ktk_nye_consent_fixture($before) === $before, 'Missing CSS retains linked fallback'); }
finally { if (is_file($fixture)) { unlink($fixture); } rmdir($root . '/ktk-consent-assets'); rmdir($root); }
$_SERVER['HTTP_HOST'] = 'krawlthroughkrakow.com'; $_SERVER['REQUEST_METHOD'] = 'GET'; $_SERVER['REQUEST_URI'] = '/staging/new-years-eve/';
$callback = $callbacks['muplugins_loaded'][-10001][0];
$consent_source = file_get_contents(ABSPATH . '/staging/wp-content/mu-plugins/ktk-consent.php');
ensure(str_contains($consent_source, "}, -10000);"), 'Current consent buffer priority remains source-bound');
ob_start(); $callback(); ob_start(static fn($v) => str_replace('<head>', '<head>' . $script . $link, $v)); echo '<html><head></head><body data-ktk-page="new-years-eve">Keep</body></html>'; ob_end_flush(); ob_end_flush(); $nested = ob_get_clean();
ensure(str_contains($nested, $inline) && str_contains($nested, $script) && !str_contains($nested, $link), 'Outer buffer sees completed consent classification');
foreach (array(array('POST', '/staging/new-years-eve/'), array('GET', '/staging/'), array('GET', '/staging/contact/'), array('GET', '/staging/wp-json/'), array('GET', '/new-years-eve/')) as [$method, $uri]) { $_SERVER['REQUEST_METHOD'] = $method; $_SERVER['REQUEST_URI'] = $uri; $level = ob_get_level(); $callback(); ensure(ob_get_level() === $level, 'Other methods/routes do not register a buffer'); }
$_SERVER['REQUEST_METHOD'] = 'GET'; $_SERVER['REQUEST_URI'] = '/staging/new-years-eve/'; $GLOBALS['consent_enabled'] = false; $level = ob_get_level(); $callback(); ensure(ob_get_level() === $level, 'Inactive consent remains untouched');
echo "NYE consent CSS transfer boundaries: $checks passed; scripts and real state untouched\n";
