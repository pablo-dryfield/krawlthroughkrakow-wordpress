<?php
define('ABSPATH', dirname(__DIR__, 2));
define('KTK_FIRST_PARTY_CONSENT', true);
$environment = 'staging';
function home_url($path) { global $environment; return 'https://krawlthroughkrakow.com/' . ($environment === 'staging' ? 'staging/' : ''); }
function site_url($path) { return home_url($path); }
function is_admin() { return false; }
function add_action(...$arguments) {}
require ABSPATH . '/staging/wp-content/mu-plugins/ktk-consent.php';
$_SERVER = array('HTTP_HOST'=>'krawlthroughkrakow.com', 'REQUEST_METHOD'=>'GET', 'REQUEST_URI'=>'/staging/about-us/how-to-join/');
$checks=0;
function check($condition, $message) { global $checks; $checks++; if (!$condition) { throw new RuntimeException($message); } }
check(ktk_consent_enabled(), 'Exact staging identity');
$environment = 'production'; check(!ktk_consent_enabled(), 'Production refuses even enabled constant'); $environment = 'staging';
foreach (array('/staging/wp-admin/','/staging/wp-json/','/staging/wp-login.php','/staging/../','/staging/%2e%2e/','/','/staging-other/') as $path) { $_SERVER['REQUEST_URI']=$path; check(!ktk_consent_enabled(), 'Protected path '.$path); }
$_SERVER['REQUEST_URI']='/staging/';
foreach (array('POST','OPTIONS','PUT','DELETE') as $method) { $_SERVER['REQUEST_METHOD']=$method; check(!ktk_consent_enabled(), 'No mutation request transformation'); }
$_SERVER['REQUEST_METHOD']='GET';
foreach (array('other.test','krawlthroughkrakow.com:443','KRAWLTHROUGHKRAKOW.COM') as $host) { $_SERVER['HTTP_HOST']=$host; check(!ktk_consent_enabled(), 'Exact host'); }
$_SERVER['HTTP_HOST']='krawlthroughkrakow.com';
foreach (array('','<head></head>','<html><head></head><body></body></html>',str_repeat('a',2097153)) as $input) { check(ktk_consent_transform($input)===$input, 'Unknown content stays exact'); }
$markup=ktk_consent_bootstrap_html();
check(substr_count($markup,'id="ktk-consent-bootstrap"')===1,'One synchronous consent bootstrap');
check(str_contains($markup,'data-cfasync="false"'),'No Rocket Loader transformation');
check(!str_contains($markup,'</script><script src="https://cdn.iubenda'),'No remote consent runtime');
{
    $input=file_get_contents($argv[1] ?? __DIR__.'/fixtures/consent-current.html'); $output=ktk_consent_transform($input);
    check($output!==$input, 'Observed document accepts complete transform');
    check(substr_count($output,'id="ktk-consent-bootstrap"')===1, 'Exactly one runtime');
    check(!str_contains($output,'src="https://embeds.iubenda.com/widgets/'),'Widget removed');
    check(!str_contains($output,'id="ktk-clarity-consent-bridge"'),'Redundant polling bridge removed');
    check(ktk_consent_transform($output)===$output,'Idempotent complete transform');
    preg_match_all('~<form\b[^>]*>.*?</form>~is',$input,$before_forms);preg_match_all('~<form\b[^>]*>.*?</form>~is',$output,$after_forms);
    check($before_forms[0]===$after_forms[0],'Every complete form stays exact');
    check(strpos($output,'<meta charset="UTF-8">')<1024,'Charset stays in the first 1024 bytes');
    $bad_helper=str_replace('facebook_signal.js?ver=5.2.2','unknown-helper.js?ver=5.2.2',$input);
    if($bad_helper!==$input)check(str_contains(ktk_consent_transform($bad_helper),'id="ktk-consent-recovery"'),'Unknown helper enters optional-off recovery');
    $bad_widget=str_replace('92c90d2a-9d50-4f09-9c21-bcb72ccc2897.js','unknown-widget.js',$input);
    check(str_contains(ktk_consent_transform($bad_widget),'id="ktk-consent-recovery"'),'Unknown widget enters safe recovery');
    $recovery=ktk_consent_recovery_html($input);
    check(str_contains($recovery,"analytics_storage:'denied'")&&str_contains($recovery,'id="ktk-consent-recovery-notice"'),'Asset-independent recovery denies optional tracking');
    check(!str_contains($recovery,'id="ktk-clarity-consent-bridge"'),'Recovery removes the old polling bridge');
    if(!isset($argv[1])){
        $wp72=str_replace('wordpress_0-7.1.5-5.2.2','wordpress_0-7.2-5.2.2',$input);
        check($wp72!==$input,'Current-version fixture actually changes the observed agent');
        $wp72_output=ktk_consent_transform($wp72);
        check(substr_count($wp72_output,'id="ktk-consent-bootstrap"')===1&&!str_contains($wp72_output,'id="ktk-consent-recovery"'),'Observed WP7.2 initializer uses the complete consent panel');
        check(str_contains($wp72_output,'wordpress_0-7.2-5.2.2')&&!str_contains($wp72_output,'wordpress_0-7.1.5-5.2.2'),'Actual current agent stays exact rather than being rewritten to an older version');
        check(str_replace('wordpress_0-7.2-5.2.2','wordpress_0-7.1.5-5.2.2',$wp72_output)===$output,'The entire current-version response has an exact agent-only inverse');
        foreach(array('wordpress_0-7.2.1-5.2.2','wordpress_0-7.2-5.2.3')as$unreviewed){
            check(str_contains(ktk_consent_transform(str_replace('wordpress_0-7.2-5.2.2',$unreviewed,$wp72)),'id="ktk-consent-recovery"'),'Unreviewed version still enters safe recovery');
        }
        $cached=str_replace(array('src="https://krawlthroughkrakow.com/staging/wp-content/plugins/official-facebook-pixel/core/../js/facebook_signal.js?ver=5.2.2"','src="https://krawlthroughkrakow.com/staging/wp-content/plugins/official-facebook-pixel/js/facebook_signal.js?ver=5.2.2"'),'type="text/rocketlazyloadscript" data-rocket-src="https://krawlthroughkrakow.com/staging/wp-content/cache/min/1/staging/wp-content/plugins/official-facebook-pixel/js/facebook_signal.js?ver=1791279466" data-rocket-defer',$input);
        check(str_contains(ktk_consent_transform($cached),'id="ktk-consent-bootstrap"'),'Observed cached helper supports consent-gated loading');
        $unknown=str_replace("fbq('track'", "fbq('unexpected'", $input);
        check($unknown!==$input&&str_contains(ktk_consent_transform($unknown),'id="ktk-consent-recovery"'),'Changed Meta initializer cannot execute');
    }
    if (isset($argv[2])) { file_put_contents($argv[2],$output); }
}
echo "First-party consent PHP checks: $checks passed\n";
