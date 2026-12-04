<?php
require __DIR__ . '/storefront-public-stubs.php';
define('KTK_STOREFRONT_URL', 'https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/');
$_SERVER['REQUEST_METHOD']='GET'; $_SERVER['QUERY_STRING']=''; $_SERVER['REQUEST_URI']='/staging/store2/';
$data=json_decode(stream_get_contents(STDIN),true,512,JSON_THROW_ON_ERROR);
$html=KTK_Storefront::catalog_hydration_html($data);
ob_start();KTK_Storefront::output_font_preloads();$preloads=ob_get_clean();
echo json_encode(array('rendered'=>is_string($html),'rocketImagesEnabled'=>KTK_Storefront::catalog_native_lazyload(true),'fontEmitted'=>''!==KTK_Storefront::catalog_inline_font_html(),'embeddedPreload'=>str_contains($preloads,'id="ktk-catalog-oswald-preload"'),'externalPreload'=>str_contains($preloads,'/storefront-oswald-latin.woff2'),'requests'=>$GLOBALS['requests'],'transients'=>$GLOBALS['transients']),JSON_THROW_ON_ERROR);
