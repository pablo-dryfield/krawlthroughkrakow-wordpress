<?php
/** Inline font delivery must retain all faces and fail back to the original link. */
error_reporting(E_ALL);
$root = dirname(__DIR__, 2);
$template = file_get_contents($root . '/tools/homepage-shortcode-plugin-template.php');
$start = strpos($template, 'function ktk_homepage_font_resilience_styles()');
$end = strpos($template, 'function ktk_homepage_product_url(', $start);
if ($start === false || $end === false) { throw new RuntimeException('Font delivery function missing'); }
$sandbox = sys_get_temp_dir() . '/ktk-font-delivery-' . bin2hex(random_bytes(12));
mkdir($sandbox . '/ktk-homepage-assets', 0700, true);
$file = $sandbox . '/ktk-homepage-assets/font-resilience.css';
function esc_url($value) { return htmlspecialchars($value, ENT_QUOTES, 'UTF-8'); }
function ktk_homepage_asset($file) { return '/owned/' . $file . '?v=fixture'; }
eval(str_replace('__DIR__', var_export($sandbox, true), substr($template, $start, $end - $start)));
$source = file_get_contents($root . '/staging/wp-content/mu-plugins/ktk-homepage-assets/font-resilience.css');
$fallback = '<link rel="stylesheet" href="/owned/font-resilience.css?v=fixture">';
$checks = 0;
try {
    file_put_contents($file, $source);
    if (ktk_homepage_font_resilience_styles() !== '<style id="ktk-homepage-font-resilience">' . $source . '</style>') {
        throw new RuntimeException('Every font byte and cascade position must be retained');
    }
    $checks++;
    foreach (array('', str_replace('@font-face', '@invalid-face', $source), $source . '</style><script>unexpected()</script>', $source . str_repeat(' ', 100000)) as $invalid) {
        file_put_contents($file, $invalid);
        if (ktk_homepage_font_resilience_styles() !== $fallback) { throw new RuntimeException('Invalid inline font source must use the original link'); }
        $checks++;
    }
    unlink($file);
    if (ktk_homepage_font_resilience_styles() !== $fallback) { throw new RuntimeException('Missing source must use the original link'); }
    $checks++;
} finally {
    if (is_file($file)) { unlink($file); }
    rmdir($sandbox . '/ktk-homepage-assets');
    rmdir($sandbox);
}
echo "Homepage font delivery checks: $checks passed\n";
