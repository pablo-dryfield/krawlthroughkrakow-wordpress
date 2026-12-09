<?php
ob_start(); require __DIR__ . '/nye-cover-preload-fixture.php'; ob_end_clean();
$root = dirname(__DIR__, 2);
require $root . '/staging/wp-content/mu-plugins/ktk-nye-consent-css.php';
$GLOBALS['checks'] = 0;
$_SERVER=$server; $_GET=array(); $_POST=array(); $_COOKIE=array();
$css=file_get_contents($root.'/staging/wp-content/mu-plugins/ktk-consent-assets/consent.css');
$url='https://krawlthroughkrakow.com/staging/wp-content/mu-plugins/ktk-consent-assets/consent.css?v=f4d8445ebc13';
$link='<link rel="stylesheet" href="'.$url.'">';
$html=str_replace('</head>',$link.'</head>',$html);
$absolute=str_replace('url("../ktk-homepage-assets/montserrat-variable-latin.woff2")','url("https://krawlthroughkrakow.com/staging/wp-content/mu-plugins/ktk-homepage-assets/montserrat-variable-latin.woff2")',$css);
$style='<style id="ktk-nye-product-consent-styles" data-no-minify="1" data-no-optimize="1" nowprocket>'.$absolute.'</style>';
$after=ktk_nye_consent_styles_head($html);
check($after!==$html && substr_count($after,$style)===1,'Complete original CSS inlined once');
check(str_replace($style,$link,$after)===$html,'Complete document inverse');
check(substr($html,strpos($html,'</head>'))===substr($after,strpos($after,'</head>')),'Complete body exact');
check(ktk_nye_consent_styles_head($after)===$after,'Idempotent');
check(count($GLOBALS['actions']['muplugins_loaded'])===1 && $GLOBALS['actions']['muplugins_loaded'][0][1]===-10001,'Starts outside original consent buffer');
$register=$GLOBALS['actions']['muplugins_loaded'][0][0];
ob_start();$register();echo $html;ob_end_flush();$buffered=ob_get_clean();check($buffered===$after,'Actual output callback transforms the complete response');
$_SERVER['REQUEST_URI']='/staging/new-years-eve/';$level=ob_get_level();$register();check(ob_get_level()===$level,'Other page starts no output buffer');$_SERVER=$server;
foreach(array('REQUEST_METHOD'=>'POST','REQUEST_URI'=>'/staging/store2/pub-crawl-28/','QUERY_STRING'=>'test=1','HTTP_HOST'=>'other.test','HTTP_COOKIE'=>'test=1','HTTP_AUTHORIZATION'=>'test','HTTP_ORIGIN'=>'https://other.test','HTTP_X_WP_NONCE'=>'test')as$key=>$value){$_SERVER=$server;$_SERVER[$key]=$value;check(ktk_nye_consent_styles_head($html)===$html,'Private/unreviewed context: '.$key);}
$_SERVER=$server;
foreach(array('GET','POST','COOKIE')as$key){$GLOBALS['_'.$key]=array('test'=>'1');check(ktk_nye_consent_styles_head($html)===$html,'Private request array: '.$key);$GLOBALS['_'.$key]=array();}
$GLOBALS['home']='https://krawlthroughkrakow.com/';$GLOBALS['site']=$GLOBALS['home'];check(ktk_nye_consent_styles_head($html)===$html,'Production inactive');$GLOBALS['home']='https://krawlthroughkrakow.com/staging/';$GLOBALS['site']=$GLOBALS['home'];
$GLOBALS['bundleReady']=false;check(ktk_nye_consent_styles_head($html)===$html,'Missing consent bundle retains original link');$GLOBALS['bundleReady']=true;
foreach(array(str_replace($link,$link.$link,$html),str_replace($link,'<!--'.$link.'-->',$html),str_replace($link,'',$html),str_replace($link,'<script>'.$link.'</script>',$html),str_replace($link,str_replace('f4d8445ebc13','changed',$link),$html),str_replace('</head>','</head>'.$link,str_replace($link,'',$html)))as$case){check(ktk_nye_consent_styles_head($case)===$case,'Unknown head retains complete original');}
check($GLOBALS['requests']===array() && $GLOBALS['transients']===array(),'No network or state writes');
echo json_encode(array('passed'=>true,'checks'=>$GLOBALS['checks'],'networkCalls'=>0,'stateWrites'=>0));
