<?php
/** Actual metadata hook: only the reviewed public AVIF request gets one hint. */
if ( ! in_array('--case', $argv, true) ) {
    $contexts=array(
        array(), array('method'=>'HEAD'), array('uri'=>'/staging/store2/pub-crawl-28'),
        array('home'=>'https://krawlthroughkrakow.com/'), array('site'=>'https://krawlthroughkrakow.com/'),
        array('host'=>'example.com'), array('path'=>'cart'), array('path'=>'nye-pub-crawl-32'),
        array('method'=>'POST'), array('method'=>'PUT'),
        array('query'=>'book=1','uri'=>'/staging/store2/pub-crawl-28/?book=1'),
        array('query'=>'utm_source=fixture','uri'=>'/staging/store2/pub-crawl-28/?utm_source=fixture'),
        array('admin'=>true), array('logged'=>true), array('product'=>array('id'=>32)),
        array('product'=>array('id'=>'028')), array('product'=>array('slug'=>'other'))
    );
    foreach($contexts as $index=>$context) {
        $process=proc_open(array(PHP_BINARY,__FILE__,'--case'),array(0=>array('pipe','r'),1=>array('pipe','w'),2=>array('pipe','w')),$pipes);
        if(!is_resource($process))throw new RuntimeException('Cannot start isolated metadata context');
        fwrite($pipes[0],json_encode(array('context'=>$context,'expected'=>$index<3),JSON_THROW_ON_ERROR));fclose($pipes[0]);
        $out=stream_get_contents($pipes[1]);$err=stream_get_contents($pipes[2]);fclose($pipes[1]);fclose($pipes[2]);
        if(proc_close($process)!==0)throw new RuntimeException('Context '.$index.': '.$out.$err);
        if(trim($out)!=='passed')throw new RuntimeException('Unexpected context result '.$index.': '.$out.$err);
    }
    echo 'Product AVIF metadata: 51/51 passed across 17 isolated contexts'."\n";exit;
}
$input=json_decode(stream_get_contents(STDIN),true,512,JSON_THROW_ON_ERROR);$context=$input['context'];
require __DIR__.'/storefront-public-stubs.php';
require __DIR__.'/storefront-style-processor-stub.php';
define('KTK_STOREFRONT_URL','https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/');
require_once dirname(__DIR__,2).'/staging/wp-content/plugins/ktk-storefront/includes/class-ktk-storefront-catalog-view.php';
function is_admin(){return $GLOBALS['context']['admin']??false;}
function is_user_logged_in(){return $GLOBALS['context']['logged']??false;}
function esc_url_raw($url){return filter_var($url,FILTER_VALIDATE_URL)?$url:'';}
function absint($value){return abs((int)$value);}
function wp_json_encode($value,$flags=0){return json_encode($value,$flags);}
function wp_parse_url($url,$component=-1){return parse_url($url,$component);}
function wp_list_pluck($rows,$field,$index_key=null){return array_column($rows,$field,$index_key);}
function add_query_arg($key,$value,$url){return $url.(str_contains($url,'?')?'&':'?').http_build_query(array($key=>$value));}
$GLOBALS['home']=$context['home']??'https://krawlthroughkrakow.com/staging/';$GLOBALS['site']=$context['site']??$GLOBALS['home'];
$GLOBALS['query']['ktk_storefront_path']=$context['path']??'pub-crawl-28';
$_SERVER=array('REQUEST_METHOD'=>$context['method']??'GET','HTTP_HOST'=>$context['host']??'krawlthroughkrakow.com','REQUEST_URI'=>$context['uri']??'/staging/store2/pub-crawl-28/','QUERY_STRING'=>$context['query']??'');
$recipe=json_decode(file_get_contents(dirname(__DIR__,2).'/staging/wp-content/plugins/ktk-storefront/includes/product-avif-images.json'),true,512,JSON_THROW_ON_ERROR);$photo=array_key_first($recipe['images']);
$product=array_replace(array('id'=>28,'slug'=>'pub-crawl-28','name'=>'Pub Crawl','description'=>'Existing public description','price'=>array('amount'=>120,'currency'=>'PLN'),'imageUrl'=>$photo,'images'=>array(array('url'=>$photo)),'config'=>array('content'=>array())),$context['product']??array());
$GLOBALS['transients']['ktk_sf_'.md5('product_'.($context['path']??'pub-crawl-28'))]=array('product'=>$product);
$state=array($GLOBALS['requests'],$GLOBALS['transients']);$originalQueryString=$_SERVER['QUERY_STRING'];
// Nonempty query disables only the existing presentation eligibility guard.
$_SERVER['QUERY_STRING']='fixture=baseline';ob_start();KTK_Storefront::output_storefront_metadata();$before=ob_get_clean();
$_SERVER['QUERY_STRING']=$originalQueryString;ob_start();KTK_Storefront::output_storefront_metadata();$after=ob_get_clean();
preg_match_all('~<link id="ktk-product-avif-preload"[^>]+>\n~',$after,$links);
if(count($links[0])!==(int)$input['expected'])throw new RuntimeException('Wrong hint eligibility: '.json_encode(array('links'=>count($links[0]),'eligible'=>KTK_Storefront_Catalog_View::product_request_eligible(),'avif'=>KTK_Storefront_Public_Content::avif_gallery_ready(),'direct'=>strlen(KTK_Storefront_Public_Content::avif_hero_preload($product)),'head'=>$after)));
if(str_replace($links[0],'',$after)!==$before)throw new RuntimeException('Canonical, schema, price or social metadata changed');
if($state!==array($GLOBALS['requests'],$GLOBALS['transients']))throw new RuntimeException('Metadata made an HTTP or storage write');
echo 'passed';
