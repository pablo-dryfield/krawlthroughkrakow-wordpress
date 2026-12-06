<?php
/** Public alias/TTL boundaries; the normal core REST dispatcher is retained. */
define('ABSPATH',__DIR__);
$GLOBALS['home']=$GLOBALS['site']='https://krawlthroughkrakow.com/staging/';
function home_url($path){return $GLOBALS['home'];}function site_url($path){return $GLOBALS['site'];}
function add_action(...$args){$GLOBALS['hooks'][]=$args;}function add_filter(...$args){$GLOBALS['hooks'][]=$args;}
function is_user_logged_in(){return $GLOBALS['loggedIn']??false;}
function is_admin(){return $GLOBALS['admin']??false;}
function get_option($key,$default=false){$GLOBALS['reads'][]=$key;return $GLOBALS['expires']??$default;}
function get_transient($key){$GLOBALS['reads'][]=$key;return $GLOBALS['cached']??false;}
class WP_REST_Response{
 private $data,$status,$headers;
 function __construct($data,$status=200,$headers=array()){$this->data=$data;$this->status=$status;$this->headers=$headers;}
 function get_data(){return$this->data;}function get_status(){return$this->status;}function get_headers(){return$this->headers;}
 function header($name,$value){foreach(array_keys($this->headers)as$key)if(strtolower($key)===strtolower($name))unset($this->headers[$key]);$this->headers[$name]=$value;}
}
$test_mode=$argv[1]??'';
if(!in_array($test_mode,array('','--catalogue-ready','--catalogue-disabled'),true))throw new RuntimeException('Unknown local test mode');
$runtime_source=dirname(__DIR__,2).'/staging/wp-content/mu-plugins/ktk-product-api-cache.php';
if($test_mode===''){require $runtime_source;}else{
 $actual_source=file_get_contents($runtime_source);
 if(preg_match_all('/const CATALOG_EDGE_CACHE_READY = (true|false);/',$actual_source,$matches)!==1||!str_starts_with($actual_source,'<?php'))throw new RuntimeException('One exact source-controlled readiness flag required');
 $original_flag=$matches[0][0];$test_flag='const CATALOG_EDGE_CACHE_READY = '.($test_mode==='--catalogue-ready'?'true':'false').';';
 $test_source=str_replace($original_flag,$test_flag,$actual_source,$count);
 if($count!==1||str_replace($test_flag,$original_flag,$test_source)!==$actual_source)throw new RuntimeException('Synthetic readiness variant must invert to every original source byte');
 // Only the tracked, trusted local runtime source is evaluated in this isolated PHP CLI process.
 // No WordPress/server/database/HTTP context exists; all accessors above are in-memory stubs.
 eval(substr($test_source,5));
}
$checks=0;function verify_alias($yes,$label){$GLOBALS['checks']++;if(!$yes)throw new RuntimeException($label);}
$_SERVER=array('HTTP_HOST'=>'krawlthroughkrakow.com','REQUEST_URI'=>KTK_Product_API_Cache::PATH,'REQUEST_METHOD'=>'GET','QUERY_STRING'=>'');
$server_before=$_SERVER;$body=array('version'=>3,'product'=>array('id'=>28,'slug'=>'pub-crawl-28','price'=>array('amount'=>120,'currency'=>'PLN')),'storefrontConfig'=>array('journeyReplay'=>array('enabled'=>false)));
$GLOBALS['cached']=$body;$GLOBALS['expires']=time()+180;
$request=new class{function get_route(){return KTK_Product_API_Cache::ROUTE;}};
$wp=(object)array('query_vars'=>array('error'=>'404'));KTK_Product_API_Cache::route_request($wp);
verify_alias($wp->query_vars===array('rest_route'=>KTK_Product_API_Cache::ROUTE),'Only the native REST query route is assigned');
verify_alias($_SERVER===$server_before,'Original URI/method/headers remain available to authentication and security');
verify_alias($GLOBALS['hooks'][0][0]==='parse_request'&&$GLOBALS['hooks'][0][2]===9,'Native rest_api_loaded priority10 remains the dispatcher');
$response=KTK_Product_API_Cache::response(new WP_REST_Response($body),null,$request);
verify_alias($response->get_data()===$body&&$response->get_status()===200,'Every response field and status remains exact');
$headers=$response->get_headers();verify_alias(preg_match('/^public, max-age=(17[0-9]|180), must-revalidate$/D',$headers['Cloudflare-CDN-Cache-Control'])===1,'Only remaining original cache lifetime reaches CDN');
verify_alias(!isset($headers['Cache-Control']),'Browser/cache security directives are not replaced');
verify_alias($headers['X-Robots-Tag']==='noindex, nofollow','JSON alias is not an indexable page');
foreach(array('HTTP_COOKIE'=>'_ga=test','HTTP_AUTHORIZATION'=>'Bearer test','REDIRECT_HTTP_AUTHORIZATION'=>'Basic test','HTTP_X_WP_NONCE'=>'test','HTTP_ORIGIN'=>'https://example.test')as$key=>$value){$_SERVER[$key]=$value;$r=KTK_Product_API_Cache::response(new WP_REST_Response($body),null,$request);verify_alias($r->get_headers()['Cloudflare-CDN-Cache-Control']==='no-store','Personalized/credentialled/CORS contexts never cache');unset($_SERVER[$key]);}
$GLOBALS['loggedIn']=true;verify_alias(KTK_Product_API_Cache::response(new WP_REST_Response($body),null,$request)->get_headers()['Cloudflare-CDN-Cache-Control']==='no-store','Signed-in context never caches');$GLOBALS['loggedIn']=false;
foreach(array(array('Cache-Control'=>'private, no-store'),array('CDN-Cache-Control'=>'no-store'),array('Cloudflare-CDN-Cache-Control'=>'private'),array('Surrogate-Control'=>'no-cache'),array('Set-Cookie'=>'session=test'))as$h){$r=KTK_Product_API_Cache::response(new WP_REST_Response($body,200,$h),null,$request);verify_alias($r->get_headers()['Cloudflare-CDN-Cache-Control']==='no-store','Existing security/private/cookie signals cannot be overridden');}
foreach(array(0,-1,301)as$offset){$GLOBALS['expires']=time()+$offset;$r=KTK_Product_API_Cache::response(new WP_REST_Response($body),null,$request);verify_alias($r->get_headers()['Cloudflare-CDN-Cache-Control']==='no-store','Expired or unknown lifetime cannot cache');}$GLOBALS['expires']=time()+180;
foreach(array(false,array(),array('product'=>array('id'=>28,'slug'=>'pub-crawl-28','price'=>array('amount'=>121,'currency'=>'PLN'))))as$bad){$GLOBALS['cached']=$bad;$r=KTK_Product_API_Cache::response(new WP_REST_Response($body),null,$request);verify_alias($r->get_headers()['Cloudflare-CDN-Cache-Control']==='no-store','Missing/invalidated/changed master cache prevents cached response');}$GLOBALS['cached']=$body;
foreach(array(400,401,403,404,429,500,502,503)as$status){$r=KTK_Product_API_Cache::response(new WP_REST_Response(array('message'=>'Existing error'),$status),null,$request);verify_alias($r->get_status()===$status&&$r->get_data()===array('message'=>'Existing error')&&$r->get_headers()['Cloudflare-CDN-Cache-Control']==='no-store','Errors remain exact and uncached');}
foreach(array('POST','PUT','PATCH','DELETE','OPTIONS')as$method){$_SERVER['REQUEST_METHOD']=$method;$wp=(object)array('query_vars'=>array('original'=>true));KTK_Product_API_Cache::route_request($wp);verify_alias($wp->query_vars===array('original'=>true),'Other methods never use alias route');}$_SERVER['REQUEST_METHOD']='GET';
foreach(array('/store2/pub-crawl-28/data.json','/staging/wp-json/ktk-storefront/v1/products/pub-crawl-28','/staging/store2/beauty-the-beast-31/data.json',KTK_Product_API_Cache::PATH.'?x=1')as$path){$_SERVER['REQUEST_URI']=$path;$wp=(object)array('query_vars'=>array('original'=>true));KTK_Product_API_Cache::route_request($wp);verify_alias($wp->query_vars===array('original'=>true),'Production/other/original/query routes remain exact');}$_SERVER['REQUEST_URI']=KTK_Product_API_Cache::PATH;
foreach(array('home','site')as$key){$old=$GLOBALS[$key];$GLOBALS[$key]='https://krawlthroughkrakow.com/';verify_alias(!KTK_Product_API_Cache::alias_request(),'Both staging identities required');$GLOBALS[$key]=$old;}
verify_alias(count($GLOBALS['hooks'])===2,'Only route and response observers are registered');
$bad='Set-Cookie: _fbp=fixture; expires=Fri, 05 Mar 2027 00:00:00 GMT; path=/; domain=krawlthroughkrakow.com/staging; secure; SameSite=Lax';
$good=array('Content-Type: application/json','Set-Cookie: session=fixture; HttpOnly','Set-Cookie: _fbp=fixture; domain=krawlthroughkrakow.com; secure','Set-Cookie: other=fixture; domain=krawlthroughkrakow.com/staging','Set-Cookie: _fbp=fixture; domain=other.example/staging','Set-Cookie: _fbp=fixture; domain=krawlthroughkrakow.com/staging; domain=krawlthroughkrakow.com');
foreach($good as$line)verify_alias(KTK_Product_API_Cache::without_rejected_meta_cookie(array($line))===array($line),'Every valid, functional, other or ambiguous cookie/header is exact');
verify_alias(KTK_Product_API_Cache::without_rejected_meta_cookie(array_merge(array($bad),$good))===$good,'Only the source-proven browser-rejected staging Meta header is removed');
$config=array('path'=>'pub-crawl-28','restUrl'=>'https://krawlthroughkrakow.com/staging/wp-json/ktk-storefront/v1','baseUrl'=>'https://krawlthroughkrakow.com/staging/store2','siteUrl'=>'https://krawlthroughkrakow.com/staging/');
foreach(array('/staging/store2/pub-crawl-28/','/staging/store2/pub-crawl-28','/staging/store2/pub-crawl-28/?utm_source=fixture','/staging/store2/pub-crawl-28/?book=1')as$uri){$_SERVER['REQUEST_URI']=$uri;verify_alias(KTK_Product_API_Cache::page_read_url($config)==='https://krawlthroughkrakow.com'.KTK_Product_API_Cache::PATH,'Exact public product document may expose the read URL; query/attribution data is never rewritten');}
foreach(array('/staging/store2/cart/','/staging/store2/checkout/','/staging/store2/nye-pub-crawl-32/','/store2/pub-crawl-28/')as$uri){$_SERVER['REQUEST_URI']=$uri;verify_alias(KTK_Product_API_Cache::page_read_url($config)==='','Other document/transaction/production paths keep their original config');}
$_SERVER['REQUEST_URI']='/staging/store2/pub-crawl-28/';foreach(array_keys($config)as$key){$changed=$config;unset($changed[$key]);verify_alias(KTK_Product_API_Cache::page_read_url($changed)==='','Missing/foreign config cannot expose the pilot URL');}
$GLOBALS['loggedIn']=true;verify_alias(KTK_Product_API_Cache::page_read_url($config)==='','Signed-in page remains outside the pilot');$GLOBALS['loggedIn']=false;
// Two real product identities must never share routes, cache keys or payloads.
foreach(KTK_Product_API_Cache::PRODUCTS as$slug=>$id){
 $alias='/staging/store2/'.$slug.'/data.json';$route='/ktk-storefront/v1/products/'.$slug;
 $config['path']=$slug;$body=array('version'=>3,'product'=>array('id'=>$id,'slug'=>$slug,'price'=>array('amount'=>$id===28?120:200,'currency'=>'PLN')),'storefrontConfig'=>array('journeyReplay'=>array('enabled'=>false)));
 $request=new class($route){private $route;function __construct($route){$this->route=$route;}function get_route(){return$this->route;}};
 foreach(array('GET','HEAD')as$method){
  $_SERVER=array('HTTP_HOST'=>'krawlthroughkrakow.com','REQUEST_URI'=>$alias,'REQUEST_METHOD'=>$method,'QUERY_STRING'=>'');$before=$_SERVER;
  $GLOBALS['cached']=$body;$GLOBALS['expires']=time()+180;$GLOBALS['reads']=array();
  $wp=(object)array('query_vars'=>array('original'=>true));KTK_Product_API_Cache::route_request($wp);
  verify_alias($wp->query_vars===array('rest_route'=>$route)&&$_SERVER===$before,'GET/HEAD map only to their own native route without rewriting headers');
  $response=KTK_Product_API_Cache::response(new WP_REST_Response($body),null,$request);
  verify_alias($response->get_data()===$body&&$response->get_status()===200,'Every product-specific response byte source/status is retained');
  verify_alias(str_starts_with($response->get_headers()['Cloudflare-CDN-Cache-Control'],'public, max-age='),'Both allowlisted products use original residual expiry');
  $key='ktk_sf_'.md5('product_'.$slug);verify_alias($GLOBALS['reads']===array('_transient_timeout_'.$key,$key),'Cache lookup uses only the matched product identity');
 }
 foreach(array('HTTP_COOKIE'=>'_ga=fixture','HTTP_AUTHORIZATION'=>'Bearer fixture','REDIRECT_HTTP_AUTHORIZATION'=>'Basic fixture','HTTP_X_WP_NONCE'=>'fixture','HTTP_ORIGIN'=>'https://example.test')as$key=>$value){$_SERVER[$key]=$value;$GLOBALS['reads']=array();$r=KTK_Product_API_Cache::response(new WP_REST_Response($body),null,$request);verify_alias($r->get_headers()['Cloudflare-CDN-Cache-Control']==='no-store'&&$GLOBALS['reads']===array(),'Credentials/Origin bypass before any shared product-cache read');unset($_SERVER[$key]);}
 foreach(array(array('product'=>array('id'=>$id===28?32:28,'slug'=>$slug)),array('product'=>array('id'=>$id,'slug'=>'another-product-'.$id)))as$wrong){$GLOBALS['cached']=$wrong;$r=KTK_Product_API_Cache::response(new WP_REST_Response($wrong),null,$request);verify_alias($r->get_headers()['Cloudflare-CDN-Cache-Control']==='no-store','A self-consistent but wrong product is never cached');}$GLOBALS['cached']=$body;
 $wrong_request=new class{function get_route(){return'/ktk-storefront/v1/products/another-product-99';}};
 $original=new WP_REST_Response($body,200,array('Existing'=>'exact'));verify_alias(KTK_Product_API_Cache::response($original,null,$wrong_request)===$original&&$original->get_headers()===array('Existing'=>'exact'),'Foreign REST route is untouched even on a matched alias');
 foreach(array(0,-10,301,900)as$offset){$GLOBALS['expires']=time()+$offset;$r=KTK_Product_API_Cache::response(new WP_REST_Response($body),null,$request);verify_alias($r->get_headers()['Cloudflare-CDN-Cache-Control']==='no-store','Expiry is never renewed or extended by the alias');}$GLOBALS['expires']=time()+180;
 foreach(array(array('Set-Cookie'=>'session=fixture'),array('Cache-Control'=>'private'),array('CDN-Cache-Control'=>'no-store'),array('Surrogate-Control'=>'no-cache'))as$headers){$r=KTK_Product_API_Cache::response(new WP_REST_Response($body,200,$headers),null,$request);verify_alias($r->get_headers()['Cloudflare-CDN-Cache-Control']==='no-store','Private or cookie-setting response stays uncached for both products');}
 foreach(array('GET','HEAD')as$method){foreach(array('/staging/store2/'.$slug.'/','/staging/store2/'.$slug.'?utm_source=fixture')as$document){$_SERVER['REQUEST_URI']=$document;$_SERVER['REQUEST_METHOD']=$method;verify_alias(KTK_Product_API_Cache::page_read_url($config)==='https://krawlthroughkrakow.com'.$alias,'Each initial document exposes only its exact public read URL');}}
 foreach(array('path','restUrl','baseUrl','siteUrl')as$key){$changed=$config;$changed[$key]='https://other.example/';verify_alias(KTK_Product_API_Cache::page_read_url($changed)==='','Cross-environment/foreign product config cannot expose the alias');}
 $GLOBALS['admin']=true;verify_alias(KTK_Product_API_Cache::page_read_url($config)==='','Admin document is excluded');$GLOBALS['admin']=false;
 foreach(array($alias.'/',str_replace('/staging/','/',$alias),str_replace('data.json','%64ata.json',$alias),$alias.'?x=1',array($alias),null)as$uri){$_SERVER['REQUEST_URI']=$uri;$wp=(object)array('query_vars'=>array('original'=>true));KTK_Product_API_Cache::route_request($wp);verify_alias($wp->query_vars===array('original'=>true),'Nonexact/production/encoded/query/malformed aliases never route');}
}
// Source-controlled catalogue readiness must protect the existing worker's freshness boundary.
$catalog_ready=KTK_Product_API_Cache::CATALOG_EDGE_CACHE_READY;
verify_alias(is_bool($catalog_ready),'Readiness is a source-controlled boolean');
$known=json_decode(file_get_contents(__DIR__.'/storefront-product-presentation-routes.json'),true,512,JSON_THROW_ON_ERROR);
$products=array_map(static function($slug){if(!preg_match('/-([0-9]+)$/D',$slug,$m))throw new RuntimeException('Fixture identity');return array('id'=>(int)$m[1],'slug'=>$slug,'price'=>array('amount'=>120,'currency'=>'PLN'));},$known);
$body=array('products'=>$products,'storefrontConfig'=>array('journeyReplay'=>array('enabled'=>false)));
$config=array('path'=>'','restUrl'=>'https://krawlthroughkrakow.com/staging/wp-json/ktk-storefront/v1','baseUrl'=>'https://krawlthroughkrakow.com/staging/store2','siteUrl'=>'https://krawlthroughkrakow.com/staging/');
$alias='/staging/store2/data.json';$route='/ktk-storefront/v1/products';
$request=new class($route){private $route;function __construct($r){$this->route=$r;}function get_route(){return$this->route;}};
foreach(array('GET','HEAD')as$method){
 $_SERVER=array('HTTP_HOST'=>'krawlthroughkrakow.com','REQUEST_URI'=>$alias,'REQUEST_METHOD'=>$method,'QUERY_STRING'=>'');$before=$_SERVER;$GLOBALS['cached']=$body;$GLOBALS['expires']=time()+180;$GLOBALS['reads']=array();
 $wp=(object)array('query_vars'=>array('original'=>true));KTK_Product_API_Cache::route_request($wp);verify_alias($wp->query_vars===array('rest_route'=>$route)&&$_SERVER===$before,'Store uses original REST pipeline and retains raw request');
 $response=KTK_Product_API_Cache::response(new WP_REST_Response($body),null,$request);verify_alias($response->get_data()===$body&&$response->get_status()===200,'Store metadata/status exact');
 if($catalog_ready){verify_alias(str_starts_with($response->get_headers()['Cloudflare-CDN-Cache-Control'],'public, max-age='),'Ready Store uses residual expiry');$key='ktk_sf_'.md5('catalog');verify_alias($GLOBALS['reads']===array('_transient_timeout_'.$key,$key),'Store uses only existing catalog cache key');}
 else{verify_alias($response->get_headers()['Cloudflare-CDN-Cache-Control']==='no-store'&&$GLOBALS['reads']===array(),'Default Store readiness blocks all CDN/cache reads');}
 foreach(array('HTTP_COOKIE','HTTP_AUTHORIZATION','REDIRECT_HTTP_AUTHORIZATION','HTTP_X_WP_NONCE','HTTP_ORIGIN')as$key){foreach(array('fixture','0')as$value){$_SERVER[$key]=$value;$GLOBALS['reads']=array();$r=KTK_Product_API_Cache::response(new WP_REST_Response($body),null,$request);verify_alias($r->get_headers()['Cloudflare-CDN-Cache-Control']==='no-store'&&$GLOBALS['reads']===array(),'Store private/zero header bypass before cache read');unset($_SERVER[$key]);}}
 foreach(array(0,-1,301,900)as$offset){$GLOBALS['expires']=time()+$offset;$r=KTK_Product_API_Cache::response(new WP_REST_Response($body),null,$request);verify_alias($r->get_headers()['Cloudflare-CDN-Cache-Control']==='no-store','Store expiry never extended');}$GLOBALS['expires']=time()+180;
 $bad=array(false,array(),array('products'=>array()),array('products'=>array($body['products'][0],$body['products'][0])),$body);
 $bad[4]['products'][0]['id']=9999;$bad[]=$body;$bad[5]['products'][0]['slug']='unreviewed-product-9999';$bad[]=$body;$bad[6]['products'][0]='malformed';$bad[]=$body;$bad[7]['products']=array_fill(0,25,$body['products'][0]);$bad[]=$body;$bad[8]['products'][0]['id']=(string)$body['products'][0]['id'];
 foreach($bad as$invalid){$GLOBALS['cached']=$invalid;$r=KTK_Product_API_Cache::response(new WP_REST_Response($invalid),null,$request);verify_alias($r->get_headers()['Cloudflare-CDN-Cache-Control']==='no-store','Malformed/unknown/duplicate catalogue cannot cache even when master agrees');}
 $GLOBALS['cached']=$body;$changed=$body;$changed['storefrontConfig']['unexpected']='added';verify_alias(KTK_Product_API_Cache::response(new WP_REST_Response($changed),null,$request)->get_headers()['Cloudflare-CDN-Cache-Control']==='no-store','Entire catalog response must equal original cached payload');
 foreach(array(400,401,403,404,429,500,502,503)as$status){$r=KTK_Product_API_Cache::response(new WP_REST_Response($body,$status),null,$request);verify_alias($r->get_headers()['Cloudflare-CDN-Cache-Control']==='no-store'&&$r->get_status()===$status,'Store errors exact and uncached');}
 foreach(array(array('Set-Cookie'=>'session=fixture'),array('Cache-Control'=>'private'),array('CDN-Cache-Control'=>'no-store'),array('Surrogate-Control'=>'no-cache'))as$headers)verify_alias(KTK_Product_API_Cache::response(new WP_REST_Response($body,200,$headers),null,$request)->get_headers()['Cloudflare-CDN-Cache-Control']==='no-store','Store private response remains private');
 foreach(array('/staging/store2','/staging/store2/','/staging/store2/?utm_source=fixture')as$uri){$_SERVER['REQUEST_URI']=$uri;verify_alias(KTK_Product_API_Cache::page_read_url($config)==='https://krawlthroughkrakow.com'.$alias,'Store page/config expose exact URL with attribution untouched');}
 foreach(array_keys($config)as$key){$changed=$config;unset($changed[$key]);verify_alias(KTK_Product_API_Cache::page_read_url($changed)==='','Store missing config fails closed');}
 foreach(array('/store2/','/staging/store2/cart/','/staging/store2/checkout/','/staging/store2/pub-crawl-28/','/staging/store2/data.json')as$uri){$_SERVER['REQUEST_URI']=$uri;verify_alias(KTK_Product_API_Cache::page_read_url($config)==='','Store config cannot follow private/other/production documents');}
}
foreach(KTK_Product_API_Cache::PRODUCTS as$slug=>$id){$_SERVER=array('HTTP_HOST'=>'krawlthroughkrakow.com','REQUEST_URI'=>'/staging/store2/'.$slug.'/data.json','REQUEST_METHOD'=>'GET','QUERY_STRING'=>'');$request=new class($slug){private $slug;function __construct($v){$this->slug=$v;}function get_route(){return'/ktk-storefront/v1/products/'.$this->slug;}};$payload=array('product'=>array('id'=>$id,'slug'=>$slug));$GLOBALS['cached']=$payload;$GLOBALS['expires']=time()+180;foreach(array('HTTP_COOKIE','HTTP_AUTHORIZATION','REDIRECT_HTTP_AUTHORIZATION','HTTP_X_WP_NONCE','HTTP_ORIGIN')as$key){$_SERVER[$key]='0';$GLOBALS['reads']=array();$r=KTK_Product_API_Cache::response(new WP_REST_Response($payload),null,$request);verify_alias($r->get_headers()['Cloudflare-CDN-Cache-Control']==='no-store'&&$GLOBALS['reads']===array(),'All product zero headers strictly bypass');unset($_SERVER[$key]);}$_SERVER['QUERY_STRING']='0';verify_alias(!KTK_Product_API_Cache::alias_request(),'All product zero query is rejected');}
echo 'Public API alias/cache boundaries (catalogue '.($catalog_ready?'ready':'disabled').'): '.$checks.'/'.$checks." passed\n";
if($test_mode===''){
 $child=[PHP_BINARY,__FILE__,$catalog_ready?'--catalogue-disabled':'--catalogue-ready'];
 $process=proc_open($child,array(1=>array('pipe','w'),2=>array('pipe','w')),$pipes);
 if(!is_resource($process))throw new RuntimeException('Isolated second readiness process required');
 $stdout=stream_get_contents($pipes[1]);$stderr=stream_get_contents($pipes[2]);fclose($pipes[1]);fclose($pipes[2]);$exit=proc_close($process);
 if($exit!==0||$stderr!=='')throw new RuntimeException('Isolated readiness test failed: '.$stderr.$stdout);
 echo $stdout;
}
