<?php
/** Responsive AVIF first-photo hint: same native candidates, no request, storage or UI changes. */
require __DIR__ . '/storefront-public-stubs.php';
if ( in_array( '--no-processor', $argv, true ) ) {
    if ( KTK_Storefront_Public_Content::avif_hero_preload(array('id'=>28,'slug'=>'pub-crawl-28')) !== '' ) { throw new RuntimeException('Missing HTML parser must skip the hint'); }
    echo "Product AVIF preload without HTML parser: 1/1 passed\n"; exit;
}
require __DIR__ . '/storefront-style-processor-stub.php';
define('KTK_STOREFRONT_URL','https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/');
$GLOBALS['query']['ktk_storefront_path']='pub-crawl-28';
$_SERVER=array('REQUEST_METHOD'=>'GET','HTTP_HOST'=>'krawlthroughkrakow.com','REQUEST_URI'=>'/staging/store2/pub-crawl-28/');
$manifest=json_decode(file_get_contents(dirname(__DIR__,2).'/staging/wp-content/plugins/ktk-storefront/includes/product-avif-images.json'),true,512,JSON_THROW_ON_ERROR);
$url=array_key_first($manifest['images']);$base=KTK_STOREFRONT_URL.'assets/';
$product=array('id'=>28,'slug'=>'pub-crawl-28','name'=>'Pub Crawl','imageUrl'=>$url,'images'=>array(array('url'=>$url)),'config'=>array('content'=>array()));
$checks=0;function hint_check($yes,$label){$GLOBALS['checks']++;if(!$yes)throw new RuntimeException($label);}
$before=array($GLOBALS['requests'],$GLOBALS['transients']);
foreach(array(28,'28')as$id){
 $product['id']=$id;$html=KTK_Storefront_Public_Content::avif_hero_preload($product,$base);$tag=new WP_HTML_Tag_Processor($html);hint_check($tag->next_tag('LINK'),'One actual preload link is emitted');
 foreach(array('id'=>'ktk-product-avif-preload','type'=>'image/avif','rel'=>'preload','as'=>'image','fetchpriority'=>'high','imagesizes'=>$manifest['sizes']['stage'])as$name=>$value)hint_check($tag->get_attribute($name)===$value,'Exact hint attribute '.$name);
 $expected=array();foreach($manifest['images'][$url]['variants']as$v)$expected[]=$base.$v['path'].' '.$v['width'].'w';
 hint_check($tag->get_attribute('imagesrcset')===implode(', ',$expected),'The same ordered native first-photo candidates and original fallback remain');
 hint_check($tag->get_attribute('href')===null,'No incorrect-size fallback request is introduced');hint_check(!$tag->next_tag('LINK'),'There is only one preload');
}
$product['id']=28;
hint_check(KTK_Storefront_Public_Content::avif_hero_preload($product)===$html,'The existing configured default asset base is retained');
foreach(array(null,false,array(),'https://example.test/no-trailing-slash','javascript:alert(1)/','https://user:pass@example.test/assets/','https://example.test/a,b/','https://example.test/assets/?query=1')as$invalid){
 hint_check(KTK_Storefront_Public_Content::avif_hero_preload($product,$invalid)==='','Malformed asset base cannot produce a hint');
}
foreach(array(null,array(),array('id'=>32,'slug'=>'nye-pub-crawl-32'),array('id'=>'028','slug'=>'pub-crawl-28'),array('id'=>28,'slug'=>'other-product'))as$other)hint_check(KTK_Storefront_Public_Content::avif_hero_preload($other,$base)==='','Other or malformed products retain no hint');
hint_check($before===array($GLOBALS['requests'],$GLOBALS['transients']),'No API or storage activity');
echo 'Product AVIF preload: '.$checks.'/'.$checks." passed\n";
