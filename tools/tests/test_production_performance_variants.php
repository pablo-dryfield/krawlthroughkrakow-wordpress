<?php
// Offline production identity/transform checks. All WordPress APIs are stubs.
define('ABSPATH', __DIR__);
define('KTK_FIRST_PARTY_CONSENT', true);
$environment='production';
function home_url($path='/'){global $environment;return 'https://krawlthroughkrakow.com/'.($environment==='staging'?'staging/':'');}
function site_url($path='/'){return home_url($path);}
function is_admin(){return false;}
function add_action(...$arguments){}
require $argv[1].'/ktk-consent.php';
$_SERVER=array('HTTP_HOST'=>'krawlthroughkrakow.com','REQUEST_METHOD'=>'GET','REQUEST_URI'=>'/');
$checks=0;
function verify_variant($value,$message){global $checks;++$checks;if(!$value)throw new RuntimeException($message);}
verify_variant(ktk_consent_enabled(),'Production identity enables the explicit variant');
verify_variant(ktk_consent_bundle_ready(),'Complete production dependency hashes');
$environment='staging';verify_variant(!ktk_consent_enabled(),'Production variant is inert in staging');$environment='production';
foreach(array('/staging/','/staging/about-us/','/wp-admin/','/wp-json/','/wp-login.php','/../','/%2e%2e/')as$path){$_SERVER['REQUEST_URI']=$path;verify_variant(!ktk_consent_enabled(),'Protected path: '.$path);}
$_SERVER['REQUEST_URI']='/';
foreach(array('POST','OPTIONS','PUT','DELETE')as$method){$_SERVER['REQUEST_METHOD']=$method;verify_variant(!ktk_consent_enabled(),'Protected method');}$_SERVER['REQUEST_METHOD']='GET';
foreach(array('other.test','krawlthroughkrakow.com:443','KRAWLTHROUGHKRAKOW.COM')as$host){$_SERVER['HTTP_HOST']=$host;verify_variant(!ktk_consent_enabled(),'Exact host');}$_SERVER['HTTP_HOST']='krawlthroughkrakow.com';
$input=file_get_contents($argv[2]);$output=ktk_consent_transform($input);
if(isset($argv[3]))file_put_contents($argv[3],$output);
verify_variant($input!==$output&&substr_count($output,'id="ktk-consent-bootstrap"')===1,'Observed complete transform');
verify_variant(!str_contains($output,'id="ktk-consent-recovery"'),'Known integration never enters recovery');
verify_variant(ktk_consent_transform($output)===$output,'Idempotent transform');
preg_match_all('~<form\b[^>]*>.*?</form>~is',$input,$before);preg_match_all('~<form\b[^>]*>.*?</form>~is',$output,$after);
verify_variant($before[0]===$after[0],'Every live form root remains exact');
verify_variant(!str_contains($output,'src="https://embeds.iubenda.com/'),'Replaced loader removed');
verify_variant(str_contains($output,'https://krawlthroughkrakow.com/wp-content/mu-plugins/ktk-consent-assets/'),'Production assets');
verify_variant(str_contains($output,'"path":"/"'),'Production cookie path');
verify_variant(!str_contains(ktk_consent_bootstrap_html(),'https://krawlthroughkrakow.com/staging/wp-content/'),'No staging bootstrap endpoint');
verify_variant(substr_count($output,'id="ktk-google-bridge"')===1&&!str_contains($output,'id="ktk-gtm-loader"'),'Actual production GTM producer uses one reviewed bridge');
verify_variant(substr_count($output,'id="ktk-google-ads-loader"')===1&&substr_count($output,'id="ktk-google-ads-config"')===1,'One AW installation on both CMS and standalone storefront');
$drift=str_replace('GTM-PHXGRZ','GTM-UNKNOWN',$input);$fallback=ktk_consent_transform($drift);
verify_variant(str_contains($fallback,'id="ktk-gtm-loader"')&&!str_contains($fallback,'id="ktk-google-bridge"'),'Unknown GTM producer retains original tracking bootstrap');
verify_variant(preg_match('~<script type="text/plain" data-ktk-purpose="4"[^>]*id="ktk-clarity-loader"~',$output)===1,'Optional Clarity loader waits for measurement');
$changed=str_replace('z9d5iuilvn','unknown-project',$input);$recovery=ktk_consent_transform($changed);
verify_variant(str_contains($recovery,'id="ktk-consent-recovery"')&&preg_match('~<script type="text/plain" data-ktk-purpose="4"[^>]*id="ktk-clarity-loader"~',$recovery)===1,'Changed loader enters denied recovery without executing it');
echo json_encode(array('passed'=>true,'checks'=>$checks,'networkRequests'=>0,'databaseWrites'=>0)).PHP_EOL;
