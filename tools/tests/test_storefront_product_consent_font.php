<?php
/** Exact presentation-only font reuse; changed bundles or request contexts fall back. */
require __DIR__ . '/storefront-public-stubs.php';
require __DIR__ . '/storefront-style-processor-stub.php';
define('KTK_FIRST_PARTY_CONSENT',true);
define('KTK_STOREFRONT_URL','https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/');
$GLOBALS['ready']=true;$GLOBALS['scope']=true;
function ktk_consent_bundle_ready(){return $GLOBALS['ready'];}
function ktk_consent_request_scope(){return $GLOBALS['scope'];}
function is_admin(){return $GLOBALS['admin']??false;}
function is_user_logged_in(){return $GLOBALS['loggedIn']??false;}
function get_body_class(){return $GLOBALS['bodyClasses'];}
$input=json_decode(file_get_contents(dirname(__DIR__).'/catalog-style-inputs.json'),true,512,JSON_THROW_ON_ERROR);
$GLOBALS['bodyClasses']=$input['bodyClasses'];$GLOBALS['query']['ktk_storefront_path']='pub-crawl-28';
$_SERVER=array('REQUEST_METHOD'=>'GET','QUERY_STRING'=>'','REQUEST_URI'=>'/staging/store2/pub-crawl-28/');
$head='<html><head><meta name="test" content="unchanged"><script>window.__sentinel=1;</script><script id="ktk-consent-bootstrap">window.__consentSentinel=1;</script>';
foreach($input['styles']as$id=>$style)$head.='<style id="'.$id.'">'.$style['css'].'</style>';
$head.=$input['stylesheetLink'];ob_start();KTK_Storefront::output_font_preloads();$head.=ob_get_clean();
$link='<link rel="stylesheet" href="https://krawlthroughkrakow.com/staging/wp-content/mu-plugins/ktk-consent-assets/consent.css?v=f4d8445ebc13">';
$body='<body><section id="ktk-consent"><button data-action="preferences">Customise</button></section><main><form><input name="existing"><button>Existing action</button></form></main></body></html>';
$head.=$link.'</head>'.$body;
$original=KTK_Storefront_Catalog_View::product_initial_head($head);
$style='<style id="ktk-product-consent-font-reuse" data-no-minify="1" data-no-optimize="1" nowprocket>#ktk-consent{font-family:Montserrat,Arial,sans-serif}</style>';
$checks=0;
function font_check($yes,$label){$GLOBALS['checks']++;if(!$yes)throw new RuntimeException($label);}
$state=array($GLOBALS['requests'],$GLOBALS['transients']);
$new=KTK_Storefront::product_consent_font_html($original);
font_check($new!==$original&&substr_count($new,$style)===1,'Exact product/consent sources enable one font rule');
font_check(str_replace($style,'',$new)===$original,'Every original document byte, form, script and consent control remains');
font_check(KTK_Storefront::product_consent_font_html($new)===$new,'Repeated late cache pass is idempotent');
font_check(KTK_Storefront::performance_head_html($head)===$new,'Actual performance pipeline applies the same guarded rule');
font_check(KTK_Storefront::performance_head_html($new)===$new,'Actual late pipeline preserves exactly one rule');
$offset=strlen('<html><head>');$fragment=substr($original,$offset,strpos($original,'</head>')-$offset);
font_check(KTK_Storefront::product_consent_font_html($fragment)===$fragment.$style,'Actual wp_head fragment appends one rule before the template closes the head');
$rawFragment=substr($head,$offset,strpos($head,'</head>')-$offset);
font_check(KTK_Storefront::performance_head_html($rawFragment)===$fragment.$style,'Actual template pipeline transforms the original head fragment');
font_check(KTK_Storefront::performance_head_html($fragment.$style)===$fragment.$style,'Repeated fragment pipeline stays idempotent');
foreach(array(str_replace('id="ktk-consent-bootstrap"','id="changed-bootstrap"',$fragment),str_replace('<script id="ktk-consent-bootstrap">','<span id="ktk-consent-bootstrap">',$fragment),$fragment.'<section id="ktk-consent"></section>',$fragment.'<head>')as$bad)font_check(KTK_Storefront::product_consent_font_html($bad)===$bad,'Only the known head fragment with one real bootstrap can authorize font reuse');
foreach(array(str_replace($link,'',$original),str_replace($link,$link.$link,$original),str_replace('consent.css?v=f4d8445ebc13','consent.css?v=unknown',$original),str_replace('rel="stylesheet"','rel="preload"',$original),str_replace('<section id="ktk-consent">','<div id="ktk-consent">',$original),str_replace('id="ktk-consent"','id="changed-consent"',$original),str_replace('</head>','</head></head>',$original),str_replace('</head>','',$original),str_replace('id="ktk-product-montserrat-preload"','id="missing-font"',$original),str_replace('id="ktk-product-initial-css"','id="missing-style"',$original),str_replace('format("woff2"),url(','format("woff"),url(',$original))as$bad){font_check(KTK_Storefront::product_consent_font_html($bad)===$bad,'Missing, duplicate, changed or fake dependency keeps original');}
foreach(array('ready','scope')as$key){$GLOBALS[$key]=false;font_check(KTK_Storefront::product_consent_font_html($original)===$original,'Consent recovery retains original font');$GLOBALS[$key]=true;}
foreach(array('home','site')as$key){$old=$GLOBALS[$key];$GLOBALS[$key]='https://krawlthroughkrakow.com/';font_check(KTK_Storefront::product_consent_font_html($original)===$original,'Production identity cannot enable reuse');$GLOBALS[$key]=$old;}
foreach(array('GET','HEAD')as$method){
    $GLOBALS['query']['ktk_storefront_path']='nye-pub-crawl-32';$_SERVER['REQUEST_URI']='/staging/store2/nye-pub-crawl-32/';$_SERVER['REQUEST_METHOD']=$method;
    font_check(KTK_Storefront::product_consent_font_html($original)===$new,'Reviewed NYE font reuse preserves the same exact consent presentation rule');
    font_check(KTK_Storefront::performance_head_html($head)===$new,'NYE actual head pipeline retains every other source byte');
}
$_SERVER['REQUEST_METHOD']='GET';
foreach(array('cart','checkout','orders','saved-carts','order-confirmation','beauty-the-beast-31','')as$path){$GLOBALS['query']['ktk_storefront_path']=$path;$_SERVER['REQUEST_URI']='/staging/store2/'.$path.'/';font_check(KTK_Storefront::product_consent_font_html($original)===$original,'Other or transactional route stays exact');}
$GLOBALS['query']['ktk_storefront_path']='pub-crawl-28';$_SERVER['REQUEST_URI']='/staging/store2/pub-crawl-28/';
foreach(array('POST','PUT','DELETE')as$method){$_SERVER['REQUEST_METHOD']=$method;font_check(KTK_Storefront::product_consent_font_html($original)===$original,'Writes never use presentation optimization');}
$_SERVER['REQUEST_METHOD']='HEAD';font_check(KTK_Storefront::product_consent_font_html($original)===$new,'Public HEAD uses the same presentation');$_SERVER['REQUEST_METHOD']='GET';
$_SERVER['QUERY_STRING']='utm_source=test';font_check(KTK_Storefront::product_consent_font_html($original)===$original,'Query/attribution context remains');$_SERVER['QUERY_STRING']='';
foreach(array('admin','loggedIn')as$flag){$GLOBALS[$flag]=true;font_check(KTK_Storefront::product_consent_font_html($original)===$original,'Privileged contexts stay original');$GLOBALS[$flag]=false;}
font_check($state===array($GLOBALS['requests'],$GLOBALS['transients']),'All cases cause no API or storage activity');
echo 'Product consent font boundaries: '.$checks.'/'.$checks." passed\n";
