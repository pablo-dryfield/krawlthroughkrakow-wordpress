<?php
/** Offline state comparisons only; no actual hosting/account/database access. */
define('KTK_PRODUCTION_SEO_GUARDS_ALLOWED',true);
require __DIR__.'/../production-seo-release-guards.php';
$checks=0;
function verify_guard($condition){global$checks;$checks++;if(!$condition){throw new RuntimeException('Production fingerprint contract failed');}}
function refuses_guard($callback){try{$callback();}catch(RuntimeException$e){verify_guard(true);return;}verify_guard(false);}
$state=array('identity'=>array('home'=>'https://krawlthroughkrakow.com/','siteurl'=>'https://krawlthroughkrakow.com/','blogPublic'=>1),'database'=>array('posts'=>array(array('title'=>'unchanged')),'options'=>array(array('option_name'=>'ecwid_last_api_cache_check','option_value'=>'1796068467'),array('option_name'=>'business-setting','option_value'=>'original'))),'protectedFiles'=>array('mu/ktk-homepage-assets/runtime.css'=>str_repeat('a',64),'storefront/assets/app.js'=>str_repeat('b',64)));
$maintenance=array('ecwid_check_api_cache'=>str_repeat('c',64),'ecwid_regular_cache_check'=>str_repeat('d',64));
$fingerprint=static fn($value,$clock='1796068467',$observed=null,$excluded=array())=>ktk_production_seo_guard_fingerprint($value,$clock,$maintenance,$observed??$maintenance,1796069704,$excluded);
$original=$fingerprint($state);$changed=$state;$changed['database']['options'][0]['option_value']='1796069700';verify_guard($fingerprint($changed)===$original);verify_guard($state['database']['options'][0]['option_value']==='1796068467');
foreach(array('identity','posts','option','file')as$field){$changed=$state;if($field==='identity'){$changed['identity']['frontPageId']=99;}if($field==='posts'){$changed['database']['posts'][0]['title']='different';}if($field==='option'){$changed['database']['options'][1]['option_value']='different';}if($field==='file'){$changed['protectedFiles']['storefront/assets/app.js']=str_repeat('e',64);}verify_guard($fingerprint($changed)!==$original);}
foreach(array('1796068466','1796069999','bad',1796069700)as$clock){$changed=$state;$changed['database']['options'][0]['option_value']=$clock;refuses_guard(static fn()=>$fingerprint($changed));}
$changed=$state;$changed['database']['options'][]=$changed['database']['options'][0];refuses_guard(static fn()=>$fingerprint($changed));$changed=$state;array_shift($changed['database']['options']);refuses_guard(static fn()=>$fingerprint($changed));
foreach(array('home','siteurl','blogPublic')as$field){$changed=$state;$changed['identity'][$field]=$field==='blogPublic'?0:'https://krawlthroughkrakow.com/staging/';refuses_guard(static fn()=>$fingerprint($changed));}
$wrong=$maintenance;$wrong['ecwid_check_api_cache']=str_repeat('f',64);refuses_guard(static fn()=>$fingerprint($state,'1796068467',$wrong));
foreach(array('ktk-code-pages.php','ktk-homepage-assets/../private','ktk-homepage-assets//file','../wp-config.php')as$name){refuses_guard(static fn()=>$fingerprint($state,'1796068467',null,array($name)));}
$excluded=array('ktk-homepage-assets/runtime.css');$changed=$state;$changed['protectedFiles']['mu/'.$excluded[0]]=str_repeat('f',64);verify_guard($fingerprint($changed,'1796068467',null,$excluded)===$fingerprint($state,'1796068467',null,$excluded));
echo 'Production SEO fingerprint contracts: '.$checks.'/'.$checks.' passed; no database/files/messages changed.'.PHP_EOL;
