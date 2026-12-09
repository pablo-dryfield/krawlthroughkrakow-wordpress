<?php
/** Source-bound staging-only early cache context. No WordPress startup or input mutation. */
if (!defined('ABSPATH'))exit;
function ktk_staging_campaign_cache_context_ready() {
 if(defined('KTK_FIRST_PARTY_CONSENT')&&KTK_FIRST_PARTY_CONSENT!==true)return false;
 if (!defined('WP_ROCKET_ADVANCED_CACHE')||WP_ROCKET_ADVANCED_CACHE!==true||!is_string(ABSPATH))return false;
 $root=str_replace('\\','/',(string)realpath(dirname(__DIR__,2)));
 if (!$root||basename($root)!=='staging'||str_replace('\\','/',(string)realpath(ABSPATH))!==$root||str_replace('\\','/',(string)realpath(__DIR__))!==$root.'/wp-content/mu-plugins')return false;
 $pins=array(
  'advanced-cache.php'=>'3956132db859fa61e279163511730f489c39184c118cbd042e4f72aad2118ed1',
  'plugins/wp-rocket/inc/classes/Buffer/class-config.php'=>'e4ea94d7ff6a8f02fc7dc8e144d2b8128ad18813df8705dbd51fd33b5d40f523',
  'plugins/wp-rocket/inc/classes/Buffer/class-tests.php'=>'90f47f2a4fb6e6132851177c7402cf17169ab8b8e12c1eca52fdae6184ebecae',
  'plugins/wp-rocket/inc/classes/traits/trait-memoize.php'=>'ab5fce78a3c55244974bf007afad027a611fdb470f0c3ff27900575f63361315',
  'plugins/wp-rocket/inc/functions/files.php'=>'3ebbe99ff5b30a4085cef7aa6824a647c5560d7283ba2bd3d2128dc9ea971e58',
  'plugins/ktk-storefront/includes/class-ktk-storefront.php'=>'4edcb751f08a102e32874d05b605a5a30f1878d813410e2d626e574cf8462bf4',
  'plugins/ktk-storefront/includes/class-ktk-storefront-catalog-view.php'=>'150008af4410a3d0e8fbcb6b39b79ace9fec057c5be6bb1caef81ae874edde45',
  'plugins/ktk-storefront/includes/class-ktk-storefront-product-view.php'=>'9a09234deb55608673dab40f8a55fc3ae8369c44564aaebda41d0fa1001b8473',
  'plugins/ktk-storefront/includes/product-view-manifest.php'=>'518fc1db17dbbf81b020e60a83191e4ab5c24cd53bd80a9423e367aaae7df591',
  'mu-plugins/ktk-consent-activation.php'=>'472a4ec636bbac5d2c4247b8c3aaf5cf1750c2c8b004e90d480aa1cec815e214',
  'mu-plugins/ktk-consent-assets/manifest.json'=>'c4c66151f60c8adf8e41889cba7dc6ca26a3c6b30ad17852a885696906ddef68',
 );
 foreach($pins as $rel=>$expected){$path=$root.'/wp-content/'.$rel;if(!is_file($path)||is_link($path)||str_replace('\\','/',(string)realpath($path))!==$path||!hash_equals($expected,hash_file('sha256',$path)))return false;}
 return true;
}
function ktk_staging_campaign_cache_request_allowed($server,$get,$cookies,$post) {
 if (!ktk_staging_campaign_cache_context_ready())return false;
 foreach(array('DONOTCACHEPAGE','DOING_AJAX','REST_REQUEST','WP_ADMIN')as$flag){if(defined($flag)&&constant($flag))return false;}
 return ktk_staging_campaign_cache_query_allowed($server,$get,$cookies,$post);
}
/** Pure bounded public-query contract; native source/runtime guards remain mandatory above. */
function ktk_staging_campaign_cache_query_allowed($server,$get,$cookies,$post) {
 if (!is_array($server)||!is_array($get)||!is_array($cookies)||!is_array($post)||$cookies||$post
  ||($server['HTTP_HOST']??null)!=='krawlthroughkrakow.com'||!in_array($server['REQUEST_METHOD']??null,array('GET','HEAD'),true)
  ||!isset($get['ad_id'])||!is_string($get['ad_id'])||$get['ad_id']==='')return false;
 foreach(array('HTTP_COOKIE','HTTP_AUTHORIZATION','REDIRECT_HTTP_AUTHORIZATION','HTTP_X_WP_NONCE','PHP_AUTH_USER','PHP_AUTH_PW','REMOTE_USER','HTTP_ORIGIN')as$key){if(($server[$key]??'')!=='')return false;}
 $raw=$server['QUERY_STRING']??null;$uri=$server['REQUEST_URI']??null;
 if(!is_string($raw)||$raw===''||strlen($raw)>4096||!is_string($uri)||preg_match('/[\x00-\x20\x7f#;]/',$raw)||preg_match('/%(?![0-9a-f]{2})/i',$raw))return false;
 $parts=explode('?',$uri,2);if(count($parts)!==2||$parts[1]!==$raw||!in_array($parts[0],array('/staging/store2/pub-crawl-28','/staging/store2/pub-crawl-28/'),true))return false;
 $keys=array('utm_source','utm_medium','utm_campaign','utm_id','utm_term','utm_content','ad_id','gclid','gbraid','wbraid','fbclid');$decoded=array();
 foreach(explode('&',$raw)as$pair){$item=explode('=',$pair,2);$key=$item[0];if(count($item)!==2||!in_array($key,$keys,true)||array_key_exists($key,$decoded))return false;$value=urldecode($item[1]);if(strlen($value)>1024||preg_match('/[\x00-\x1f\x7f]/',$value)||preg_match('//u',$value)!==1)return false;$decoded[$key]=$value;}
 ksort($get,SORT_STRING);ksort($decoded,SORT_STRING);return $get===$decoded;
}

/** Private response reuse only: never generate a cache file for these requests. */
function ktk_staging_saved_campaign_cache_request_allowed($server,$get,$cookies,$post) {
 if(!ktk_staging_campaign_cache_context_ready()||!is_array($server)||!is_array($cookies)||!$cookies||headers_sent())return false;
 foreach(array('DONOTCACHEPAGE','DOING_AJAX','REST_REQUEST','WP_ADMIN')as$flag){if(defined($flag)&&constant($flag))return false;}
 foreach(array('HTTP_IF_MODIFIED_SINCE','HTTP_IF_NONE_MATCH','HTTP_IF_MATCH','HTTP_IF_UNMODIFIED_SINCE','HTTP_RANGE','HTTP_IF_RANGE')as$key){if(($server[$key]??'')!=='')return false;}
 $native=dirname(__DIR__).'/plugins/wp-rocket/inc/classes/Buffer/class-cache.php';
 if(!is_file($native)||is_link($native)||hash_file('sha256',$native)!=='d9ce4b99b0843c10536fd04e049bf3c98b99013f819e96f9ea69fc04fc5a1ca4')return false;
 $file=dirname(__DIR__).'/plugins/ktk-storefront/includes/class-ktk-storefront-saved-browser-context.php';
 if(!is_file($file)||is_link($file)||hash_file('sha256',$file)!=='d1c88be8a6f5e66156b3ed44e4397f349755fd3327ddf67c0cf769af670c4f43')return false;
 if(!class_exists('KTK_Storefront_Saved_Browser_Context',false))require_once $file;
 if(!class_exists('KTK_Storefront_Saved_Browser_Context',false)||(new ReflectionClass('KTK_Storefront_Saved_Browser_Context'))->getFileName()!==realpath($file))return false;
 if(!KTK_Storefront_Saved_Browser_Context::allows($server,$get,$cookies,$post))return false;
 // Validate the same public attribution syntax on a copy; no request global changes.
 $public=$server;unset($public['HTTP_COOKIE']);
 return ktk_staging_campaign_cache_query_allowed($public,$get,array(),$post);
}
function ktk_staging_saved_campaign_disable_generation($allowed) { return false; }
function ktk_staging_saved_campaign_private_response() {
 if(headers_sent()||(defined('DONOTCACHEPAGE')&&DONOTCACHEPAGE!==true)||!function_exists('add_filter')||!function_exists('has_filter'))return false;
 add_filter('do_rocket_generate_caching_files','ktk_staging_saved_campaign_disable_generation',PHP_INT_MAX);
 if(has_filter('do_rocket_generate_caching_files','ktk_staging_saved_campaign_disable_generation')!==PHP_INT_MAX)return false;
 if(!defined('DONOTCACHEPAGE'))define('DONOTCACHEPAGE',true);
 if(DONOTCACHEPAGE!==true)return false;
 header('Cache-Control: no-cache, must-revalidate, max-age=0, no-store, private');
 header('CDN-Cache-Control: no-store');
 header('Cloudflare-CDN-Cache-Control: no-store');
 header('Expires: Wed, 11 Jan 1984 05:00:00 GMT');
 header('Vary: Cookie',false);
 return true;
}
