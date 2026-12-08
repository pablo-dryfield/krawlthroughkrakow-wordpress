<?php
/** Actual legacy-empty-form dequeue: no WordPress bootstrap, network or mail. */
require __DIR__ . '/storefront-public-stubs.php';
define('KTK_STOREFRONT_URL','https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/');
define('KTK_FIRST_PARTY_CONSENT',true);
require_once dirname(__DIR__,2).'/staging/wp-content/plugins/ktk-storefront/includes/class-ktk-storefront-catalog-view.php';
function is_admin(){return $GLOBALS['case']['admin']??false;}
function is_user_logged_in(){return $GLOBALS['case']['logged']??false;}
function wp_unslash($value){return is_array($value)?array_map('wp_unslash',$value):stripslashes($value);}
function ktk_consent_request_scope(){return !($GLOBALS['case']['consentScopeMissing']??false);}
function ktk_consent_bundle_ready(){return !($GLOBALS['case']['consentBundleMissing']??false);}
class FormsFixtureRegistry {
    public $registered=array(); public $queue=array();
    public function get_data($handle,$key){return $this->registered[$handle]->extra[$key]??null;}
}
function wp_scripts(){return $GLOBALS['registry'];}
function wp_script_is($handle,$state){return in_array($handle,$GLOBALS['registry']->queue,true);}
function wp_dequeue_script($handle){$GLOBALS['registry']->queue=array_values(array_diff($GLOBALS['registry']->queue,array($handle)));}
function wp_json_encode($value){return json_encode($value,JSON_THROW_ON_ERROR);}
$cases=json_decode(stream_get_contents(STDIN),true,512,JSON_THROW_ON_ERROR);$rows=array();
foreach($cases as $case){
    $flag=new ReflectionProperty(KTK_Storefront::class,'empty_product_forms_dequeued');$flag->setValue(null,false);
    $bufferFlag=new ReflectionProperty(KTK_Storefront::class,'campaign_product_response_buffered');$bufferFlag->setValue(null,false);
    $GLOBALS['case']=$case;$raw=$case['raw']??'';$slug=$case['slug']??'pub-crawl-28';
    $_SERVER=array_merge(array('HTTP_HOST'=>'krawlthroughkrakow.com','REQUEST_METHOD'=>'GET','REQUEST_URI'=>'/staging/store2/'.$slug.'/'.($raw!==''?'?'.$raw:''),'QUERY_STRING'=>$raw),$case['server']??array());
    parse_str($raw,$_GET);$_GET=array_map('addslashes',$_GET);$_POST=$case['post']??array();$_COOKIE=$case['cookies']??array();
    $GLOBALS['home']=$case['home']??'https://krawlthroughkrakow.com/staging/';$GLOBALS['site']=$GLOBALS['home'];
    $GLOBALS['query']=array('ktk_storefront'=>'1','ktk_storefront_path'=>$slug);
    $registry=new FormsFixtureRegistry();$registry->registered=array(
        'iubenda-forms'=>(object)array('src'=>'https://krawlthroughkrakow.com/staging/wp-content/plugins/iubenda-cookie-law-solution/assets/js/frontend.js','ver'=>'3.13.8','deps'=>array('jquery'),'extra'=>array('data'=>'var iubFormParams = [];','group'=>1)),
        'jquery'=>(object)array('deps'=>array('jquery-core','jquery-migrate')),
        'jquery-core'=>(object)array('src'=>'jquery.min.js','deps'=>array()),
        'jquery-migrate'=>(object)array('src'=>'jquery-migrate.min.js','deps'=>array('jquery-core')),
        'another-consumer'=>(object)array('src'=>'another.js','deps'=>array('jquery','iubenda-forms')));
    foreach($case['asset']??array() as $key=>$value){$registry->registered['iubenda-forms']->$key=$value;}
    $registry->queue=$case['queue']??array('ktk-storefront','iubenda-forms');$GLOBALS['registry']=$registry;
    $before=serialize(array($_SERVER,$_GET,$_POST,$_COOKIE,$GLOBALS['query'],$registry->registered));
    $queue=$registry->queue;KTK_Storefront::dequeue_empty_product_forms();$once=$registry->queue;
    KTK_Storefront::dequeue_empty_product_forms();
    $row=array('removed'=>in_array('iubenda-forms',$queue,true)&&!in_array('iubenda-forms',$once,true),'queue'=>$once,
        'idempotent'=>$once===$registry->queue,'registrationsAndInputsExact'=>$before===serialize(array($_SERVER,$_GET,$_POST,$_COOKIE,$GLOBALS['query'],$registry->registered)));
    if($case['buffer']??false){
        $level=ob_get_level();$requestState=serialize(array($_SERVER,$_GET,$_POST,$_COOKIE,$GLOBALS['query']));
        KTK_Storefront::begin_campaign_product_response();$started=ob_get_level()-$level;KTK_Storefront::begin_campaign_product_response();$twice=ob_get_level()-$level;
        $body='<!doctype html><html><head></head><body>Owned routing fixture</body></html>';
        if($started){echo $body;$result=ob_get_clean();}else{$result=$body;}
        $row['buffer']=array('started'=>$started,'afterSecondCall'=>$twice,'levelRestored'=>ob_get_level()===$level,'unknownBodyExact'=>$result===$body,
            'requestExact'=>$requestState===serialize(array($_SERVER,$_GET,$_POST,$_COOKIE,$GLOBALS['query'])));
    }
    if($case['footer']??false){
        $data='var iubConsParams = '.wp_json_encode(array('api_key'=>str_repeat('x',32),'log_level'=>'error','logger'=>'console','send_from_local_storage_at_load'=>'true')).';';
        $registry->registered['iubenda-cons-cdn']=(object)array('src'=>'//cdn.iubenda.com/cons/iubenda_cons.js','ver'=>'3.13.8','deps'=>array(),'extra'=>array('group'=>1));
        $registry->registered['iubenda-cons']=(object)array('src'=>'https://krawlthroughkrakow.com/staging/wp-content/plugins/iubenda-cookie-law-solution/assets/js/cons.js','ver'=>'3.13.8','deps'=>array(),'extra'=>array('data'=>$data,'group'=>1));
        foreach($case['footerAsset']??array()as$handle=>$changes)foreach($changes as$key=>$value)$registry->registered[$handle]->$key=$value;
        if($case['lateNonempty']??false)$registry->registered['iubenda-forms']->extra['data']='var iubFormParams = ["real-form"];';
        if($case['lateConsumer']??false)$registry->registered['another-consumer']->deps=array('iubenda-cons');
        $handles=$case['handles']??array('ktk-storefront','iubenda-cons-cdn','iubenda-cons');
        $registry->registered['ktk-storefront']=(object)array('deps'=>array());
        $state=serialize(array($registry->registered,$registry->queue,$_SERVER,$_GET,$_POST,$_COOKIE));
        $filtered=KTK_Storefront::filter_empty_product_consent_scripts($handles);
        $row['footer']=array('before'=>$handles,'after'=>$filtered,'idempotent'=>KTK_Storefront::filter_empty_product_consent_scripts($filtered)===$filtered,
            'stateExact'=>$state===serialize(array($registry->registered,$registry->queue,$_SERVER,$_GET,$_POST,$_COOKIE)));
    }
    $rows[]=$row;
}
echo json_encode(array('rows'=>$rows,'requests'=>$GLOBALS['requests'],'transients'=>$GLOBALS['transients']),JSON_THROW_ON_ERROR);
