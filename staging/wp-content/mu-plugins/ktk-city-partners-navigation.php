<?php
/** Plugin Name: KTK City Partners navigation */
defined('ABSPATH') || exit;

final class KTK_City_Partners_Navigation {
    private const ROOTS = array('https://krawlthroughkrakow.com/', 'https://krawlthroughkrakow.com/staging/');

    public static function render($html, $home) {
        if (!in_array($home, self::ROOTS, true) || substr_count($html, '</head>') !== 1 ||
            substr_count($html, '</body>') !== 1 || str_contains($html, 'id="ktk-partner-navigation"') ||
            !preg_match('~<body\b[^>]*\sclass="([^"]*)"~i', $html, $match)) { return $html; }
        $classes = preg_split('/\s+/', $match[1]);
        $link = '<a href="' . $home . 'city-partners/">City Partners</a>';
        if (in_array('ktk-storefront-page', $classes, true)) {
            return self::store_footer($html, $link);
        }
        $homepage = in_array('ktk-homepage-standalone', $classes, true);
        if (!$homepage && !in_array('ktk-code-page', $classes, true)) { return $html; }

        // The responsive menu partitions these two lists by index. Change them as a pair.
        $start = strpos($html, '<header id="main-header"');
        $end = strpos($html, '</header>');
        if ($start === false || $end === false || $end <= $start) { return $html; }
        $header = substr($html, $start, $end - $start);
        $contact = '<li id="menu-item-5932"';
        $mobile = strpos($header, '<ul id="mobile_menu"');
        if ($mobile === false || !str_contains($header, '<ul id="top-menu"') ||
            substr_count($header, $contact) !== 2 || strpos($header, $contact) >= $mobile ||
            strrpos($header, $contact) <= $mobile || str_contains($header, 'menu-item-city-partners')) { return $html; }
        $item = '<li class="menu-item menu-item-type-custom menu-item-object-custom menu-item-city-partners">' . $link . '</li>';
        $header = str_replace($contact, $item . $contact, $header);
        $html = substr_replace($html, $header, $start, $end - $start);

        // The existing Quick links list is rendered only without JavaScript.
        $quick = '<li><a href="' . $home . 'contact/">Contact</a></li></ul></nav></noscript>';
        if (substr_count($html, $quick) === 1) {
            $html = str_replace($quick, '<li>' . $link . '</li>' . $quick, $html);
        }
        // The homepage already has a City Partners link in its policies row.
        $info = '<div id="footer-info">';
        if (!$homepage && substr_count($html, $info) === 1) {
            $html = str_replace($info, $info . $link . '<span aria-hidden="true"> · </span>', $html);
        }
        // Match parent labels on phones and keep the last submenus inside the desktop viewport.
        $css = '#mobile_menu>.menu-item-city-partners>a{font-weight:700}'
            . '#main-footer #footer-info a{display:inline-block;color:white;text-decoration:underline;text-underline-offset:.18em}'
            // Keep the link clear of both the small cookie icon and its wider no-script label.
            . '@media(max-width:980px){#main-footer #footer-info a{display:block;width:max-content;margin:auto;line-height:44px}'
            . '#main-footer #footer-info a+span[aria-hidden]{display:none}}'
            . 'body:has(.ktk-nojs-navigation) #main-footer #footer-bottom{padding-bottom:calc(58px + env(safe-area-inset-bottom))}'
            . '@media(min-width:981px) and (max-width:1299px){#top-menu>:is(.menu-item-5932,.nav-store)>.sub-menu{left:auto;right:0}}'
            // Fit the static desktop menu before enhancement and when scripts are disabled.
            . '@media(min-width:1380px) and (max-width:1599px){'
            . '#et-top-navigation:not([data-ktk-progressive-nav]) #top-menu{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap}'
            . '#et-top-navigation:not([data-ktk-progressive-nav]) #top-menu>li{padding-right:0}'
            . '#et-top-navigation:not([data-ktk-progressive-nav]) #top-menu>li>a{font-size:clamp(15px,calc(1.5vw - 5.5px),18px)}}'
            . '@media(min-width:1600px){#et-top-navigation:not([data-ktk-progressive-nav]) #top-menu>li:not(:last-child){padding-right:12px}}';
        return self::style($html, $css);
    }

    private static function style($html, $css) {
        return str_replace('</head>', '<style id="ktk-partner-navigation">' . $css . '</style></head>', $html);
    }

    private static function store_footer($html, $link) {
        if (!str_contains($html, 'id="ktk-storefront-root"') || str_contains($html, 'id="main-footer"')) { return $html; }
        // Outside the React root. Only public catalogue and detail views display the link,
        // including after client-side navigation between products and the checkout.
        $footer = '<footer id="main-footer" class="ktk-partner-footer">' . $link . '</footer>';
        $css = '#main-footer.ktk-partner-footer{display:none;background:#101110;text-align:center;padding:12px 0}'
            . '@media(max-width:410px){#main-footer.ktk-partner-footer{padding-bottom:calc(76px + env(safe-area-inset-bottom))}}'
            . '#main-content.ktk-storefront-main:has(>div:not([hidden]) :is(.ktk-catalog-page,.ktk-detail,.ktk-public-catalog:not(.ktk-public-not-found)))~#main-footer.ktk-partner-footer{display:block}'
            . '#main-footer.ktk-partner-footer a{display:inline-block;color:white;font:700 15px/44px Montserrat,Arial,sans-serif;text-decoration:underline;text-decoration-color:#ff398b;text-underline-offset:4px}';
        return self::style(str_replace('</body>', $footer . '</body>', $html), $css);
    }

    public static function start() {
        if (($_SERVER['HTTP_HOST'] ?? '') !== 'krawlthroughkrakow.com' ||
            !in_array($_SERVER['REQUEST_METHOD'] ?? '', array('GET', 'HEAD'), true) || is_admin() ||
            isset($_GET['rest_route']) || isset($_GET['preview']) || isset($_GET['et_fb'])) { return; }
        $home = home_url('/');
        if (!in_array($home, self::ROOTS, true)) { return; }
        $path = parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH);
        $base = parse_url($home, PHP_URL_PATH);
        if (!is_string($path) || !str_starts_with($path, $base)) { return; }
        $route = substr($path, strlen($base));
        if (!preg_match('~^(?!(?:staging|wp-|api/|admin/|checkout/|cart/|my-account/|order/|account/))(?:[a-z0-9-]+/)*[a-z0-9-]*$~D', $route)) { return; }
        if (preg_match('~^store2?(?:/|$)~', $route) && !preg_match('~^store2?(?:/[a-z0-9-]+-[1-9]\d*)?/?$~D', $route)) { return; }
        ob_start(static function ($html) use ($home) {
            return self::render($html, $home);
        });
    }
}

// Keep captured templates and the existing consent and performance transforms intact.
add_action('muplugins_loaded', array('KTK_City_Partners_Navigation', 'start'), -10004);
