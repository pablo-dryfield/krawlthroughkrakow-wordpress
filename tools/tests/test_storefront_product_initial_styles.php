<?php
/** Public product head only: exact font payloads, complete styles and atomic fallbacks. */
require __DIR__ . '/storefront-public-stubs.php';
require __DIR__ . '/storefront-style-processor-stub.php';
define('KTK_STOREFRONT_URL','https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/');
$input=json_decode(file_get_contents(dirname(__DIR__).'/catalog-style-inputs.json'),true,512,JSON_THROW_ON_ERROR);
$GLOBALS['bodyClasses']=$input['bodyClasses'];
function is_admin(){return $GLOBALS['admin']??false;}
function get_body_class(){return $GLOBALS['bodyClasses'];}
function is_user_logged_in(){return $GLOBALS['loggedIn']??false;}
$GLOBALS['query']['ktk_storefront_path']='pub-crawl-28';
$_SERVER['REQUEST_METHOD']='GET';$_SERVER['QUERY_STRING']='';$_SERVER['REQUEST_URI']='/staging/store2/pub-crawl-28/';
$head='<meta name="test" content="unchanged"><script>window.__sourceSentinel=1;</script>';
foreach($input['styles']as$id=>$style)$head.='<style id="'.$id.'">'.$style['css'].'</style>';
$head.=$input['stylesheetLink'];
ob_start();KTK_Storefront::output_font_preloads();$preloads=ob_get_clean();$head.=$preloads;
$body='<body><form id="existing"><label>Existing label<input name="name"></label><button>Existing action</button></form></body>';
$head.=$body;
$checks=0;
function product_css_check($yes,$label){$GLOBALS['checks']++;if(!$yes)throw new RuntimeException($label);}
$before=array($GLOBALS['requests'],$GLOBALS['transients']);
$new=KTK_Storefront_Catalog_View::product_initial_head($head);
product_css_check($new!==$head&&substr_count($new,'id="ktk-product-initial-css"')===1,'Reviewed product has complete inline CSS');
product_css_check(KTK_Storefront_Catalog_View::product_fonts_in_head($new),'Exact source-bound font payloads and real tags are present');
product_css_check(str_ends_with($new,$body)&&str_contains($new,'<script>window.__sourceSentinel=1;</script>'),'Body/forms and scripts remain exact');
preg_match('~<style id="ktk-product-initial-css"[^>]*>(.*?)</style>~s',$new,$css);
product_css_check(hash('sha256',str_replace(KTK_STOREFRONT_URL.'assets/','./',KTK_Storefront_Catalog_View::product_css_original($css[1])))===hash_file('sha256',dirname(__DIR__,2).'/staging/wp-content/plugins/ktk-storefront/assets/storefront.css'),'Complete app CSS has an exact inverse');
preg_match_all('~data:font/woff2;base64,([A-Za-z0-9+/=]+)\)~',$css[1],$payloads);
$hashes=array_map(static function($value){return hash('sha256',base64_decode($value,true)?:'');},$payloads[1]);
product_css_check($hashes===array('53e931d38780aeac2231a1dc384a292dc6da840a7fef6bde54ce388907054eda','06b16db7a969135d48d38c49183be7fb88d4452e2a3011957c7851941f4e4879','75b3c290042903699655c00422c0cf43044c45f8e2a606c61393a82087918ac7'),'The Polish subset, unchanged Montserrat and reviewed Oswald core are embedded');
product_css_check(!str_contains($new,$preloads)&&substr_count($new,'id="ktk-product-montserrat-preload"')===1&&substr_count($new,'id="ktk-product-oswald-preload"')===1,'Early matching data hints remain for stable first paint');
product_css_check(substr_count($css[1],'@font-face{')===6,'All original character ranges remain with one additional exact Oswald core');
product_css_check(str_contains($css[1],'src:url('.KTK_STOREFRONT_URL.'assets/storefront-oswald-latin.woff2) format("woff2");unicode-range:U+0000-00FF'),'The full original Oswald source remains for every other character');
product_css_check(hash_file('sha256',dirname(__DIR__,2).'/staging/wp-content/plugins/ktk-storefront/assets/storefront-oswald-latin.woff2')==='571f3457dab507b6f2ce5394d593ca015251b69fea81ab7a546bd2368e9fc3ed','Original licensed heading font stays exact');
preg_match('~@font-face\{[^{}]*url\([^)]*/storefront-montserrat-latin-ext\.woff2\)[^{}]*\}~',$css[1],$remaining_face);
product_css_check(isset($remaining_face[0])&&str_contains($remaining_face[0],'unicode-range:U+0100-0141,U+0143-02BA')&&substr_count($css[1],'unicode-range:U+0142,U+2020')===1&&!str_contains($remaining_face[0],',U+2020,'),'Montserrat fallback excludes only the two explicitly supplied glyphs; Oswald remains exact');
product_css_check(KTK_Storefront_Catalog_View::product_css_original($css[1].' ')===null,'Changed complete CSS cannot authorize an inverse');
product_css_check($before===array($GLOBALS['requests'],$GLOBALS['transients']),'Presentation causes no API or storage activity');
// Reconstruct the entire original document from only the declared style/hint edits.
$inverse=$new;$data=require dirname(__DIR__,2).'/staging/wp-content/plugins/ktk-storefront/includes/catalog-initial-styles-template.php';
foreach($data['styles']as$style){$tag='<style id="'.$style['id'].'">'.$style['css'].'</style>';$inverse=str_replace($tag,'<style id="'.$style['id'].'">'.$input['styles'][$style['id']]['css'].'</style>',$inverse);}
$inverse=str_replace($css[0],$input['stylesheetLink'],$inverse);
preg_match_all('~<link\b[^>]*>~',$preloads,$old_hints);
foreach(array('montserrat','oswald')as$i=>$name){preg_match('~<link id="ktk-product-'.$name.'-preload"[^>]*>~',$inverse,$tag);$inverse=str_replace($tag[0],$old_hints[0][$i],$inverse);}
product_css_check($inverse===$head,'All other document bytes are exact under the complete inverse');
$fontQuery='family='.rawurlencode('Passion One:regular,700,900|Montserrat:100,200,300,regular,500,600,700,800,900,100italic,200italic,300italic,italic,500italic,600italic,700italic,800italic,900italic').'&amp;subset=latin%2Clatin-ext&amp;display=swap';
$restored='<link rel="preload" as="style" href="https://fonts.googleapis.com/css?'.$fontQuery.'"><link rel="stylesheet" href="https://fonts.googleapis.com/css?'.$fontQuery.'">';
product_css_check(KTK_Storefront::performance_head_html($head)===$new,'Normal renderer uses the same atomic product transformation');
product_css_check(KTK_Storefront::performance_head_html($new.$restored)===$new,'Late cache pass removes only the same known unused font links with exact product dependencies');
foreach(array(str_replace('id="ktk-product-initial-css"','id="changed-css"',$new),str_replace('url(#ktk-cup-red)','url(#changed-cup)',$new),str_replace('format("woff2"),url(','format("woff"),url(',$new))as$bad)product_css_check(KTK_Storefront::performance_head_html($bad.$restored)===$bad.$restored,'Late font cleanup refuses incomplete or changed product styles/fonts');
foreach($input['styles']as$id=>$style){$old='<style id="'.$id.'">'.$style['css'].'</style>';foreach(array(str_replace($old,'',$head),str_replace($old,$old.$old,$head),str_replace($old,str_replace('</style>',' </style>',$old),$head))as$bad)product_css_check(KTK_Storefront_Catalog_View::product_initial_head($bad)===$bad,'Missing, duplicate or changed theme style keeps the whole original head');}
foreach(array(str_replace($input['stylesheetLink'],'',$head),str_replace('storefront.css?ver=','storefront.css?changed=',$head),str_replace($preloads,'',$head),str_replace($preloads,$preloads.$preloads,$head))as$bad)product_css_check(KTK_Storefront_Catalog_View::product_initial_head($bad)===$bad,'Unknown app CSS or font hint retains the whole head');
foreach(array('GET','HEAD')as$method){$_SERVER['REQUEST_METHOD']=$method;$GLOBALS['query']['ktk_storefront_path']='nye-pub-crawl-32';$_SERVER['REQUEST_URI']='/staging/store2/nye-pub-crawl-32/';product_css_check(KTK_Storefront_Catalog_View::product_initial_head($head)===$new,'Reviewed NYE GET/HEAD reuse the complete exact stylesheet and font delivery');}$_SERVER['REQUEST_METHOD']='GET';
foreach(array('cart','checkout','orders','saved-carts','order-confirmation','account','beauty-the-beast-stag-45','')as$path){$GLOBALS['query']['ktk_storefront_path']=$path;$_SERVER['REQUEST_URI']='/staging/store2/'.$path.'/';product_css_check(KTK_Storefront_Catalog_View::product_initial_head($head)===$head,'Other routes stay exact');}
$GLOBALS['query']['ktk_storefront_path']='pub-crawl-28';$_SERVER['REQUEST_URI']='/staging/store2/pub-crawl-28/';
foreach(array('POST','PUT','DELETE')as$method){$_SERVER['REQUEST_METHOD']=$method;product_css_check(KTK_Storefront_Catalog_View::product_initial_head($head)===$head,'Writes never use product optimization');}$_SERVER['REQUEST_METHOD']='GET';
$_SERVER['QUERY_STRING']='utm_source=example';product_css_check(KTK_Storefront_Catalog_View::product_initial_head($head)===$head,'Existing query/attribution entry remains exact');$_SERVER['QUERY_STRING']='';
foreach(array('home','site')as$key){$old=$GLOBALS[$key];$GLOBALS[$key]='https://krawlthroughkrakow.com/';product_css_check(KTK_Storefront_Catalog_View::product_initial_head($head)===$head,'Production identity cannot enable the product candidate');$GLOBALS[$key]=$old;}
$_SERVER['REQUEST_METHOD']='HEAD';product_css_check(KTK_Storefront_Catalog_View::product_initial_head($head)===$new,'Public HEAD has the same presentation as GET');$_SERVER['REQUEST_METHOD']='GET';
foreach(array('admin','loggedIn')as$flag){$GLOBALS[$flag]=true;product_css_check(KTK_Storefront_Catalog_View::product_initial_head($head)===$head,'Privileged contexts stay exact');$GLOBALS[$flag]=false;}
foreach(array('ktk-product-initial-css','ktk-product-montserrat-preload','ktk-product-oswald-preload')as$id){$bad=str_replace('id="'.$id.'"','id="changed-'.$id.'"',$new);product_css_check(!KTK_Storefront_Catalog_View::product_fonts_in_head($bad),'Missing real font tags cannot authorize late cleanup');}
preg_match('~<style id="ktk-product-initial-css"[^>]*>.*?</style>~s',$new,$real);
$fake=str_replace($real[0],'<script type="text/plain">'.$real[0].'</script>',$new);product_css_check(!KTK_Storefront_Catalog_View::product_fonts_in_head($fake),'Font markup inside a script is not a real font dependency');
product_css_check($before===array($GLOBALS['requests'],$GLOBALS['transients']),'Every boundary case remains read-only');
echo 'Product initial-style boundaries: '.$checks.'/'.$checks." passed\n";
