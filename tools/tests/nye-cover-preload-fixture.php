<?php
/** Actual legacy resolver and the independent late hook; no network or publication. */
require __DIR__ . '/storefront-public-stubs.php';
require __DIR__ . '/storefront-style-processor-stub.php';
define('KTK_FIRST_PARTY_CONSENT', true);
define('KTK_STOREFRONT_URL', 'https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/');
$root = dirname(__DIR__, 2);
define('WP_PLUGIN_DIR', $root . '/staging/wp-content/plugins');
$input = json_decode(file_get_contents($root . '/tools/catalog-style-inputs.json'), true);
$GLOBALS['bodyClasses'] = $input['bodyClasses']; $GLOBALS['bundleReady'] = true;
function get_body_class() { return $GLOBALS['bodyClasses']; }
function is_admin() { return $GLOBALS['admin'] ?? false; }
function is_user_logged_in() { return $GLOBALS['loggedIn'] ?? false; }
function ktk_consent_bundle_ready() { return $GLOBALS['bundleReady']; }
function add_action($name, $callback, $priority = 10) { $GLOBALS['actions'][$name][] = array($callback, $priority); }
function add_filter($name, $callback, $priority = 10) { $GLOBALS['filters'][$name][] = array($callback, $priority); }
$GLOBALS['query']['ktk_storefront_path'] = 'nye-pub-crawl-32';
$server = array('HTTP_HOST'=>'krawlthroughkrakow.com', 'REQUEST_METHOD'=>'GET', 'QUERY_STRING'=>'', 'REQUEST_URI'=>'/staging/store2/nye-pub-crawl-32/');
$_SERVER=$server; $_GET=array(); $_POST=array(); $_COOKIE=array();
$head = '<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">';
foreach ($input['styles'] as $id=>$style) { $head .= '<style id="'.$id.'">'.$style['css'].'</style>'; }
$head .= $input['stylesheetLink']; ob_start(); KTK_Storefront::output_font_preloads(); $head .= ob_get_clean();
$head = KTK_Storefront_Catalog_View::product_initial_head($head);
$head .= '<style id="ktk-product-consent-font-reuse" data-no-minify="1" data-no-optimize="1" nowprocket>#ktk-consent{font-family:Montserrat,Arial,sans-serif}</style>';
$config=KTK_Storefront_Public_Content::responsive_gallery_configuration(); $cover=array_key_first($config['images']); $image=$config['images'][$cover]; $base=KTK_STOREFRONT_URL.'assets/'; $candidates=array();
foreach($image['avif']as$item){$candidates[]=$base.$item['path'].' '.$item['width'].'w';}
$source='<source type="image/avif" srcset="'.esc_attr(implode(', ',$candidates)).'" sizes="'.esc_attr($config['sizes']['stage']).'">';
$original='<link rel="preload" data-rocket-preload as="image" href="'.esc_attr($cover).'" fetchpriority="high">';
$body='<body><div id="ktk-storefront-root"></div><div id="ktk-storefront-public-content"><div class="ktk-gallery__stage"><picture style="display:contents">'.$source.'<img src="'.esc_attr($cover).'" alt="Original photo"></picture></div></div></body>';
$html='<!doctype html><html><head>'.$head.$original.'</head>'.$body.'</html>';
$bridge=$argv[1]??($root.'/staging/wp-content/mu-plugins/ktk-nye-cover-preload.php'); require $bridge;
$checks=0;function check($condition,$message){$GLOBALS['checks']++;if(!$condition)throw new RuntimeException($message);}
$positive=($argv[2]??'normal')==='normal';
check(count($GLOBALS['actions']['wp_head'])===1 && $GLOBALS['actions']['wp_head'][0][1]===PHP_INT_MAX,'One late native head registration');
$callback=$GLOBALS['actions']['wp_head'][0][0];$callback();check($GLOBALS['filters']['rocket_buffer']===array(array('ktk_nye_independent_cover_preload',PHP_INT_MAX)),'Late complete-response hook');
$GLOBALS['filters']=array();$GLOBALS['query']['ktk_storefront_path']='pub-crawl-28';$callback();check(empty($GLOBALS['filters']),'Other product registers no extra response hook');$GLOBALS['query']['ktk_storefront_path']='nye-pub-crawl-32';
$after=ktk_nye_independent_cover_preload($html);
if($positive){
 check($after!==$html && substr_count($after,'id="ktk-nye-cover-preload"')===1,'Existing real resolver emits one responsive hint');
 check(str_replace($original,'',$html)===preg_replace('~<link id="ktk-nye-cover-preload"[^>]*>~','',$after),'Complete inverse: only original hint replacement');
 check(substr($html,strpos($html,'</head>'))===substr($after,strpos($after,'</head>')),'Body remains byte exact');
 check(ktk_nye_independent_cover_preload($after)===$after,'Idempotent');
}else{check($after===$html,'Unknown compiled source pin retains the whole document');}
foreach(array('REQUEST_METHOD'=>'POST','REQUEST_URI'=>'/staging/store2/pub-crawl-28/','QUERY_STRING'=>'test=1','HTTP_HOST'=>'other.test','HTTP_COOKIE'=>'test=1','HTTP_AUTHORIZATION'=>'test','HTTP_ORIGIN'=>'https://other.test','HTTP_X_WP_NONCE'=>'test')as$key=>$value){$_SERVER=$server;$_SERVER[$key]=$value;check(ktk_nye_independent_cover_preload($html)===$html,'Private/unreviewed context: '.$key);}
$_SERVER=$server;$_COOKIE=array('test'=>'1');check(ktk_nye_independent_cover_preload($html)===$html,'Cookie array fallback');$_COOKIE=array();
$GLOBALS['home']='https://krawlthroughkrakow.com/';$GLOBALS['site']=$GLOBALS['home'];check(ktk_nye_independent_cover_preload($html)===$html,'Staging bridge is inactive on production');$GLOBALS['home']='https://krawlthroughkrakow.com/staging/';$GLOBALS['site']=$GLOBALS['home'];
$GLOBALS['bundleReady']=false;check(ktk_nye_independent_cover_preload($html)===$html,'Unavailable functional consent keeps original');$GLOBALS['bundleReady']=true;
check(ktk_nye_independent_cover_preload(null)===null,'Unexpected input is untouched');
check($GLOBALS['requests']===array() && $GLOBALS['transients']===array(),'No network or state writes');
echo json_encode(array('passed'=>true,'checks'=>$checks,'positive'=>$positive,'networkCalls'=>0,'stateWrites'=>0));
