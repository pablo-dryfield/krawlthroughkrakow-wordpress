<?php
/**
 * Plugin Name: KTK highlight video
 * Description: First-party, click-to-play highlights on Home, NYE and configured experiences.
 */

defined('ABSPATH') || exit;

final class KTK_Highlight_Video {
    private const ROOT = __DIR__ . '/ktk-highlight-video-assets/';

    public static function route() {
        if (($_SERVER['HTTP_HOST'] ?? '') !== 'krawlthroughkrakow.com'
            || !in_array($_SERVER['REQUEST_METHOD'] ?? '', array('GET', 'HEAD'), true)
            || isset($_GET['preview']) || isset($_GET['et_fb'])) { return ''; }
        $site = home_url('/');
        if (!in_array($site, array('https://krawlthroughkrakow.com/', 'https://krawlthroughkrakow.com/staging/'), true)) { return ''; }
        $base = parse_url($site, PHP_URL_PATH);
        $path = parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH);
        if (!is_string($path) || !str_starts_with($path, $base)) { return ''; }
        $path = substr($path, strlen($base));
        if ($path === '') { return 'home'; }
        if ($path === 'new-years-eve/') { return 'nye'; }
        // The catalogue can navigate to a product without a document reload.
        return preg_match('~^store2(?:/[a-z0-9-]+-[1-9][0-9]*)?/?$~D', $path) ? 'store' : '';
    }

    private static function url($file) {
        $path = self::ROOT . $file;
        if (!is_file($path) || is_link($path) || !is_readable($path)) { return ''; }
        return content_url('/mu-plugins/ktk-highlight-video-assets/' . $file . '?v=' . substr(hash_file('sha256', $path), 0, 12));
    }

    private static function cover($html, $home) {
        $first = $home ? '<div class="et_pb_module et_pb_gallery et_pb_gallery_0 ' : '<div class="et_pb_module et_pb_video et_pb_video_0">';
        $after = $home ? '<div class="et_pb_module et_pb_blurb et_pb_blurb_6 ' : '<div class="et_pb_button_module_wrapper et_pb_button_1_wrapper ';
        // The schedule now precedes the gallery. Keep the prior boundary valid
        // during staged installation and rollback, but reject mixed templates.
        $gallery_end = '<!--ktk-home-highlight-end-->';
        if ($home && str_contains($html, $gallery_end)) {
            if (str_contains($html, $after)) { return null; }
            $after = $gallery_end;
        }
        if (substr_count($html, $first) !== 1 || substr_count($html, $after) !== 1) { return null; }
        $start = strpos($html, $first);
        $end = strpos($html, $after);
        if ($end <= $start) { return null; }
        $old = substr($html, $start, $end - $start);
        if (substr_count($old, '<div class="et_pb_module ') !== 1
            || preg_match('~<(?:form|input|button|script)\b~i', $old)) { return null; }
        if ($home) {
            if (substr_count($old, '<img ') !== 9 || !str_contains($old, 'et_pb_gallery_fullwidth')) { return null; }
        } elseif (substr_count($old, 'uyoNnHguaOc') !== 2 || substr_count($old, '<iframe ') !== 1
            || !str_contains($old, 'data-ktk-embed-alternative="new-years-eve-0"')) { return null; }

        $image = self::url($home ? 'cover-square.avif' : 'cover-confetti.avif');
        if (!$image) { return null; }
        $label = $home ? 'Watch the highlights' : 'Watch our pub crawl';
        $page = $home ? 'home' : 'nye';
        $dimensions = $home ? 'width="1080" height="720"' : 'width="1013" height="760"';
        $cover = '<button type="button" class="ktkreel ktk-film ktk-film-' . $page . '" data-ktk-video="' . $page . '_cover"'
            . ' aria-haspopup="dialog" aria-label="' . $label . ', 57 seconds, music and flashing lights">'
            . '<img alt="" decoding="async" loading="lazy" fetchpriority="low" ' . $dimensions . ' src="' . esc_url($image) . '">'
            . '<span class="duration">0:57</span><span class="label"><i aria-hidden="true"></i>' . $label . '</span></button>'
            . '<noscript><style>button.ktk-film.ktkreel{display:none}</style><a href="https://media.krawlthroughkrakow.com/videos/ktk-highlights-v1/original.mp4">'
            . $label . ' (57 seconds, music and flashing lights)</a></noscript>';
        $length = $end - $start + ($after === $gallery_end ? strlen($gallery_end) : 0);
        $html = substr_replace($html, $cover, $start, $length);
        if ($home) { return $html; }

        $intro = '<div class="et_pb_column et_pb_column_4_4 et_pb_column_1 ';
        if (substr_count($html, $intro) !== 1) { return null; }
        $html = str_replace($intro, '<div class="ktk-film-intro et_pb_column et_pb_column_4_4 et_pb_column_1 ', $html);
        $html = str_replace(array('full of of additional extras', 'and the video below will give you'),
            array('full of additional extras', 'will give you'), $html);
        $html = preg_replace('~<div class="et_pb_module et_pb_video et_pb_video_1">\s*<div class="et_pb_video_box"></div>\s*</div>~', '', $html, 1);
        // Keep the existing Experience controls if a different embed is introduced.
        if (!preg_match('~<iframe\b[^>]*\bdata-ktk-(?:embed|map)-src=~i', $html)) {
            $html = preg_replace('~<style id="ktk-embed-preview-styles">[^<]*</style>\s*<script id="ktk-embed-preview-script"[^>]*></script>~', '', $html, 1);
        }
        return $html;
    }

    public static function render($html, $route) {
        $markers = array('home' => 'ktk-homepage-standalone', 'nye' => 'data-ktk-page="new-years-eve"', 'store' => 'ktk-storefront-page');
        if (!isset($markers[$route]) || !is_string($html) || strlen($html) > 2097152
            || substr_count($html, '</head>') !== 1 || substr_count($html, '</body>') !== 1
            || substr_count($html, 'id="ktk-consent-bootstrap"') !== 1 || str_contains($html, 'id="ktk-consent-recovery"')
            || str_contains($html, 'id="ktk-highlight-video"') || !preg_match('~<body\b[^>]*>~i', $html, $body)
            || !str_contains($body[0], $markers[$route])) { return $html; }
        $player = self::url('player.js');
        $style = self::url('player.css');
        $journey = self::url('video-journey.js');
        if (!$player || !$style) { return $html; }
        $scripts = array_values(array_filter(array($journey, $player)));
        $flags = ' data-cfasync="false" data-nowprocket data-no-optimize="1"';
        if ($route === 'store') {
            if (substr_count($html, 'id="ktk-storefront-root"') !== 1) { return $html; }
            // No second product fetch. No extra asset requests until React supplies an enabled slot.
            $assets = wp_json_encode(array($style, $scripts), JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT);
            $loader = <<<'JS'
(([css,scripts])=>{
  function load({detail}){
    window.KTK_PRODUCT_VIDEO=detail;
    const video=detail?.highlightVideo;
    if(!video?.gallery?.label && !video?.booking?.label)return;
    window.removeEventListener('ktk:product-video',load);
    const link=document.createElement('link');
    link.rel='stylesheet';link.href=css;document.head.append(link);
    for(const src of scripts){
      const script=document.createElement('script');
      script.async=false;script.src=src;document.head.append(script);
    }
  }
  window.addEventListener('ktk:product-video',load);
  if(window.KTK_PRODUCT_VIDEO)load({detail:window.KTK_PRODUCT_VIDEO});
})
JS;
            $tag = '<script id="ktk-highlight-video"' . $flags . '>' . $loader . '(' . $assets . ');</script>';
            return str_replace('</body>', $tag . '</body>', $html);
        }
        $candidate = self::cover($html, $route === 'home');
        if (!$candidate) { return $html; }
        $css = file_get_contents(self::ROOT . 'player.css');
        if (!$css || stripos($css, '</style') !== false) { return $html; }
        $head = '<style id="ktk-highlight-video">' . $css . '</style>';
        foreach ($scripts as $src) {
            $head .= '<script' . $flags . ' src="' . esc_url($src) . '" defer></script>';
        }
        return str_replace('</head>', $head . '</head>', $candidate);
    }
}

// Outside the consent (-10000) and page-specific font/CSS (-10001) buffers.
// A partial document, unrecognised layout or missing asset preserves the original response.
add_action('muplugins_loaded', static function () {
    $route = KTK_Highlight_Video::route();
    if (!$route) { return; }
    ob_start(static function ($html) use ($route) {
        try { return KTK_Highlight_Video::render($html, $route); }
        catch (Throwable $error) { return $html; }
    });
}, -10002);
