<?php
/** Plugin Name: KTK live social gallery */
defined('ABSPATH') || exit;

final class KTK_Social_Gallery {
    public static function route() {
        return ($_SERVER['HTTP_HOST'] ?? '') === 'krawlthroughkrakow.com'
            && in_array($_SERVER['REQUEST_METHOD'] ?? '', array('GET', 'HEAD'), true)
            && in_array(parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH), array('/gallery/', '/staging/gallery/'), true);
    }
    public static function render($html) {
        $marker = '<div class="et_pb_module et_pb_gallery et_pb_gallery_0 et_pb_bg_layout_light et_pb_gallery_grid">';
        $root = __DIR__ . '/ktk-social-gallery-assets/';
        if (substr_count($html, $marker) !== 1 || substr_count($html, '</head>') !== 1 || strpos($html, 'id="ktk-social-gallery"') !== false
            || !is_file($root . 'gallery.js') || !is_file($root . 'gallery.css')) { return $html; }
        $url = content_url('/mu-plugins/ktk-social-gallery-assets/');
        $assets = '<link rel="stylesheet" href="' . esc_url($url . 'gallery.css?v=' . substr(hash_file('sha256', $root . 'gallery.css'), 0, 12)) . '">'
            . '<script defer src="' . esc_url($url . 'gallery.js?v=' . substr(hash_file('sha256', $root . 'gallery.js'), 0, 12)) . '"></script>';
        $section = '<section id="ktk-social-gallery" aria-labelledby="ktk-social-gallery-title">'
            . '<h2 id="ktk-social-gallery-title">Latest Photos &amp; Reels</h2>'
            . '<p data-gallery-notice>See our latest nights out on Instagram.</p>'
            . '<button type="button" data-gallery-enable>Show Instagram Gallery</button>'
            . '<p role="status" aria-live="polite" data-gallery-status></p>'
            . '<div data-gallery-grid hidden></div>'
            . '<button type="button" data-gallery-more hidden>Load More</button>'
            . '<p><a href="https://www.instagram.com/krawlthroughkrakow/" target="_blank" rel="noopener noreferrer">View on Instagram ↗</a></p>'
            . '<dialog data-gallery-dialog aria-label="Gallery media"><button type="button" data-gallery-close aria-label="Close media">×</button><img alt=""><video controls playsinline preload="none" hidden></video><div data-gallery-embed hidden></div><a target="_blank" rel="noopener noreferrer">View on Instagram ↗</a></dialog>'
            . '</section>';
        return str_replace('</head>', $assets . '</head>', str_replace($marker, $section . $marker, $html));
    }
}
add_action('muplugins_loaded', static function () {
    if (!KTK_Social_Gallery::route()) { return; }
    ob_start(static function ($html) {
        try { return KTK_Social_Gallery::render($html); } catch (Throwable $error) { return $html; }
    });
}, -10003);
