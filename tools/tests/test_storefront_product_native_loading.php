<?php
$root=dirname(__DIR__,2);
if(dirname(realpath($root))!==realpath(sys_get_temp_dir())||!str_starts_with(basename($root),'ktk-product-native-loading-')||!is_file($root.'/.ktk-native-loading-test-owned')||file_get_contents($root.'/.ktk-native-loading-test-owned')!==basename($root))throw new RuntimeException('Run this mutating fixture only through its isolated Node contract');
$mirror=$root;$mode=$argv[1]??'current';

define('KTK_FIRST_PARTY_CONSENT',true);
define('KTK_STOREFRONT_URL','https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/');
require $mirror.'/tools/tests/storefront-public-stubs.php';
function is_admin(){return $GLOBALS['admin']??false;}
function is_user_logged_in(){return $GLOBALS['loggedIn']??false;}
if($mode!=='missing-bundle'){function ktk_consent_bundle_ready(){return $GLOBALS['bundleReady']??true;}}
$GLOBALS['query']['ktk_storefront_path']='pub-crawl-28';$_GET=array();$_COOKIE=array();
$_SERVER=array('HTTP_HOST'=>'krawlthroughkrakow.com','REQUEST_METHOD'=>'GET','QUERY_STRING'=>'','REQUEST_URI'=>'/staging/store2/pub-crawl-28/');
$checks=0;$initial=array($GLOBALS['requests'],$GLOBALS['transients']);
function api_check($ok,$label){$GLOBALS['checks']++;if(!$ok)throw new RuntimeException($label);}
function add_filter($name,$callback,$priority=10,$accepted=1){$GLOBALS['native_test_filters'][$name][]=array('callback'=>$callback,'priority'=>$priority);return true;}
function add_action($name,$callback,$priority=10,$accepted=1){return true;}
function native_filter($name,$enabled){$rows=$GLOBALS['native_test_filters'][$name]??array();usort($rows,static fn($a,$b)=>$a['priority']<=>$b['priority']);foreach($rows as$row)$enabled=call_user_func($row['callback'],$enabled);return $enabled;}
function api($enabled=true){return native_filter('do_rocket_lazyload_iframes',$enabled);}
KTK_Storefront::boot();
if(in_array($mode,array('dependency-refusal','missing-bundle'),true)){api_check(api()===true,'Unavailable readiness/dependency keeps original Rocket choice');echo json_encode(array('passed'=>true,'checks'=>$checks));exit;}
if($mode==='old-helper'){foreach(array(true,false,1,null,'keep')as$enabled)api_check(api($enabled)===$enabled,'Old optional helper retains exact incoming value');echo json_encode(array('passed'=>true,'checks'=>$checks));exit;}
api_check(count($GLOBALS['native_test_filters']['do_rocket_lazyload'])===2,'Original catalogue and new product image callbacks registered');
api_check(count($GLOBALS['native_test_filters']['do_rocket_lazyload_iframes'])===1,'Only new product callback registered for iframe choice');
api_check(native_filter('do_rocket_lazyload',true)===false,'Registered image filter selects native media');
api_check(is_callable(array('KTK_Storefront','product_native_lazyload')),'New optional callback is publicly callable');
api_check(api()===false,'Exact public Pub Crawl selects native media');
api_check(KTK_Storefront_Catalog_View::product_native_loading(true)===false,'Direct helper equals optional wrapper');
api_check(KTK_Storefront::catalog_native_lazyload(true)===true,'Existing catalogue callback unchanged for product');
foreach(array(false,1,0,null,'keep',array('keep'))as$input)api_check(api($input)===$input,'Incoming nontrue values remain exact');
$server=$_SERVER;
foreach(array('HTTP_HOST'=>'other.test','REQUEST_METHOD'=>'POST','QUERY_STRING'=>'x=1','REQUEST_URI'=>'/staging/store2/nye-pub-crawl-32/','HTTP_COOKIE'=>'unknown=1','HTTP_AUTHORIZATION'=>'Bearer internal-fixture','REDIRECT_HTTP_AUTHORIZATION'=>'Basic internal-fixture','HTTP_X_WP_NONCE'=>'internal-fixture','HTTP_ORIGIN'=>'https://example.invalid')as$key=>$value){$_SERVER=$server;$_SERVER[$key]=$value;api_check(api()===true,'Public request guard '.$key);}
foreach(array('QUERY_STRING','HTTP_COOKIE','HTTP_AUTHORIZATION','REDIRECT_HTTP_AUTHORIZATION','HTTP_X_WP_NONCE','HTTP_ORIGIN')as$key){$_SERVER=$server;$_SERVER[$key]='0';api_check(api()===true,'Literal zero header remains nonempty '.$key);}$_SERVER=$server;
foreach(array('home'=>'https://krawlthroughkrakow.com/','site'=>'https://krawlthroughkrakow.com/','admin'=>true,'loggedIn'=>true,'bundleReady'=>false)as$key=>$value){$had=array_key_exists($key,$GLOBALS);$old=$GLOBALS[$key]??null;$GLOBALS[$key]=$value;api_check(api()===true,'Identity/readiness guard '.$key);if($had)$GLOBALS[$key]=$old;else unset($GLOBALS[$key]);}
$old=$GLOBALS['query'];foreach(array(array('ktk_storefront'=>'0','ktk_storefront_path'=>'pub-crawl-28'),array('ktk_storefront'=>'1','ktk_storefront_path'=>'checkout'))as$query){$GLOBALS['query']=$query;api_check(api()===true,'Query route guard');}$GLOBALS['query']=$old;
$_GET=array('unexpected'=>'fixture');api_check(api()===true,'Unexpected GET retained');$_GET=array();$_COOKIE=array('ktk_consent_staging_v1'=>'fixture');api_check(api()===true,'Cookie context retained');$_COOKIE=array();
foreach(array('/staging/store2/pub-crawl-28/','/staging/store2/pub-crawl-28')as$uri){$_SERVER=$server;$_SERVER['REQUEST_URI']=$uri;foreach(array('GET','HEAD')as$method){$_SERVER['REQUEST_METHOD']=$method;api_check(api()===false,'Two exact public spellings and read methods');}}$_SERVER=$server;
$old=$GLOBALS['query'];$GLOBALS['query']['ktk_storefront_path']='';$_SERVER['REQUEST_URI']='/staging/store2/';api_check(KTK_Storefront::catalog_native_lazyload(true)===false,'Catalogue images retain old native choice');api_check(api()===true,'New callback leaves catalogue iframe behavior intact');$GLOBALS['query']=$old;$_SERVER=$server;
foreach(array('/assets/storefront.js','/assets/storefront.css','/includes/class-ktk-storefront-public-content.php')as$name){
 $file=$mirror.'/staging/wp-content/plugins/ktk-storefront'.$name;$old=file_get_contents($file);$hash=hash('sha256',$old);
 try{file_put_contents($file,$old.'changed');clearstatcache(true,$file);api_check(api()===true,'Changed source retains Rocket '.$name);rename($file,$file.'.unavailable');clearstatcache(true,$file);api_check(api()===true,'Missing source retains Rocket '.$name);}
 finally{if(is_file($file.'.unavailable'))rename($file.'.unavailable',$file);file_put_contents($file,$old);clearstatcache(true,$file);api_check(hash_file('sha256',$file)===$hash,'Mutating mirror source restored');}
}
api_check(api()===false,'Original valid public path recovers after file restoration');
api_check(array($GLOBALS['requests'],$GLOBALS['transients'])===$initial,'No remote request or cache/database call');
$result=array('passed'=>true,'checks'=>$checks,'registeredHookDispatch'=>true,'newHTMLRewriters'=>0,'requests'=>$GLOBALS['requests'],'transients'=>$GLOBALS['transients']);
echo json_encode($result);