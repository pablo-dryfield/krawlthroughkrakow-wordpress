<?php
/** Plugin Name: KTK staging Pub Crawl campaign cache context */
if(!defined('ABSPATH'))exit;
function ktk_staging_campaign_cache_config($buffer,$files){
 if(!function_exists('home_url')||!function_exists('site_url')||home_url('/')!=='https://krawlthroughkrakow.com/staging/'||site_url('/')!=='https://krawlthroughkrakow.com/staging/'||!is_string($buffer)||!is_array($files)||!defined('WP_CONTENT_DIR')||$files!==array(WP_CONTENT_DIR.'/wp-rocket-config/krawlthroughkrakow.com.staging.php'))return $buffer;
 $helper=__DIR__.'/ktk-staging-campaign-cache-context.php';
 if(!is_file($helper)||is_link($helper)||hash_file('sha256',$helper)!=='62ce52517bfe0f5fe24f095a31f4116d89dc1864b22f21efb65dc23a1f3ac912')return $buffer;
 require_once $helper;
 if(!ktk_staging_campaign_cache_context_ready()||!defined('KTK_FIRST_PARTY_CONSENT')||KTK_FIRST_PARTY_CONSENT!==true)return $buffer;
 if(!str_starts_with($buffer,"<?php\n")||str_contains($buffer,'?>')||substr_count($buffer,'$rocket_cache_ignored_parameters = ')!==1)return $buffer;
 $fragment=<<<'KTK_CAMPAIGN_CONFIG'

/* BEGIN KTK staging public campaign cache v1 */
$ktk_staging_campaign_context=__DIR__.'/../mu-plugins/ktk-staging-campaign-cache-context.php';
if(is_file($ktk_staging_campaign_context)&&!is_link($ktk_staging_campaign_context)&&hash_file('sha256',$ktk_staging_campaign_context)==='62ce52517bfe0f5fe24f095a31f4116d89dc1864b22f21efb65dc23a1f3ac912'){
 require_once $ktk_staging_campaign_context;
 if(isset($rocket_cache_ignored_parameters)&&is_array($rocket_cache_ignored_parameters)&&!array_key_exists('ad_id',$rocket_cache_ignored_parameters)){
  $ktk_owned_public=ktk_staging_campaign_cache_request_allowed($_SERVER,$_GET,$_COOKIE,$_POST);
  $ktk_owned_saved=!$ktk_owned_public&&ktk_staging_saved_campaign_cache_request_allowed($_SERVER,$_GET,$_COOKIE,$_POST);
  if($ktk_owned_public||($ktk_owned_saved&&ktk_staging_saved_campaign_private_response()))$rocket_cache_ignored_parameters['ad_id']=count($rocket_cache_ignored_parameters);
  unset($ktk_owned_public,$ktk_owned_saved);
 }
}
unset($ktk_staging_campaign_context);
/* END KTK staging public campaign cache v1 */
KTK_CAMPAIGN_CONFIG;
 if(str_contains($buffer,'KTK staging public campaign cache'))return $buffer;
 return $buffer.$fragment;
}
if(function_exists('add_filter'))add_filter('rocket_config_file','ktk_staging_campaign_cache_config',10,2);
