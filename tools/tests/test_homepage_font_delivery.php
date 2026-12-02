<?php
/** The critical-font hint must reuse the CSS URL and omit missing dependencies. */
error_reporting(E_ALL);
$root = dirname(__DIR__, 2);
$template = file_get_contents($root . '/tools/homepage-shortcode-plugin-template.php');
$start = strpos($template, 'function ktk_homepage_critical_font_hint()');
$end = strpos($template, 'function ktk_homepage_product_url(', $start);
if ($start === false || $end === false) { throw new RuntimeException('Font delivery function missing'); }
$sandbox = sys_get_temp_dir() . '/ktk-font-delivery-' . bin2hex(random_bytes(12));
mkdir($sandbox . '/ktk-homepage-assets', 0700, true);
$file = $sandbox . '/ktk-homepage-assets/montserrat-variable-latin.woff2';
$home = 'https://krawlthroughkrakow.com/staging';
function esc_url($value) { return htmlspecialchars($value, ENT_QUOTES, 'UTF-8'); }
function content_url($path) { return $GLOBALS['home'] . '/wp-content' . $path; }
eval(str_replace('__DIR__', var_export($sandbox, true), substr($template, $start, $end - $start)));
$checks = 0;
try {
    file_put_contents($file, 'fixture');
    foreach (array('https://krawlthroughkrakow.com/staging', 'https://krawlthroughkrakow.com') as $home) {
        $url = $home . '/wp-content/mu-plugins/ktk-homepage-assets/montserrat-variable-latin.woff2';
        if (ktk_homepage_critical_font_hint() !== '<link rel="preload" as="font" type="font/woff2" href="' . $url . '" crossorigin>') {
            throw new RuntimeException('A versioned or mismatched font URL would download twice');
        }
        $checks++;
    }
    unlink($file);
    if (ktk_homepage_critical_font_hint() !== '') { throw new RuntimeException('Missing font must omit its preload'); }
    $checks++;
    mkdir($file);
    if (ktk_homepage_critical_font_hint() !== '') { throw new RuntimeException('Directory must not produce a font preload'); }
    rmdir($file);
    $checks++;
} finally {
    if (is_file($file)) { unlink($file); }
    if (is_dir($file)) { rmdir($file); }
    rmdir($sandbox . '/ktk-homepage-assets');
    rmdir($sandbox);
}
echo "Homepage font delivery checks: $checks passed\n";
