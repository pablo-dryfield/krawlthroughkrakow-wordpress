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
ensure(str_contains($html, '<style id="ktk-nye-inline-styles">') && str_contains($html, 'data-ktk-nye-full-style') && str_contains($html, '<noscript>'), 'Initial styles, complete async CSS and original no-JS files are present');
ensure(substr_count($html, 'data-ktk-style-href="') === 2 && str_contains($html, 'data-ktk-nye-runtime-style'), 'Both complete CSS files remain available after initial paint');
ensure(strpos($html, 'id="ktk-nye-display-fonts"') < strpos($html, 'id="ktk-nye-prime-font"') && strpos($html, 'id="ktk-nye-prime-font"') < strpos($html, 'id="ktk-nye-inline-styles"'), 'Display font is primed before the remaining initial CSS');
ensure(str_contains(ktk_pages_nye_critical_icon_html($page, '/home-fonts/'), '/home-fonts/nye-icons-critical-ede90f4fd58c.woff2'), 'Identical15-glyph NYE icons retain their full fallback');
ensure(!str_contains($html, '__KTK_PAGE_ASSETS__') && str_contains($html, '/review-assets/media/'), 'Relative asset URLs rebase');
ensure(ktk_pages_nye_inline_style_html(array('key' => 'how-to-join'), '/') === '', 'Other routes retain original stylesheet path');
$wrong = $page; $wrong['css'] = 'styles/00000000000000000000.css';
ensure(ktk_pages_nye_inline_style_html($wrong, '/') === '', 'CSS identity drift returns original linked stylesheet fallback');
$body_fixture = '<header id="main-header"><p>Header</p></header><main><a href="/#book">Keep</a></main>';
$body_result = ktk_pages_nye_bootstrap_body($body_fixture, $page);
$real_bundle = require $assets . 'nye-inline-styles.php';
ensure(str_replace('<script id="ktk-nye-early-navigation">' . $real_bundle['navigation'] . '</script>', '', $body_result) === $body_fixture, 'Early navigation has a complete body inverse');
ensure(substr_count($body_result, 'id="ktk-nye-early-navigation"') === 1, 'One navigation initializer');
ensure(ktk_pages_nye_bootstrap_body($body_fixture, array('key' => 'how-to-join')) === $body_fixture, 'Other routes retain exact body');
ensure(ktk_pages_nye_bootstrap_body('<main>Unknown header</main>', $page) === '<main>Unknown header</main>', 'Unknown header safely retains body');

// Exercise the exact function against small private filesystem fixtures. No application source is edited.
$root = sys_get_temp_dir() . '/ktk-nye-styles-' . bin2hex(random_bytes(12));
mkdir($root); mkdir($root . '/ktk-code-pages-assets'); mkdir($root . '/ktk-code-pages-assets/styles'); mkdir($root . '/ktk-code-pages-assets/content');
mkdir($root . '/ktk-homepage-assets'); mkdir($root . '/ktk-homepage-assets/parity');
$fixture = $root . '/ktk-code-pages-assets/';
$names = array($page['css'], 'font-resilience.css', 'runtime.css');
$hashes = array(); foreach ($names as $name) { file_put_contents($fixture . $name, 'a{color:pink}'); $hashes[$name] = hash_file('sha256', $fixture . $name); }
file_put_contents($fixture . 'content/new-years-eve.html', '<p>Fixture</p>'); file_put_contents($fixture . 'runtime.js', '/* Fixture */');
$bundle = array('mode' => 'critical-v2', 'body_sha256' => hash_file('sha256', $fixture . 'content/new-years-eve.html'), 'runtime_sha256' => hash_file('sha256', $fixture . 'runtime.js'), 'navigation' => '/* Fixture */', 'stylesheet' => $page['css'], 'sources' => $hashes, 'css' => 'a{color:pink}');
$bundle['font_css'] = 'a{color:pink}'; $bundle['icon_css'] = 'a{color:pink}'; $bundle['icon_sources'] = array();
foreach (array_keys($real_bundle['icon_sources']) as $name) { file_put_contents($root . '/ktk-homepage-assets/' . $name, 'fixture-font'); $bundle['icon_sources'][$name] = hash('sha256', 'fixture-font'); }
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
    foreach (array('content/new-years-eve.html', 'runtime.js') as $name) {
        $original = file_get_contents($fixture . $name); file_put_contents($fixture . $name, 'changed');
        ensure(ktk_nye_fixture_style_html($page, '/') === '', 'Body/runtime drift safely restores complete linked styles');
        file_put_contents($fixture . $name, $original);
    }
    foreach (array_keys($bundle['icon_sources']) as $name) {
        $path = $root . '/ktk-homepage-assets/' . $name; file_put_contents($path, 'changed');
        ensure(ktk_nye_fixture_style_html($page, '/') === '', 'Each icon source drift independently restores original styles');
        file_put_contents($path, 'fixture-font');
    }
    $bad_css = $bundle; $bad_css['css'] = '</style>';
    $bad_sources = $bundle; $bad_sources['sources'] = 'bad';
    $bad_script = $bundle; $bad_script['navigation'] = '</script>';
    $old_complete = $bundle; unset($old_complete['mode']);
    $old_critical = $bundle; unset($old_critical['font_css']);
    $bad_font = $bundle; $bad_font['font_css'] = '</style>';
    $bad_icon = $bundle; $bad_icon['icon_css'] = '</style>';
    $old_runtime = $bundle; $old_runtime['mode'] = 'critical';
    foreach (array(null, 'bad', $bad_css, $bad_sources, $bad_script, $old_complete, $old_critical, $bad_font, $bad_icon, $old_runtime) as $bad) {
        $save($bad); ensure(ktk_nye_fixture_style_html($page, '/') === '', 'Malformed bundle safely falls back');
    }
    unlink($fixture . 'nye-inline-styles.php');
    ensure(ktk_nye_fixture_style_html($page, '/') === '', 'Missing bundle safely falls back');
} finally {
    foreach (array_merge($names, array('nye-inline-styles.php', 'content/new-years-eve.html', 'runtime.js')) as $name) { if (is_file($fixture . $name)) { unlink($fixture . $name); } }
    foreach (array_keys($real_bundle['icon_sources']) as $name) { unlink($root . '/ktk-homepage-assets/' . $name); }
    rmdir($root . '/ktk-homepage-assets/parity'); rmdir($root . '/ktk-homepage-assets');
    rmdir($fixture . 'content'); rmdir($fixture . 'styles'); rmdir(rtrim($fixture, '/')); rmdir($root);
}
echo "NYE complete-style boundaries: $checks passed; application files and settings untouched\n";
