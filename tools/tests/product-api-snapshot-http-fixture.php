<?php
/** Loopback-only final-header fixture; no WordPress/account/backend connection. */
if(($_SERVER['REMOTE_ADDR']??'')!=='127.0.0.1'){http_response_code(403);exit;}
if(parse_url($_SERVER['REQUEST_URI'],PHP_URL_PATH)==='/ready'){echo 'ready';exit;}
$kind=$_GET['case']??'public';$actualMethod=$_SERVER['REQUEST_METHOD'];
ob_start();require __DIR__.'/test_product_api_cache.php';ob_end_clean();
$_SERVER=array('HTTP_HOST'=>'krawlthroughkrakow.com','REQUEST_URI'=>KTK_Product_API_Cache::PATH,'REQUEST_METHOD'=>$actualMethod,'QUERY_STRING'=>'');
$GLOBALS['home']=$GLOBALS['site']='https://krawlthroughkrakow.com/staging/';$GLOBALS['loggedIn']=false;
$body=array('product'=>array('id'=>28,'slug'=>'pub-crawl-28','price'=>array('amount'=>120,'currency'=>'PLN')));$GLOBALS['cached']=$body;$GLOBALS['expires']=time()+180;
$headers=array('Cache-Control'=>'public,max-age=0');$status=200;
foreach(array('cookie'=>'HTTP_COOKIE','authorization'=>'HTTP_AUTHORIZATION','nonce'=>'HTTP_X_WP_NONCE','origin'=>'HTTP_ORIGIN')as$case=>$key)if($kind===$case)$_SERVER[$key]='fixture';
if($kind==='logged-in')$GLOBALS['loggedIn']=true;
if($kind==='private')$headers['Cache-Control']='private,no-store';
if($kind==='set-cookie')$headers['Set-Cookie']='session=fixture; HttpOnly';
if($kind==='late-private')header('Cache-Control: private,no-store');
if($kind==='late-cookie')header('Set-Cookie: session=fixture; HttpOnly');
if($kind==='expired')$GLOBALS['expires']=time();
if($kind==='overlong')$GLOBALS['expires']=time()+301;
if($kind==='mismatch')$GLOBALS['cached']=array();
if($kind==='wrong-product')$body['product']['id']=32;
if($kind==='production')$GLOBALS['home']=$GLOBALS['site']='https://krawlthroughkrakow.com/';
if($kind==='wrong-path')$_SERVER['REQUEST_URI']='/staging/store2/nye-pub-crawl-32/data.json';
if($kind==='error'){$status=503;$body=array('message'=>'Existing unavailable service');}
if($kind==='forged-private'){$headers['Cache-Control']='private,no-store';header('X-KTK-Public-Read-Generated: 1796475600');header('X-KTK-Public-Read-Expires: 1796475900');}
if($kind==='forged-public'){header('X-KTK-Public-Read-Generated: 1');header('X-KTK-Public-Read-Expires: 2');}
$response=new WP_REST_Response($body,$status,$headers);$before=array($response->get_data(),$response->get_status(),$response->get_headers());
$request=new class{function get_route(){return KTK_Product_API_Cache::ROUTE;}};
KTK_Product_API_Cache::final_headers(false,$response,$request,null);
$exact=$before===array($response->get_data(),$response->get_status(),$response->get_headers());
header('X-KTK-Fixture-Original-Response-Exact: '.($exact?'1':'0'));
header('Content-Type: application/json');http_response_code($status);echo json_encode($response->get_data());
