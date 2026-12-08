<?php
/** Hermetic guard fixture. DOM traversal is an adapter, not native WP parsing proof. */
$input=json_decode(stream_get_contents(STDIN),true,512,JSON_THROW_ON_ERROR);
require __DIR__.'/storefront-public-stubs.php';
function is_admin(){return $GLOBALS['input']['admin']??false;}
function is_user_logged_in(){return $GLOBALS['input']['logged']??false;}
function wp_unslash($value){return is_array($value)?array_map('wp_unslash',$value):(is_string($value)?stripslashes($value):$value);}
$GLOBALS['hooks']=array();
function add_action(...$args){$GLOBALS['hooks'][]=$args;}
define('KTK_FIRST_PARTY_CONSENT',$input['consentEnabled']??true);
define('KTK_STOREFRONT_URL',$input['pluginURL']??'https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/');
foreach($input['flags']??array()as$key=>$value)define($key,$value);
$base=dirname(__DIR__,2).'/staging/wp-content/';
require $base.'mu-plugins/ktk-consent.php';
require_once $base.'plugins/ktk-storefront/includes/class-ktk-storefront-catalog-view.php';
require_once $base.'plugins/ktk-storefront/includes/class-ktk-storefront-product-view.php';
if(!($input['missingParser']??false)) {
    class WP_HTML_Tag_Processor {
        private $tokens=array(),$index=-1;
        public function __construct($html){$doc=new DOMDocument();@$doc->loadHTML($html);if($doc->documentElement)$this->visit($doc->documentElement);}
        private function visit($node){
            if($node->nodeType!==XML_ELEMENT_NODE)return;
            $this->tokens[]=array($node,false);
            foreach($node->childNodes as$child)$this->visit($child);
            $this->tokens[]=array($node,true);
        }
        public function next_tag($query=null){return ++$this->index<count($this->tokens);}
        public function get_tag(){return strtoupper($this->tokens[$this->index][0]->tagName);}
        public function is_tag_closer(){return $this->tokens[$this->index][1];}
        public function get_attribute($name){$node=$this->tokens[$this->index][0];return $node->hasAttribute($name)?$node->getAttribute($name):null;}
    }
}
if(($input['mode']??'')==='document'){
    $data=require $base.'plugins/ktk-storefront/includes/product-view-template.php';
    $stage=array_values($data['media'])[0]['stage'];
    if(substr_count($stage,'__KTK_IMAGE_ALT__')!==1)throw new RuntimeException('Unexpected fixture image template');
    echo json_encode(array('stage'=>str_replace('__KTK_IMAGE_ALT__','Pub Crawl experience',$stage)),JSON_THROW_ON_ERROR);exit;
}
$mu=$input['root'].'/wp-content/mu-plugins/';
if(is_file($mu.'ktk-staging-campaign-cache-context.php'))require $mu.'ktk-staging-campaign-cache-context.php';
require $mu.'ktk-staging-product-cover-preload.php';
$_SERVER=array_merge(array('HTTP_HOST'=>'krawlthroughkrakow.com','REQUEST_METHOD'=>'GET','REQUEST_URI'=>'/staging/store2/pub-crawl-28/','QUERY_STRING'=>''),$input['server']??array());
$_GET=$input['get']??array();$_POST=$input['post']??array();$_COOKIE=$input['cookies']??array();
$GLOBALS['query']=array_merge(array('ktk_storefront'=>'1','ktk_storefront_path'=>'pub-crawl-28'),$input['query']??array());
foreach(array('home','site')as$key)if(isset($input[$key]))$GLOBALS[$key]=$input[$key];
http_response_code($input['status']??200);
$before=serialize(array($_SERVER,$_GET,$_POST,$_COOKIE,$GLOBALS['query'],$GLOBALS['requests'],$GLOBALS['transients'],headers_list(),http_response_code()));
$html=$input['html'];
if(($input['mode']??'')==='hook'){
    ob_start();
    foreach($GLOBALS['hooks']as$hook)if($hook[0]==='template_redirect')call_user_func($hook[1]);
    $level=ob_get_level();
    // Calling begin twice must not add another buffer or another link.
    KTK_Staging_Cover_Preload::begin();$same_level=ob_get_level()===$level;
    echo $html;if($level>1)ob_end_flush();$after=ob_get_clean();
}else{$after=KTK_Staging_Cover_Preload::transform($html);$same_level=true;}
echo json_encode(array('html'=>$after,'idempotent'=>KTK_Staging_Cover_Preload::transform($after)===$after,'hookBufferOnce'=>$same_level,'globalsExact'=>$before===serialize(array($_SERVER,$_GET,$_POST,$_COOKIE,$GLOBALS['query'],$GLOBALS['requests'],$GLOBALS['transients'],headers_list(),http_response_code())),'hooks'=>array_values(array_filter($GLOBALS['hooks'],static fn($h)=>$h[0]==='template_redirect'))),JSON_THROW_ON_ERROR);
