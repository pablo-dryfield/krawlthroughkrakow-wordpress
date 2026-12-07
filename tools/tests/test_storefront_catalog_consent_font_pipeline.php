<?php
/** Real renderer then real outer consent transform; no account, HTTP or receipt write. */
require __DIR__.'/storefront-public-stubs.php';
require __DIR__.'/storefront-style-processor-stub.php';
define('KTK_FIRST_PARTY_CONSENT',true);
define('KTK_STOREFRONT_URL','https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/');
function add_action(...$arguments){}
function is_admin(){return false;}
function is_user_logged_in(){return false;}
function get_body_class(){return $GLOBALS['bodyClasses'];}
require dirname(__DIR__,2).'/staging/wp-content/mu-plugins/ktk-consent.php';
$input=json_decode(file_get_contents(dirname(__DIR__).'/catalog-style-inputs.json'),true,512,JSON_THROW_ON_ERROR);
$GLOBALS['bodyClasses']=$input['bodyClasses'];$GLOBALS['query']['ktk_storefront_path']='';
$_SERVER=array('REQUEST_METHOD'=>'GET','QUERY_STRING'=>'','REQUEST_URI'=>'/staging/store2/','HTTP_HOST'=>'krawlthroughkrakow.com');
$fixture=file_get_contents(__DIR__.'/fixtures/consent-current.html');
preg_match('~<head>(.*?)</head>~s',$fixture,$match);$head=preg_replace('~<style\b[^>]*>.*?</style>|<link\b[^>]*>~is','',$match[1]);
foreach($input['styles']as$id=>$style)$head.='<style id="'.$id.'">'.$style['css'].'</style>';
$head.=$input['stylesheetLink'].KTK_Storefront::catalog_inline_font_html();ob_start();KTK_Storefront::output_font_preloads();$head.=ob_get_clean();
$style='<style id="ktk-catalog-consent-font-alias" data-no-minify="1" data-no-optimize="1" nowprocket>@font-face{font-family:"KTK Catalog Consent Montserrat";font-style:normal;font-weight:100 900;font-display:optional;src:url("https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/assets/storefront-montserrat-latin.woff2") format("woff2");unicode-range:U+0-FF, U+131, U+152-153, U+2BB-2BC, U+2C6, U+2DA, U+2DC, U+304, U+308, U+329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD}#ktk-consent{font-family:"KTK Catalog Consent Montserrat",Arial,sans-serif}</style>';
$checks=0;
function pipeline_check($yes,$label){$GLOBALS['checks']++;if(!$yes)throw new RuntimeException($label);}
pipeline_check(ktk_consent_bundle_ready(),'Real consent bundle validates');
pipeline_check(!str_contains($head,'id="ktk-consent-bootstrap"')&&!str_contains($head,'ktk-consent-assets/consent.css')&&!str_contains($head,'<section id="ktk-consent"'),'Real earlier head has no outer-buffer markers');
$_SERVER['HTTP_HOST']='other.test';$baseline=KTK_Storefront::performance_head_html($head);$_SERVER['HTTP_HOST']='krawlthroughkrakow.com';
$candidate=KTK_Storefront::performance_head_html($head);
pipeline_check(str_contains($baseline, 'id="ktk-catalog-initial-css"') && str_contains($baseline, 'id="ktk-catalog-oswald"'), 'Earlier renderer has complete source-bound catalogue styles and fonts');
pipeline_check($candidate===$baseline.$style,'Actual pre-consent head gets exactly one font rule');
$before=ktk_consent_transform(str_replace($match[1],$baseline,$fixture));
$after=ktk_consent_transform(str_replace($match[1],$candidate,$fixture));
pipeline_check(substr_count($after,'id="ktk-consent-bootstrap"')===1&&substr_count($after,'<section id="ktk-consent"')===1&&!str_contains($after,'id="ktk-consent-recovery"'),'Real outer transform succeeds after the catalogue head pass');
pipeline_check(str_replace($style,'',$after)===$before,'Entire actual consent/provider/form response has exact CSS-only inverse');
pipeline_check(strpos($after,$style)>strpos($after,'ktk-consent-assets/consent.css'),'Reuse rule stays after the stylesheet inserted by outer consent buffer');
pipeline_check(KTK_Storefront::performance_head_html($after)===$after,'Late repeated full response retains exactly one rule');
pipeline_check(ktk_consent_transform($after)===$after,'Real outer transform remains idempotent');
foreach(array('92c90d2a-9d50-4f09-9c21-bcb72ccc2897.js','facebook_signal.js?ver=5.2.2')as$unknown){
    $a=ktk_consent_transform(str_replace($unknown,'unknown-integration',str_replace($match[1],$baseline,$fixture)));
    $b=ktk_consent_transform(str_replace($unknown,'unknown-integration',str_replace($match[1],$candidate,$fixture)));
    pipeline_check(str_replace($style,'',$b)===$a,'Existing unknown-integration recovery is exact apart from unused font rule');
    pipeline_check(str_contains($b,'id="ktk-consent-recovery"')&&!str_contains($b,'<section id="ktk-consent"'),'Unknown integration keeps optional-off recovery without an active font target');
}
pipeline_check($GLOBALS['requests']===array()&&$GLOBALS['transients']===array(),'No HTTP, storage or real-event write');
echo 'Catalogue real optional consent font pipeline: '.$checks.'/'.$checks." passed\n";
