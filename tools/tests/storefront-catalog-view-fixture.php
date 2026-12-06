<?php
require __DIR__ . '/storefront-public-stubs.php';
require __DIR__ . '/storefront-style-processor-stub.php';
define('KTK_STOREFRONT_URL', 'https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/');
$_SERVER['REQUEST_METHOD']='GET'; $_SERVER['QUERY_STRING']=''; $_SERVER['REQUEST_URI']='/staging/store2/';
$style_inputs=json_decode(file_get_contents(dirname(__DIR__).'/catalog-style-inputs.json'),true,512,JSON_THROW_ON_ERROR);
function get_body_class() { return $GLOBALS['style_inputs']['bodyClasses']; }
if ( ( $argv[1] ?? '' ) === 'private-product-helper' ) {
    $GLOBALS['query']['ktk_storefront_path'] = 'pub-crawl-28';
    $_SERVER['REQUEST_URI'] = '/staging/store2/pub-crawl-28/';
    $original = home_url( '/wp-includes/js/jquery/jquery.js?ver=3.7.1' );
    echo json_encode( array( 'original' => $original, 'source' => KTK_Storefront::catalog_jquery_src( $original, 'jquery-core' ), 'requests' => $GLOBALS['requests'], 'transients' => $GLOBALS['transients'] ), JSON_THROW_ON_ERROR );
    exit;
}
if ( in_array( $argv[1] ?? '', array( 'product-initial-head', 'product-font-core', 'product-font-nye' ), true ) ) {
    $path = ( $argv[1] ?? '' ) === 'product-font-nye' ? 'nye-pub-crawl-32' : 'pub-crawl-28';
    $GLOBALS['query']['ktk_storefront_path']=$path;$_SERVER['REQUEST_URI']='/staging/store2/'.$path.'/';
    $head='';foreach($style_inputs['styles']as$id=>$style)$head.='<style id="'.$id.'">'.$style['css'].'</style>';
    $head.=$style_inputs['stylesheetLink'];ob_start();KTK_Storefront::output_font_preloads();$head.=ob_get_clean();
    $result=KTK_Storefront_Catalog_View::product_initial_head($head);
    $proof = array('unchanged'=>$head===$result,'complete'=>str_contains($result,'id="ktk-product-initial-css"'),'requests'=>$GLOBALS['requests'],'transients'=>$GLOBALS['transients']);
    if ( in_array( $argv[1] ?? '', array( 'product-font-core', 'product-font-nye' ), true ) ) {
        $method = new ReflectionMethod( KTK_Storefront_Catalog_View::class, 'product_font_data' ); $method->setAccessible( true );
        $proof['fonts'] = $method->invoke( null ); $proof['rendered'] = $result;
    }
    echo json_encode($proof,JSON_THROW_ON_ERROR);exit;
}
$data=json_decode(stream_get_contents(STDIN),true,512,JSON_THROW_ON_ERROR);
$html=KTK_Storefront::catalog_hydration_html($data);
ob_start();KTK_Storefront::output_font_preloads();$preloads=ob_get_clean();
$head=$style_inputs['stylesheetLink'].KTK_Storefront::catalog_inline_font_html().$preloads;
foreach($style_inputs['styles']as$id=>$style)$head.='<style id="'.$id.'">'.$style['css'].'</style>';
$initial=class_exists('KTK_Storefront_Catalog_View')?KTK_Storefront_Catalog_View::initial_head($head):$head;
echo json_encode(array('rendered'=>is_string($html),'rocketImagesEnabled'=>KTK_Storefront::catalog_native_lazyload(true),'fontEmitted'=>''!==KTK_Storefront::catalog_inline_font_html(),'embeddedPreload'=>str_contains($preloads,'id="ktk-catalog-oswald-preload"'),'externalPreload'=>str_contains($preloads,'/storefront-oswald-latin.woff2'),'stylesEmitted'=>str_contains($initial,'id="ktk-catalog-initial-css"'),'requests'=>$GLOBALS['requests'],'transients'=>$GLOBALS['transients']),JSON_THROW_ON_ERROR);
