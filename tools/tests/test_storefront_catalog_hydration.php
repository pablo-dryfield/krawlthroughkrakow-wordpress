<?php
/** Source-bound initial presentation only: no network or database writes. */
require __DIR__ . '/storefront-public-stubs.php';
define('KTK_STOREFRONT_URL', 'https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/');
$_SERVER['REQUEST_METHOD'] = 'GET'; $_SERVER['QUERY_STRING'] = ''; $_SERVER['REQUEST_URI'] = '/staging/store2/';
$checks = 0;
function hydration_check($condition, $name) { $GLOBALS['checks']++; if (!$condition) throw new RuntimeException($name); }
$product = array('id'=>28, 'slug'=>'pub-crawl-28', 'name'=>'Pub Crawl', 'productType'=>array('name'=>'Main Activities'), 'price'=>array('amount'=>120,'currency'=>'PLN'), 'imageUrl'=>'https://example.test/cover.jpg');
$data = array('kind'=>'catalog','products'=>array($product));
$before = array($GLOBALS['requests'], $GLOBALS['transients']);
$html = KTK_Storefront::catalog_hydration_html($data);
hydration_check(is_string($html) && str_contains($html, '<main class="ktk-catalog-page">'), 'Source-bound catalogue is available');
hydration_check(false === KTK_Storefront::catalog_native_lazyload(true), 'Exact source-bound catalogue retains its native image hints');
hydration_check(false === KTK_Storefront::catalog_native_lazyload(false), 'Existing false filter stays false');
$font_html=KTK_Storefront::catalog_inline_font_html();
hydration_check(substr_count($font_html,'<style')===1 && str_contains($font_html,'id="ktk-catalog-oswald"'), 'One source-bound font style');
hydration_check(preg_match('~data:font/woff2;base64,([A-Za-z0-9+/=]+)\)~',$font_html,$font_match)===1 && hash('sha256',base64_decode($font_match[1],true))==='571f3457dab507b6f2ce5394d593ca015251b69fea81ab7a546bd2368e9fc3ed', 'Exact same licensed font bytes, no glyph conversion');
hydration_check(str_contains($font_html,KTK_STOREFRONT_URL.'assets/storefront-oswald-latin.woff2'), 'Original external font remains as fallback');
ob_start();KTK_Storefront::output_font_preloads();$preloads=ob_get_clean();
hydration_check(substr_count($preloads,'rel="preload"')===2 && str_contains($preloads,'id="ktk-catalog-oswald-preload"') && !str_contains($preloads,'/storefront-oswald-latin.woff2'),'Preload the embedded font instead of its redundant external URL');
hydration_check(preg_match('~href="data:font/woff2;base64,([A-Za-z0-9+/=]+)"~',$preloads,$preload_match)===1 && $preload_match[1]===$font_match[1],'Early preload and later declaration use identical font bytes');
ob_start();KTK_Storefront::output_catalog_font();$font_echo=ob_get_clean();hydration_check($font_echo===$font_html,'Font output uses the verified declaration');
hydration_check(substr_count($html, '<h1') === 1 && substr_count($html, 'class="ktk-product-card"') === 1, 'One heading and one card per product');
hydration_check(str_contains($html, 'PLN' . "\xC2\xA0" . '120.00') && str_contains($html, '/staging/store2/pub-crawl-28/'), 'Exact public price and clean product links');
hydration_check(str_contains($html, 'data-no-lazy="1"') && !str_contains($html, '<script') && !str_contains($html, '<form'), 'Image identity survives lazy rewriting; no executable or booking markup added');
$attack = $data; $attack['products'][0]['name'] = '</a><script>alert(1)</script>'; $attack['products'][0]['productType']['name'] = '" onerror="alert(1)';
$safe = KTK_Storefront::catalog_hydration_html($attack);
hydration_check(is_string($safe) && !str_contains($safe, '<script') && str_contains($safe, '&lt;script&gt;'), 'Public text remains escaped');
$doc = new DOMDocument(); @$doc->loadHTML($safe); $xpath = new DOMXPath($doc);
hydration_check($xpath->query('//*[@onerror]')->length === 0, 'Attribute payload cannot create an event handler');
foreach (array('HEAD','POST','PUT','DELETE') as $method) { $_SERVER['REQUEST_METHOD']=$method; hydration_check(('HEAD' === $method) === is_string(KTK_Storefront::catalog_hydration_html($data)), 'Only GET and HEAD'); }
$_SERVER['REQUEST_METHOD']='GET';
foreach (array('cart','checkout','orders/example','pub-crawl-28') as $path) { $GLOBALS['query']['ktk_storefront_path']=$path; hydration_check(null === KTK_Storefront::catalog_hydration_html($data), 'No product/transaction rendering'); hydration_check(true === KTK_Storefront::catalog_native_lazyload(true), 'Product/private image handling unchanged'); hydration_check('' === KTK_Storefront::catalog_inline_font_html(), 'Product/private font delivery unchanged'); }
$GLOBALS['query']['ktk_storefront_path']='';
foreach (array('/store2/','/staging/store2/pub-crawl-28/','/staging/store/','/staging/unknown/') as $uri) { $_SERVER['REQUEST_URI']=$uri; hydration_check(null === KTK_Storefront::catalog_hydration_html($data), 'Exact catalogue request path required'); }
$_SERVER['REQUEST_URI']='/staging/store2/';
foreach (array('shared=test','utm_source=test','#/cart') as $query_string) { $_SERVER['QUERY_STRING']=$query_string; hydration_check(null === KTK_Storefront::catalog_hydration_html($data), 'Query routes keep native app'); } $_SERVER['QUERY_STRING']='';
foreach (array('https://krawlthroughkrakow.com/','https://foreign.test/staging/') as $home) { $GLOBALS['home']=$GLOBALS['site']=$home; hydration_check(null === KTK_Storefront::catalog_hydration_html($data), 'No production or foreign renderer'); hydration_check(true === KTK_Storefront::catalog_native_lazyload(true), 'Production/foreign image handling unchanged'); hydration_check('' === KTK_Storefront::catalog_inline_font_html(), 'Production/foreign font delivery unchanged'); }
$GLOBALS['home']=$GLOBALS['site']='https://krawlthroughkrakow.com/staging/';
foreach (array(null, array('kind'=>'product','products'=>array($product)), array('kind'=>'catalog','products'=>array()), array('kind'=>'catalog','products'=>array_fill(0,201,$product))) as $invalid) hydration_check(null === KTK_Storefront::catalog_hydration_html($invalid), 'Unknown data shape excluded');
foreach (array(null, 'bad', array('id'=>'28'), array('id'=>0), array('slug'=>'../checkout'), array('name'=>''), array('price'=>array('amount'=>-1,'currency'=>'PLN')), array('price'=>array('amount'=>120,'currency'=>'EUR')), array('imageUrl'=>'javascript:alert(1)'), array('imageUrl'=>'https://user:pass@example.test/a.jpg'), array('imageUrl'=>''), array('productType'=>null)) as $change) {
    $invalid=$data; $invalid['products'][0]=is_array($change) ? array_replace($product,$change) : $change;
    hydration_check(null === KTK_Storefront::catalog_hydration_html($invalid), 'Invalid public fields fall back safely');
}
$duplicate=$data; $duplicate['products'][]=$product; hydration_check(null === KTK_Storefront::catalog_hydration_html($duplicate), 'Duplicate identity excluded');
$fallback=$data; $fallback['products'][0]['name']='Not a featured experience';
hydration_check(is_string(KTK_Storefront::catalog_hydration_html($fallback)), 'Non-featured catalogue retains first-product fallback');
hydration_check($before === array($GLOBALS['requests'], $GLOBALS['transients']), 'No HTTP, transient or state mutation');
echo "Catalogue hydration boundaries: $checks/$checks passed\n";
