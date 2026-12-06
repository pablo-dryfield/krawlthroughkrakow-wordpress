<?php
/** Offline cover-head projection; every API/storage operation remains stubbed. */
$c=json_decode(stream_get_contents(STDIN),true,512,JSON_THROW_ON_ERROR);
define('KTK_STOREFRONT_URL',$c['pluginUrl']??'https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/');
require dirname(__DIR__,2).'/tools/tests/storefront-public-stubs.php';
require dirname(__DIR__,2).'/tools/tests/storefront-style-processor-stub.php';
function is_admin(){return $GLOBALS['c']['admin']??false;}
function is_user_logged_in(){return $GLOBALS['c']['logged']??false;}
$GLOBALS['home']=$c['home']??$GLOBALS['home'];$GLOBALS['site']=$c['site']??$GLOBALS['site'];
$slug=$c['slug']??'airport-transfer-42';$GLOBALS['query']['ktk_storefront_path']=$slug;
$_SERVER=array_merge(array('HTTP_HOST'=>'krawlthroughkrakow.com','REQUEST_METHOD'=>'GET','QUERY_STRING'=>'','REQUEST_URI'=>'/staging/store2/'.$slug.'/'),$c['server']??array());
$_GET=$c['get']??array();$_COOKIE=$c['cookie']??array();$inputs=array($_SERVER,$_GET,$_COOKIE);
$viewport='<meta name="viewport" content="width=device-width, initial-scale=1.0">';
$cover='https://media.krawlthroughkrakow.com/products/42/fixture.webp';
$body='<body><div id="ktk-storefront-public-content"><main><h1>Airport Transfer</h1><div class="ktk-gallery__stage"><img src="'.$cover.'" decoding="async" fetchpriority="high" data-no-lazy="1" width="1200" height="750"></div><a href="#book">Book</a></main></div><div id="ktk-storefront-root" hidden></div></body>';
$html=$c['html']??'<!DOCTYPE html><html><head><meta charset="UTF-8">'.$viewport.'</head>'.$body.'</html>';
$result=KTK_Storefront_Catalog_View::product_original_cover_preload_head($html);
echo json_encode(array('before'=>$html,'after'=>$result,'changed'=>$html!==$result,'bodyExact'=>substr($html,strpos($html,'<body'))===substr($result,strpos($result,'<body')),'inputsExact'=>$inputs===array($_SERVER,$_GET,$_COOKIE),'requests'=>$GLOBALS['requests'],'transients'=>$GLOBALS['transients']),JSON_THROW_ON_ERROR);
