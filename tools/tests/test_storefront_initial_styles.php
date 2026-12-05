<?php
/** Source-bound head transformations only. No WordPress/server/network/state writes. */
require __DIR__ . '/storefront-public-stubs.php';
require __DIR__ . '/storefront-style-processor-stub.php';
define('KTK_STOREFRONT_URL','https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/');
$input=json_decode(file_get_contents(dirname(__DIR__).'/catalog-style-inputs.json'),true,512,JSON_THROW_ON_ERROR);
$GLOBALS['bodyClasses']=$input['bodyClasses'];
function is_admin() { return false; }
function get_body_class() { return $GLOBALS['bodyClasses']; }
function is_user_logged_in() { return $GLOBALS['loggedIn'] ?? false; }
$_SERVER['REQUEST_METHOD']='GET';$_SERVER['QUERY_STRING']='';$_SERVER['REQUEST_URI']='/staging/store2/';
$checks=0;
function css_check($yes,$label) { $GLOBALS['checks']++;if(!$yes)throw new RuntimeException($label); }
$head='<meta name="test" content="unchanged"><script>window.__sourceSentinel=1;</script>';
foreach($input['styles']as$id=>$style)$head.='<style id="'.$id.'">'.$style['css'].'</style>';
$head.=$input['stylesheetLink'].KTK_Storefront::catalog_inline_font_html();
ob_start();KTK_Storefront::output_font_preloads();$head.=ob_get_clean();
$before=array($GLOBALS['requests'],$GLOBALS['transients']);
$new=KTK_Storefront_Catalog_View::initial_head($head);
css_check($new!==$head&&substr_count($new,'id="ktk-catalog-initial-css"')===1,'Source-derived complete app stylesheet is inline');
css_check(!str_contains($new,$input['stylesheetLink']),'Only the exact redundant app stylesheet request is removed');
$fontQuery='family='.rawurlencode('Passion One:regular,700,900|Montserrat:100,200,300,regular,500,600,700,800,900,100italic,200italic,300italic,italic,500italic,600italic,700italic,800italic,900italic').'&amp;subset=latin%2Clatin-ext&amp;display=swap';
$restored='<link rel="preload" as="style" href="https://fonts.googleapis.com/css?'.$fontQuery.'"><link rel="stylesheet" href="https://fonts.googleapis.com/css?'.$fontQuery.'">';
css_check(KTK_Storefront::performance_head_html($new.$restored)===$new,'Final Rocket pass removes only the same known unused fonts after app CSS is inline');
foreach(array(str_replace('id="ktk-catalog-initial-css"','id="changed-css"',$new),str_replace('url(#ktk-cup-red)','url(#changed-cup)',$new)) as $bad) {
 css_check(KTK_Storefront::performance_head_html($bad.$restored)===$bad.$restored,'Missing or changed full inline CSS preserves the original font links');
}

css_check(str_contains($new,'<script>window.__sourceSentinel=1;</script>')&&str_contains($new,'<meta name="test" content="unchanged">'),'Scripts and metadata stay exact');
preg_match('~<style id="ktk-catalog-initial-css"[^>]*>(.*?)</style>~s',$new,$match);
$base=KTK_STOREFRONT_URL.'assets/';
css_check(hash('sha256',str_replace($base,'./',$match[1]))===hash_file('sha256',dirname(__DIR__,2).'/staging/wp-content/plugins/ktk-storefront/assets/storefront.css'),'Inline app CSS has exact inverse; only four font URLs change base');
css_check(str_contains($new,'#ktk-cup-red')&&str_contains($new,'data:image/svg+xml'),'Original SVG fragment and data-image references stay');
foreach($input['styles']as$id=>$style){
 $old='<style id="'.$id.'">'.$style['css'].'</style>';
 foreach(array(str_replace($old,'',$head),str_replace($old,$old.$old,$head),str_replace($old,str_replace('</style>',' </style>',$old),$head))as$bad)css_check(KTK_Storefront_Catalog_View::initial_head($bad)===$bad,'Missing, duplicate or changed live style falls back atomically');
}
foreach(array(str_replace("media='all'","media='print'",$head),str_replace('storefront.css?ver=','storefront.css?changed=',$head),str_replace('id="ktk-catalog-oswald-preload"','id="missing-preload"',$head),str_replace(KTK_Storefront::catalog_inline_font_html(),'',$head))as$bad)css_check(KTK_Storefront_Catalog_View::initial_head($bad)===$bad,'Unknown stylesheet or missing stable font retains original head');
// Missing actual tags cannot be supplied by text in a script/comment or another tag type.
foreach ($input['styles'] as $id=>$style) {
 $old='<style id="'.$id.'">'.$style['css'].'</style>';
 $without=str_replace($old,'',$head);
 foreach (array('<script type="text/plain">'.$old.'</script>','<!--'.$old.'-->','<div id="'.$id.'"></div>') as $fake) {
  $bad=$without.$fake;css_check(KTK_Storefront_Catalog_View::initial_head($bad)===$bad,'Only actual expected HTML style tags satisfy the guard');
 }
}
foreach(array('wp-block-library-inline-css','global-styles-inline-css','wp-global-styles-placeholder-inline-css') as$id) {
 $block='<style id="'.$id.'">.wp-unchanged{color:red}</style>';
 css_check(str_contains(KTK_Storefront_Catalog_View::initial_head($head.$block),$block),'WordPress block and global styles remain exact');
}
preg_match('~<style id="ktk-catalog-initial-css"[^>]*>.*?</style>~s',$new,$inlineTag);
$scriptOnly=str_replace($inlineTag[0],'<script type="text/plain">'.$inlineTag[0].'</script>',$new).$restored;
css_check(KTK_Storefront::performance_head_html($scriptOnly)===$scriptOnly,'A complete inline CSS string inside a script cannot enable font filtering');
$GLOBALS['bodyClasses'][]='et_pb_unreviewed_component';css_check(KTK_Storefront_Catalog_View::initial_head($head)===$head,'Unknown Divi body state is excluded');$GLOBALS['bodyClasses']=$input['bodyClasses'];
$GLOBALS['bodyClasses']=array_values(array_diff($input['bodyClasses'],array('windows')));$GLOBALS['bodyClasses'][]='linux';css_check(KTK_Storefront_Catalog_View::initial_head($head)===$new,'Non-Divi platform identity retains all original generic selectors');$GLOBALS['bodyClasses']=$input['bodyClasses'];
$GLOBALS['loggedIn']=true;css_check(KTK_Storefront_Catalog_View::initial_head($head)===$head,'Signed-in views keep full theme styles');$GLOBALS['loggedIn']=false;
foreach(array('POST','PUT','DELETE')as$method){$_SERVER['REQUEST_METHOD']=$method;css_check(KTK_Storefront_Catalog_View::initial_head($head)===$head,'Writes excluded');}$_SERVER['REQUEST_METHOD']='GET';
foreach(array('cart','checkout','orders/example','pub-crawl-28','nye-pub-crawl-32')as$path){$GLOBALS['query']['ktk_storefront_path']=$path;css_check(KTK_Storefront_Catalog_View::initial_head($head)===$head,'Product/utility paths unchanged');}$GLOBALS['query']['ktk_storefront_path']='';
$_SERVER['QUERY_STRING']='utm_source=test';css_check(KTK_Storefront_Catalog_View::initial_head($head)===$head,'Query states unchanged');$_SERVER['QUERY_STRING']='';
foreach(array('https://krawlthroughkrakow.com/','https://foreign.test/staging/')as$home){$GLOBALS['home']=$GLOBALS['site']=$home;css_check(KTK_Storefront_Catalog_View::initial_head($head)===$head,'Production/foreign origin unchanged');}
css_check($before===array($GLOBALS['requests'],$GLOBALS['transients']),'No network, transient or state mutation');
echo "Catalogue initial-style boundaries: $checks/$checks passed\n";
