<?php
define('ABSPATH', dirname(__DIR__, 2));
function add_action(...$arguments) {}
function home_url($path) { return 'https://krawlthroughkrakow.com/staging' . $path; }
function esc_url($value) { return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
require ABSPATH . '/staging/wp-content/mu-plugins/ktk-code-pages.php';
$checks = 0;
function ensure($pass, $name) { global $checks; $checks++; if (!$pass) { throw new RuntimeException($name); } }
$assets = ABSPATH . '/staging/wp-content/mu-plugins/ktk-code-pages-assets/';
$page = require $assets . 'pages/new-years-eve.php';
$html = ktk_pages_nye_inline_style_html($page, '/review-assets/');
ensure(str_starts_with($html, '<style id="ktk-nye-inline-styles">'), 'Source-bound complete bundle is active');
ensure(!str_contains($html, '__KTK_PAGE_ASSETS__') && str_contains($html, '/review-assets/media/'), 'Relative asset URLs rebase');
ensure(ktk_pages_nye_inline_style_html(array('key' => 'how-to-join'), '/') === '', 'Other routes retain original stylesheet path');
$wrong = $page; $wrong['css'] = 'styles/00000000000000000000.css';
ensure(ktk_pages_nye_inline_style_html($wrong, '/') === '', 'CSS identity drift returns original linked stylesheet fallback');

// Exercise the exact function against small private filesystem fixtures. No application source is edited.
$root = sys_get_temp_dir() . '/ktk-nye-styles-' . bin2hex(random_bytes(12));
mkdir($root); mkdir($root . '/ktk-code-pages-assets'); mkdir($root . '/ktk-code-pages-assets/styles');
$fixture = $root . '/ktk-code-pages-assets/';
$names = array($page['css'], 'font-resilience.css', 'runtime.css');
$hashes = array(); foreach ($names as $name) { file_put_contents($fixture . $name, 'a{color:pink}'); $hashes[$name] = hash_file('sha256', $fixture . $name); }
$bundle = array('stylesheet' => $page['css'], 'sources' => $hashes, 'css' => 'a{color:pink}');
$save = static function ($value) use ($fixture) { file_put_contents($fixture . 'nye-inline-styles.php', '<?php return ' . var_export($value, true) . ';'); };
$f = new ReflectionFunction('ktk_pages_nye_inline_style_html');
$code = implode('', array_slice(file($f->getFileName()), $f->getStartLine() - 1, $f->getEndLine() - $f->getStartLine() + 1));
$code = str_replace(array('function ktk_pages_nye_inline_style_html(', '__DIR__'), array('function ktk_nye_fixture_style_html(', var_export($root, true)), $code);
eval($code);
try {
    $save($bundle); ensure(ktk_nye_fixture_style_html($page, '/') !== '', 'Fixture activates the real function');
    foreach ($names as $name) {
        file_put_contents($fixture . $name, 'a{color:black}');
        ensure(ktk_nye_fixture_style_html($page, '/') === '', 'Each stylesheet drift independently falls back: ' . $name);
        file_put_contents($fixture . $name, 'a{color:pink}');
    }
    foreach (array(null, 'bad', array('stylesheet' => $page['css'], 'css' => '</style>', 'sources' => $hashes), array('stylesheet' => $page['css'], 'css' => '', 'sources' => 'bad')) as $bad) {
        $save($bad); ensure(ktk_nye_fixture_style_html($page, '/') === '', 'Malformed bundle safely falls back');
    }
    unlink($fixture . 'nye-inline-styles.php');
    ensure(ktk_nye_fixture_style_html($page, '/') === '', 'Missing bundle safely falls back');
} finally {
    foreach (array_merge($names, array('nye-inline-styles.php')) as $name) { if (is_file($fixture . $name)) { unlink($fixture . $name); } }
    rmdir($fixture . 'styles'); rmdir(rtrim($fixture, '/')); rmdir($root);
}
echo "NYE complete-style boundaries: $checks passed; application files and settings untouched\n";
