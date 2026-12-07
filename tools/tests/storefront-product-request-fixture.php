<?php
/** Actual request predicates; fixtures are isolated and cannot forward network traffic. */
require __DIR__.'/storefront-public-stubs.php';
define('KTK_STOREFRONT_URL','https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/');
require_once dirname(__DIR__,2).'/staging/wp-content/plugins/ktk-storefront/includes/class-ktk-storefront-catalog-view.php';
require_once dirname(__DIR__,2).'/staging/wp-content/plugins/ktk-storefront/includes/class-ktk-storefront-product-view.php';
function is_admin(){return $GLOBALS['private_admin']??false;}
function is_user_logged_in(){return $GLOBALS['private_logged']??false;}
function wp_unslash($value){return is_array($value)?array_map('wp_unslash',$value):stripslashes($value);}
function private_fixture_slash($value){return is_array($value)?array_map('private_fixture_slash',$value):addslashes($value);}
$cases=json_decode(stream_get_contents(STDIN),true,512,JSON_THROW_ON_ERROR);$rows=array();
$eligible=new ReflectionMethod(KTK_Storefront_Product_View::class,'eligible');$eligible->setAccessible(true);
foreach($cases as $case){
    $raw=$case['raw']??'';$slug=$case['slug']??'pub-crawl-28';
    $_SERVER=array_merge(array('HTTP_HOST'=>'krawlthroughkrakow.com','REQUEST_METHOD'=>'GET','REQUEST_URI'=>'/staging/store2/'.$slug.'/'.($raw!==''?'?'.$raw:''),'QUERY_STRING'=>$raw),$case['server']??array());
    parse_str($raw,$get);$_GET=$case['get']??private_fixture_slash($get);$_POST=$case['post']??array();$_COOKIE=$case['cookies']??array();
    $GLOBALS['home']=$case['home']??'https://krawlthroughkrakow.com/staging/';$GLOBALS['site']=$case['site']??$GLOBALS['home'];
    $GLOBALS['private_admin']=$case['admin']??false;$GLOBALS['private_logged']=$case['logged']??false;
    $GLOBALS['query']=array('ktk_storefront'=>'1','ktk_storefront_path'=>$slug);
    $before=array($_SERVER,$_GET,$_POST,$_COOKIE,$GLOBALS['query'],$GLOBALS['home'],$GLOBALS['site']);
    $row=array('tracked'=>KTK_Storefront_Catalog_View::product_attribution_request_eligible(),'bypass'=>KTK_Storefront_Catalog_View::product_query_cache_bypass(),
        'presentation'=>KTK_Storefront_Catalog_View::product_presentation_eligible(),'module'=>$eligible->invoke(null));
    $row['inputsExact']=$before===array($_SERVER,$_GET,$_POST,$_COOKIE,$GLOBALS['query'],$GLOBALS['home'],$GLOBALS['site']);
    $rows[]=$row;
}
echo json_encode(array('rows'=>$rows,'requests'=>$GLOBALS['requests'],'transients'=>$GLOBALS['transients']),JSON_THROW_ON_ERROR);
