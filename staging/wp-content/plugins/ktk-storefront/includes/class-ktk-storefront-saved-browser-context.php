<?php
if (!defined('ABSPATH')) { exit; }

/** Public presentation classification only. Cookies never confer consent or cache eligibility. */
final class KTK_Storefront_Saved_Browser_Context {
    public static function allows($server, $get, $cookies, $post) {
        if (!is_array($server) || !is_array($get) || !is_array($cookies) || !is_array($post)
            || $post || !$cookies || count($cookies) > 16
            || ($server['HTTP_HOST'] ?? null) !== 'krawlthroughkrakow.com'
            || !in_array($server['REQUEST_METHOD'] ?? null, array('GET', 'HEAD'), true)) { return false; }
        foreach (array('HTTP_AUTHORIZATION', 'REDIRECT_HTTP_AUTHORIZATION', 'HTTP_X_WP_NONCE', 'PHP_AUTH_USER', 'PHP_AUTH_PW', 'REMOTE_USER', 'HTTP_ORIGIN') as $key) {
            if (($server[$key] ?? '') !== '') { return false; }
        }
        return self::cookies_match($server['HTTP_COOKIE'] ?? null, $cookies) && self::parameters_match($server, $get);
    }

    private static function known_cookie($name) {
        return in_array($name, array(
            'ktk_consent_staging_v1', 'ktk_consent_staging_choice_v1',
            '_iub_cs-s4338574', '_iub_cs-42008139', '_iub_cs-s4338574-uspr',
            '_ga', '_gcl_au', '_gcl_aw', '_gcl_dc', '_gcl_gs', '_fbp', '_fbc',
        ), true) || (is_string($name) && preg_match('/^_ga_[A-Z0-9]{6,32}$/D', $name) === 1);
    }

    /** Match actual PHP-decoded cookies; reject duplicates, normalization aliases and unknown names. */
    private static function cookies_match($raw, $cookies) {
        if (!is_string($raw) || $raw === '' || strlen($raw) > 16384 || preg_match('/[\x00-\x1f\x7f]/', $raw)) { return false; }
        $parts = explode(';', $raw);
        if (count($parts) > 16) { return false; }
        $decoded = array();
        foreach ($parts as $part) {
            $pair = explode('=', trim($part), 2);
            if (count($pair) !== 2 || !self::known_cookie($pair[0]) || array_key_exists($pair[0], $decoded)
                || preg_match('/%(?![0-9a-f]{2})/i', $pair[1])) { return false; }
            $value = rawurldecode($pair[1]);
            if (strlen($value) > 4096 || preg_match('/[\x00-\x1f\x7f]/', $value) || preg_match('//u', $value) !== 1) { return false; }
            $decoded[$pair[0]] = $value;
        }
        foreach ($cookies as $name => $value) {
            if (!self::known_cookie($name) || !is_string($value)) { return false; }
        }
        ksort($cookies, SORT_STRING); ksort($decoded, SORT_STRING);
        return $cookies === $decoded;
    }

    /** Same bounded public attribution contract; no request value is rewritten or emitted. */
    private static function parameters_match($server, $get) {
        $raw = $server['QUERY_STRING'] ?? null; $uri = $server['REQUEST_URI'] ?? null;
        if (!is_string($raw) || !is_string($uri) || strlen($uri) > 8192) { return false; }
        $paths = array('/staging/store2/pub-crawl-28', '/staging/store2/pub-crawl-28/');
        if ($raw === '') { return !$get && in_array($uri, $paths, true); }
        if (strlen($raw) > 4096 || preg_match('/[\x00-\x20\x7f#;]/', $raw) || preg_match('/%(?![0-9a-f]{2})/i', $raw)) { return false; }
        $parts = explode('?', $uri, 2);
        if (count($parts) !== 2 || $parts[1] !== $raw || !in_array($parts[0], $paths, true)) { return false; }
        $keys = array('utm_source', 'utm_medium', 'utm_campaign', 'utm_id', 'utm_term', 'utm_content', 'ad_id', 'gclid', 'gbraid', 'wbraid', 'fbclid');
        $decoded = array();
        foreach (explode('&', $raw) as $pair) {
            $item = explode('=', $pair, 2); $key = $item[0];
            if (count($item) !== 2 || !in_array($key, $keys, true) || array_key_exists($key, $decoded)) { return false; }
            $value = urldecode($item[1]);
            if (strlen($value) > 1024 || preg_match('/[\x00-\x1f\x7f]/', $value) || preg_match('//u', $value) !== 1) { return false; }
            $decoded[$key] = $value;
        }
        ksort($get, SORT_STRING); ksort($decoded, SORT_STRING);
        return $get === $decoded;
    }
}
