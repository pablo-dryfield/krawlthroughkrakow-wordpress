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
require dirname(__DIR__,2).'/staging/wp-content/mu-plugins/ktk-product-api-cache.php';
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
foreach(array('pub-crawl-28'=>28,'nye-pub-crawl-32'=>32)as$slug=>$id){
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
echo 'Public API alias/cache boundaries: '.$checks.'/'.$checks." passed\n";
