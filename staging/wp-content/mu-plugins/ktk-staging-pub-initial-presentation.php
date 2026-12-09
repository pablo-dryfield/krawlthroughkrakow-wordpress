<?php
/** Staging Pub Crawl: remove only three exact, independently redundant style tags. */
if (!defined('ABSPATH')) { exit; }

final class KTK_Staging_Pub_Initial_Presentation {
    private const SCOPE_SHA256 = '9f25be147f5fdc0e4e6b36f11d8760075dbdc47bbd338acbad2c693e6f25432f';
    private const CSS_SHA256 = 'f4d8445ebc135d17f2d387b6ceb2719927fa3107e04627e538c79dbcb9dd4191';

    /** Reuse the reviewed public template scope; this never grants cache access. */
    public static function request_scope() {
        $file = __DIR__ . '/ktk-staging-pub-native-optimizers.php';
        return is_file($file) && !is_link($file) && hash_file('sha256', $file) === self::SCOPE_SHA256
            && is_callable(array('KTK_Staging_Pub_Native_Optimizers', 'public_request'))
            && KTK_Staging_Pub_Native_Optimizers::public_request();
    }

    /** Start outside the existing consent buffer, so its original output is final. */
    public static function begin() {
        if (self::request_scope()) { ob_start(array(__CLASS__, 'transform')); }
    }

    public static function transform($html) {
        try {
            if (!is_string($html) || strlen($html) > 2097152 || http_response_code() !== 200 || !self::request_scope()
                || !class_exists('WP_HTML_Tag_Processor')
                || !is_callable(array('KTK_Storefront_Catalog_View', 'product_fonts_in_head'))
                || !function_exists('ktk_consent_bundle_ready') || !ktk_consent_bundle_ready()
                || substr_count($html, '</head>') !== 1 || substr_count($html, '</body>') !== 1
                || substr_count($html, 'id="ktk-storefront-root"') !== 1
                || strpos($html, 'data-ktk-product-hydration="1"') === false
                || str_contains($html, 'ktk-consent-recovery') || str_contains($html, 'ktk-pub-consent-css')
                || str_contains($html, 'ktk-pub-polish-preload')) { return $html; }
            // An unreviewed response policy retains the complete original response.
            foreach (headers_list() as $header) {
                if (preg_match('/^content-security-policy(?:-report-only)?:/i', $header)) { return $html; }
            }

            $content = dirname(__DIR__);
            $pins = array(
                'mu-plugins/ktk-consent.php' => '4c6554e4d6aaa49c9119262608d704c1064a1d1acf210b036ae3b35c79e14c32',
                'mu-plugins/ktk-consent-assets/consent.css' => self::CSS_SHA256,
                'plugins/ktk-storefront/includes/class-ktk-storefront-catalog-view.php' => '150008af4410a3d0e8fbcb6b39b79ace9fec057c5be6bb1caef81ae874edde45',
                'plugins/ktk-storefront/assets/storefront-montserrat-polish.woff2' => '53e931d38780aeac2231a1dc384a292dc6da840a7fef6bde54ce388907054eda',
            );
            foreach ($pins as $relative => $expected) {
                $path = $content . '/' . $relative;
                if (!is_file($path) || is_link($path) || filesize($path) > 1048576
                    || str_replace('\\', '/', (string)realpath($path)) !== str_replace('\\', '/', $path)
                    || hash_file('sha256', $path) !== $expected) { return $html; }
            }
            if (!KTK_Storefront_Catalog_View::product_fonts_in_head($html)) { return $html; }

            $href = 'https://krawlthroughkrakow.com/staging/wp-content/mu-plugins/ktk-consent-assets/consent.css?v=f4d8445ebc13';
            $link = '<link rel="stylesheet" href="' . $href . '">';
            if (substr_count($html, $link) !== 1) { return $html; }
            $tags = new WP_HTML_Tag_Processor($html); $stylesheets = 0; $roots = 0; $bootstraps = 0;
            while ($tags->next_tag()) {
                $id = $tags->get_attribute('id'); $tag = $tags->get_tag();
                if ($id === 'ktk-consent') { if ($tag !== 'SECTION') { return $html; } $roots++; }
                if ($id === 'ktk-consent-bootstrap') { if ($tag !== 'SCRIPT') { return $html; } $bootstraps++; }
                $url = $tags->get_attribute('href');
                if (is_string($url) && str_contains($url, 'ktk-consent-assets/consent.css')) {
                    if ($tag !== 'LINK' || $url !== $href || $tags->get_attribute('rel') !== 'stylesheet') { return $html; }
                    $stylesheets++;
                }
            }
            if ($stylesheets !== 1 || $roots !== 1 || $bootstraps !== 1) { return $html; }

            // These complete current-version tags have separate all-body computed
            // style, pixel, consent, no-JS and matched payload/timing evidence.
            // A changed/missing/duplicate tag refuses the whole rewrite. No
            // generic selector purge or vendor stylesheet source is embedded.
            $known = array(
                'wp-block-library-inline-css' => 'f4db73ab7110c8715110dda8f1945f7fa4e5aca526e5ef5065330e9648948f68',
                'global-styles-inline-css' => '4f232c6f57bb18f0646f1e375e81214d4953773be0ae9c20af2eb481c3ea267d',
                'divi-dynamic-critical-inline-css' => 'ca00a281612f3be615bd7b8030920f861e82e73cef0b5c4ab722108086ffe455',
            );
            $remove = array();
            foreach ($known as $id => $expected) {
                $pattern = '~<style\b(?=[^>]*\bid="' . preg_quote($id, '~') . '")[^>]*>.*?</style>~is';
                if (preg_match_all($pattern, $html, $matches) !== 1
                    || hash('sha256', $matches[0][0]) !== $expected) { return $html; }
                $remove[] = $matches[0][0];
            }
            return str_replace($remove, '', $html);
        } catch (Throwable $error) { return $html; }
    }
}

add_action('muplugins_loaded', array('KTK_Staging_Pub_Initial_Presentation', 'begin'), -10001);
