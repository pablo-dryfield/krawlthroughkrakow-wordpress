<?php
/** Public presentation tests; no WordPress server, API, mail or provider calls. */
require __DIR__ . '/storefront-public-stubs.php';
const KTK_HOMEPAGE_GOOGLE_ADS_ID = 'AW-956184209';
function is_admin() { return $GLOBALS['admin'] ?? false; }
function add_action(...$args) {}
function add_filter(...$args) {}
function content_url($path='') { return home_url('/wp-content' . $path); }
class WP_HTML_Tag_Processor {
    private $html; private $node;
    function __construct($html) { $this->html=$html; }
    function next_tag($name) { $doc=new DOMDocument(); @$doc->loadHTML($this->html); $this->node=$doc->getElementsByTagName(strtolower($name))->item(0); return null!==$this->node; }
    function get_attribute($name) { return $this->node->hasAttribute($name) ? $this->node->getAttribute($name) : null; }
}
require dirname(__DIR__,2).'/staging/wp-content/mu-plugins/ktk-homepage-assets/tag-loading.php';
require dirname(__DIR__,2).'/staging/wp-content/mu-plugins/ktk-site-integrations.php';
$checks=0;
function check_perf($value,$label) { $GLOBALS['checks']++; if(!$value)throw new RuntimeException($label); }
$_SERVER['REQUEST_METHOD']='GET';
foreach (array('jquery-core','jquery-migrate','other') as $handle) {
    $src=home_url('/wp-includes/js/jquery/jquery.js?ver=3.7.1');
    check_perf(KTK_Storefront::catalog_jquery_src($src,$handle)===$src,'Missing exact physical core witnesses preserves the original library');
}
$GLOBALS['query']['ktk_storefront_path']='';
ob_start(); ktk_site_gtm_head(); $public=ob_get_clean();
check_perf(substr_count($public,'id="ktk-google-ads-loader"')===1 && substr_count($public,'id="ktk-google-ads-config"')===1 && substr_count($public,'id="ktk-google-bridge"')===1,'Public producer supplies one aware loader, configuration and unchanged bridge');
check_perf(!str_contains($public,'id="ktk-gtm-loader"') && !str_contains($public,'async src="https://www.googletagmanager.com/gtag/js'),'No unconditional duplicate Google library');
check_perf(str_contains($public,'id="ktk-google-ads-loader" class="_iub_cs_skip" nowprocket') && str_contains($public,'id="ktk-google-ads-config" class="_iub_cs_skip" nowprocket'),'Public Google initialization retains the previous immediate execution boundary through Rocket');
preg_match('~<script id="ktk-google-ads-loader"[^>]*>\s*(.*?)\s*</script>~s',$public,$loader);
check_perf(hash('sha256',"\n".$loader[1]."\n")==='e8702fb3e16dc9abee75e2392a2f8c739839654541fcf328f1bed290d063aa73','Aware fallback body stays exact');
$family='Passion One:regular,700,900|Montserrat:100,200,300,regular,500,600,700,800,900,100italic,200italic,300italic,italic,500italic,600italic,700italic,800italic,900italic';
$font='https://fonts.googleapis.com/css?'.http_build_query(array('family'=>$family,'subset'=>'latin,latin-ext','display'=>'swap'));
$link='<link rel="stylesheet" href="'.esc_attr($font).'">';$local='<link rel="stylesheet" href="/wp-content/plugins/ktk-storefront/assets/storefront.css">';
check_perf(KTK_Storefront::performance_head_html($local.$link)===$local,'Remove exact unused font stylesheet when the complete local faces are present');
check_perf(KTK_Storefront::performance_head_html($local.str_replace('&amp;display=swap','',$link))===$local,'The same original font request is removed before Rocket adds display=swap');
$reverse='<link rel="stylesheet" href="'.esc_attr('https://fonts.googleapis.com/css?'.http_build_query(array('subset'=>'latin,latin-ext','family'=>$family))).'">';
check_perf(KTK_Storefront::performance_head_html($local.$reverse)===$local,'Equivalent known parameter order remains eligible without accepting different fonts');
foreach(array(str_replace('Montserrat','Other',$link),str_replace('https:','http:',$link),str_replace('fonts.googleapis.com','other.test',$link),str_replace('stylesheet','icon',$link),str_replace('css?','css?family=other&amp;',$link))as$unknown)check_perf(KTK_Storefront::performance_head_html($local.$unknown)===$local.$unknown,'Unknown font/dependency retained');
check_perf(KTK_Storefront::performance_head_html($link)===$link,'Missing local CSS retains original fonts');
foreach(array('cart','checkout','orders','order-confirmation','account','payment','api','checkout/success','bad/path')as$path){
    $GLOBALS['query']['ktk_storefront_path']=$path;
    check_perf(!KTK_Storefront::performance_assets_enabled() && null===ktk_homepage_storefront_google_head_html(),'Utility/private routes retain original producer');
    check_perf(KTK_Storefront::performance_head_html($local.$link)===$local.$link,'Utility/private font markup exact');
}
$GLOBALS['query']['ktk_storefront_path']='pub-crawl-28';$_SERVER['REQUEST_METHOD']='POST';check_perf(!KTK_Storefront::performance_assets_enabled(),'Writes excluded');$_SERVER['REQUEST_METHOD']='GET';
foreach(array('https://krawlthroughkrakow.com/','https://other.test/staging/')as$home){$GLOBALS['home']=$GLOBALS['site']=$home;check_perf(null===ktk_homepage_storefront_google_head_html(),'Uncompiled production and foreign identities excluded');}
$GLOBALS['home']=$GLOBALS['site']='https://krawlthroughkrakow.com/staging/';
$manifest=json_decode(file_get_contents(dirname(__DIR__,2).'/staging/wp-content/plugins/ktk-storefront/includes/catalog-image-sizes.json'),true);
foreach($manifest['images']as$url=>$image){
    $attrs=KTK_Storefront_Public_Content::catalog_image_attributes(array('id'=>$image['productId']),$url,0,'https://example.test/assets/');
    check_perf(str_contains($attrs,' srcset=') && str_contains($attrs,'width="'.$image['width'].'"'),'Reviewed PHP image candidates and dimensions');
    check_perf(KTK_Storefront_Public_Content::catalog_image_attributes(array('id'=>-1),$url,0,'https://example.test/assets/')===' width="640" height="420"','Changed product identity keeps fallback');
}
echo "Storefront performance contracts: $checks/$checks passed\n";
