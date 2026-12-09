<?php
/** Plugin Name: KTK First-Party Consent (staging pilot) */
if (!defined('ABSPATH')) { exit; }

/** Activation is explicit and cannot enable production, APIs, admin or another host. */
function ktk_consent_staging_identity() {
    if (home_url('/') !== 'https://krawlthroughkrakow.com/staging/' || site_url('/') !== 'https://krawlthroughkrakow.com/staging/') { return false; }
    return ($_SERVER['HTTP_HOST'] ?? '') === 'krawlthroughkrakow.com';
}

function ktk_consent_request_scope() {
    if (!ktk_consent_staging_identity()) { return false; }
    if (($_SERVER['HTTP_HOST'] ?? '') !== 'krawlthroughkrakow.com' || !in_array($_SERVER['REQUEST_METHOD'] ?? '', array('GET', 'HEAD'), true)) { return false; }
    $path = parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH);
    if (!is_string($path) || !str_starts_with($path, '/staging/') || str_contains($path, '%') || str_contains($path, '..')) { return false; }
    return !preg_match('~^/staging/(?:wp-admin(?:/|$)|wp-json(?:/|$)|wp-[^/]+\.php(?:/|$))~D', $path)
        && !is_admin() && !(defined('DOING_AJAX') && DOING_AJAX) && !(defined('REST_REQUEST') && REST_REQUEST);
}

function ktk_consent_enabled() {
    return defined('KTK_FIRST_PARTY_CONSENT') && KTK_FIRST_PARTY_CONSENT === true && ktk_consent_request_scope();
}

function ktk_consent_bundle_ready() {
    $directory = __DIR__ . '/ktk-consent-assets/';
    $files = array('consent.js','consent-ui.js','consent.min.js','consent-ui.min.js','consent.css','notice.html','receipts.js','receipts.min.js','gpp.js','gpp-stub.js');
    $manifest = is_file($directory.'manifest.json') ? json_decode(file_get_contents($directory.'manifest.json'),true) : null;
    if (!is_array($manifest) || count($manifest)!==count($files)) { return false; }
    foreach($files as $name) {
        $entry=$manifest[$name]??null;
        if(!is_array($entry)||!is_file($directory.$name)||!is_readable($directory.$name)||!is_int($entry['bytes']??null)||filesize($directory.$name)!==$entry['bytes']||!is_string($entry['sha256']??null)||!hash_equals($entry['sha256'],hash_file('sha256',$directory.$name))) { return false; }
    }
    return is_file($directory.'receipts.php') && is_file($directory.'gpp-LICENSE.txt');
}

/** An explicit recovery mode never reinstates stale production-scoped grants. */
function ktk_consent_recovery_html($html) {
    if (!is_string($html) || strlen($html)>2097152 || preg_match_all('~<head>\s*<meta\s+charset=["\']UTF-8["\']\s*/?>~i',$html)!==1 || preg_match_all('~<body\b[^>]*>~i',$html)!==1 || substr_count($html,'</body>')!==1) { return $html; }
    $html=preg_replace_callback('~<script\b([^>]*)>(.*?)</script\s*>~is',static function($m){
        if(preg_match('~(?:cdn|embeds)\.iubenda\.com|/cache/min/1/widgets/92c90d2a-9d50-4f09-9c21-bcb72ccc2897\.js|\bid=["\'](?:iubenda-(?:forms|cons)[^"\']*|ktk-clarity-consent-bridge)["\']~i',$m[1])) { return ''; }
        if(str_contains($m[1],'data-iub-purposes=') || str_contains($m[1],'data-ktk-purpose=')) { return $m[0]; }
        if(preg_match('~\b(?:fbq|FacebookSignal)\b~',$m[2])) {
            $attrs=preg_replace('~\s*\btype\s*=\s*(["\']).*?\1~i','',$m[1]);
            return '<script type="text/plain" data-ktk-purpose="5"'.$attrs.'>'.$m[2].'</script>';
        }
        return $m[0];
    },$html);
    $deny=<<<'JS'
<script id="ktk-consent-recovery" class="_iub_cs_skip" nowprocket data-cfasync="false" data-no-optimize="1">
(function(w){w.KTK_ANALYTICS_CONSENT=false;w.dataLayer=w.dataLayer||[];w.gtag=w.gtag||function(){w.dataLayer.push(arguments);};w.gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',functionality_storage:'denied',personalization_storage:'denied',security_storage:'denied',ad_personalization:'denied',ad_user_data:'denied'});w._iub={csConfiguration:{cookiePolicyId:42008139},cs:{api:{getPreferences:function(){return{purposes:{1:true,3:false,4:false,5:false}};},isConsentGiven:function(){return false;}}}};w.fbq=function(){};w.clarity=w.clarity||function(){(w.clarity.q=w.clarity.q||[]).push(arguments);};w.clarity('consentv2',{ad_Storage:'denied',analytics_Storage:'denied'});})(window);
</script>
JS;
    $html=preg_replace_callback('~(<head>\s*<meta\s+charset=["\']UTF-8["\']\s*/?>)~i',static function($m)use($deny){return $m[1]."\n".$deny;},$html,1);
    return str_replace('</body>','<aside id="ktk-consent-recovery-notice" style="position:fixed;bottom:0;left:0;right:0;z-index:2147483645;background:#fff;color:#171717;padding:12px;border-top:2px solid #171717;font:14px/1.5 system-ui,sans-serif">Cookie settings are temporarily unavailable. Optional analytics and marketing are disabled. Bookings and enquiries remain available.</aside></body>',$html);
}

function ktk_consent_bootstrap_html() {
    $directory = __DIR__ . '/ktk-consent-assets/';
    $url = 'https://krawlthroughkrakow.com/staging/wp-content/mu-plugins/ktk-consent-assets/';
    $config = array('policy' => 42008139, 'policyUpdated' => 1765027191, 'path' => '/staging/', 'noticeHash' => hash_file('sha256', $directory . 'notice.html'));
    $html = '<script id="ktk-consent-bootstrap" class="_iub_cs_skip" nowprocket data-cfasync="false" data-no-optimize="1">window.KTK_CONSENT_CONFIG=' . json_encode($config, JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP) . ';' . "\n";
    $html .= file_get_contents($directory . 'gpp-stub.js') . "\n" . file_get_contents($directory . 'consent.min.js') . '</script>' . "\n";
    $html .= '<link rel="stylesheet" href="' . $url . 'consent.css?v=' . substr(hash_file('sha256', $directory . 'consent.css'), 0, 12) . '">' . "\n";
    $html .= '<script class="_iub_cs_skip" nowprocket data-cfasync="false" data-no-optimize="1" defer src="' . $url . 'gpp.js?v=' . substr(hash_file('sha256', $directory . 'gpp.js'), 0, 12) . '"></script>' . "\n";
    return $html;
}

function ktk_consent_notice_html() {
    $directory = __DIR__ . '/ktk-consent-assets/';
    return file_get_contents($directory . 'notice.html') . '<script id="ktk-consent-ui" class="_iub_cs_skip" nowprocket data-cfasync="false" data-no-optimize="1">' . file_get_contents($directory . 'consent-ui.min.js') . "\n" . file_get_contents($directory . 'receipts.min.js') . '</script>' . "\n";
}

/** Complete response transformation. Unknown integrations enter optional-off recovery. */
function ktk_consent_transform($html) {
    if (!defined('KTK_FIRST_PARTY_CONSENT') || !ktk_consent_request_scope() || !is_string($html) || strlen($html) > 2097152 || substr_count($html, '<head>') !== 1 || substr_count($html, '</body>') !== 1 || str_contains($html, 'id="ktk-consent-bootstrap"') || str_contains($html,'id="ktk-consent-recovery"')) { return $html; }
    if (KTK_FIRST_PARTY_CONSENT !== true || !ktk_consent_bundle_ready()) { return ktk_consent_recovery_html($html); }
    $widget = '~<script\b(?=[^>]*\b(?:src|data-rocket-src)=["\'](?:https://embeds\.iubenda\.com/widgets/92c90d2a-9d50-4f09-9c21-bcb72ccc2897\.js|https://krawlthroughkrakow\.com/staging/wp-content/cache/min/1/widgets/92c90d2a-9d50-4f09-9c21-bcb72ccc2897\.js\?ver=[0-9]+)["\'])[^>]*>\s*</script\s*>~i';
    if (preg_match_all($widget, $html) !== 1) { return ktk_consent_recovery_html($html); }
    $candidate = preg_replace($widget, '', $html);
    // The existing custom forms do not register Iubenda form integrations. Preserve
    // unknown/nonempty integrations instead of silently removing their transport.
    if (str_contains($candidate, 'id="iubenda-forms-js-extra"')) {
        if (!preg_match('~<script\b[^>]*\bid="iubenda-forms-js-extra"[^>]*>\s*var iubFormParams = \[\];\s*//# sourceURL=iubenda-forms-js-extra\s*</script>~', $candidate)) { return ktk_consent_recovery_html($html); }
        $candidate = preg_replace('~<script\b(?=[^>]*\bid="(?:iubenda-forms-js-extra|iubenda-forms-js|iubenda-cons-cdn-js|iubenda-cons-js-extra|iubenda-cons-js)")[^>]*>.*?</script\s*>~is', '', $candidate);
    }
    if(preg_match_all('~<script\b(?=[^>]*\bid=["\']ktk-clarity-consent-bridge["\'])[^>]*>(.*?)</script\s*>~is',$candidate,$bridge)!==1 || hash('sha256',$bridge[1][0])!=='2f11be679653df2364d8b0af3194bd705758461d324b6086c9105626928fd803') { return ktk_consent_recovery_html($html); }
    $candidate = preg_replace('~<script\b(?=[^>]*\bid=["\']ktk-clarity-consent-bridge["\'])[^>]*>.*?</script\s*>~is', '', $candidate, -1, $bridges);
    if ($bridges !== 1 || preg_match('~<script\b[^>]*\bsrc=["\'][^"\']*(?:cdn|embeds)\.iubenda\.com~i', $candidate)) { return ktk_consent_recovery_html($html); }
    $helper='~<script\b(?=[^>]*\bid=["\']facebook-signal-js["\'])([^>]*)>\s*</script\s*>~i';
    if(preg_match_all($helper,$candidate,$helpers)!==1 || preg_match_all('~(?:^|\s)(?:src|data-rocket-src)\s*=\s*(["\'])(.*?)\1~',$helpers[1][0],$sources)!==1 || preg_match('~\bon[a-z]+\s*=~i',$helpers[1][0]) || !preg_match('~^https://krawlthroughkrakow\.com/staging/wp-content/(?:plugins/official-facebook-pixel/(?:core/\.\./)?js/facebook_signal\.js\?ver=5\.2\.2|cache/min/1/staging/wp-content/plugins/official-facebook-pixel/js/facebook_signal\.js\?ver=[0-9]+)$~D',$sources[2][0])) { return ktk_consent_recovery_html($html); }
    $candidate=preg_replace_callback($helper,static function($match){
        $attrs=preg_replace('~\s*\btype\s*=\s*(["\']).*?\1~i','',$match[1]);
        $attrs=preg_replace('~\b(?:src|data-rocket-src)\s*=~i','data-src=',$attrs,1);
        $attrs=preg_replace('~\s+data-rocket-(?:type|defer)(?:\s*=\s*(["\']).*?\1)?~i','',$attrs);
        return '<script type="text/plain" data-ktk-purpose="5" data-ktk-dependency="meta-helper"'.$attrs.'></script>';
    },$candidate,1);
    // Keep exact known Meta initializer bodies and their order; make their purpose explicit.
    $bodies = array(
        '31bd4b0882dd13a90dab3b1fb9795f645979fa959e17f5873865fe1a5f9f912c',
        'de332de462c2f02f6db63e5951badcd3d07cc0f348f75ffa648d48cc670dd34f',
        'b74c94c8bb401c0ae9c115b6e730ab422d27476cb0f4a5ebe7ce51b39f75f41d',
    );
    $found = array(); $unknown = false;
    $candidate = preg_replace_callback('~<script\b([^>]*)>(.*?)</script\s*>~is', static function ($match) use (&$found, &$unknown, $bodies) {
        $index = array_search(hash('sha256', $match[2]), $bodies, true);
        // Exact observed WP7.2/Meta5.2.2 initializer; preserve its real agent and calls.
        if ($index === false && hash('sha256', $match[2]) === '84afe61b99dd3817add137c24a30c88d25aef62514410a4e559b52da57f986d6') { $index = 1; }
        if ($index !== false) {
            if (preg_match('~\b(?:src|data-src|data-rocket-src|data-suppressedsrc|on[a-z]+)\s*=~i', $match[1])) { $unknown = true; return $match[0]; }
            if (isset($found[$index])) { $unknown = true; return $match[0]; }
            $found[$index] = true;
            $attrs = preg_replace('~\s*\btype\s*=\s*(["\']).*?\1~i', '', $match[1]);
            return '<script type="text/plain" data-ktk-purpose="5" data-ktk-requires="meta-helper"'.($index===0?' data-ktk-meta-bootstrap="1"':'') . $attrs . '>' . $match[2] . '</script>';
        }
        // Existing grouped storefront block has already been checked by its source-bound guard.
        if (str_contains($match[1], 'data-ktk-meta-ordering="v1"') && str_contains($match[1], 'data-iub-purposes="5"') && str_contains($match[1], 'type="text/plain"')) { if(!in_array(hash('sha256',$match[2]),array('40a5e193520f7f22383cf289009cd9d938118e792b07423db75d6d31ce868114','ddfa62be6283f197674657fbf14fb9c44deef063041c9898fc3f2eb1c9886953'),true)) { $unknown=true; } else { $found['group'] = true; } return '<script data-ktk-requires="meta-helper" data-ktk-meta-bootstrap="1"'.$match[1].'>'.$match[2].'</script>'; }
        if (preg_match('~\b(?:FacebookSignal\.initPixel|fbq\(["\'](?:init|track)["\'])~', $match[2])) { $unknown = true; }
        return $match[0];
    }, $candidate);
    if ($unknown || (!isset($found['group']) && array_keys($found)!==array(0,1,2))) { return ktk_consent_recovery_html($html); }
    // Keep the charset declaration inside the first 1024 bytes of the document.
    // Native metadata, content, forms, booking code, legal links and no-JS controls stay intact.
    $start = '~(<head>\s*<meta\s+charset=["\']UTF-8["\']\s*/?>)~i';
    if (preg_match_all($start, $candidate) !== 1) { return $html; }
    if (preg_match_all('~<body\b[^>]*>~i', $candidate) !== 1) { return $html; }
    $candidate = preg_replace_callback($start, static function ($match) { return $match[1] . "\n" . ktk_consent_bootstrap_html(); }, $candidate, 1);
    return preg_replace_callback('~<body\b[^>]*>~i', static function ($match) { return $match[0] . "\n" . ktk_consent_notice_html(); }, $candidate, 1);
}

// The outer buffer runs after the existing WordPress classification buffer. Nothing is
// disabled in Iubenda's account or database. Unknown full responses use safe recovery.
add_action('muplugins_loaded', static function () {
    if (defined('KTK_FIRST_PARTY_CONSENT') && ktk_consent_request_scope()) { ob_start('ktk_consent_transform'); }
}, -10000);
if (is_file(__DIR__ . '/ktk-consent-assets/receipts.php')) { require_once __DIR__ . '/ktk-consent-assets/receipts.php'; }
