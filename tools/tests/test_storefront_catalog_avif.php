<?php
/** Real staging Store caller/configuration; no network, orders or database. */
define('KTK_STOREFRONT_URL','https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/');
define('KTK_STOREFRONT_DIR',dirname(__DIR__,2).'/staging/wp-content/plugins/ktk-storefront/');
define('KTK_STOREFRONT_VERSION','synthetic-fixture');
require __DIR__.'/storefront-public-stubs.php';
function is_admin(){return $GLOBALS['admin']??false;}function is_user_logged_in(){return $GLOBALS['logged']??false;}
function rest_url($path=''){return home_url('/wp-json/').$path;}function esc_url_raw($v){return $v;}function wp_json_encode($v){return json_encode($v,JSON_THROW_ON_ERROR);}
function wp_enqueue_script(...$args){$GLOBALS['scripts'][]=$args;}function wp_enqueue_style(...$args){$GLOBALS['styles'][]=$args;}function wp_add_inline_script(...$args){$GLOBALS['inline'][]=$args;}
$_SERVER=['REQUEST_METHOD'=>'GET','HTTP_HOST'=>'krawlthroughkrakow.com','REQUEST_URI'=>'/staging/store2/','QUERY_STRING'=>''];$_GET=[];$_COOKIE=[];
$checks=0;function avif_check($yes,$label){$GLOBALS['checks']++;if(!$yes){throw new RuntimeException($label);}}
$product=['id'=>29,'slug'=>'synthetic-product-29','name'=>'Synthetic card','imageUrl'=>'https://media.krawlthroughkrakow.com/products/29/01-521c9f7a1ae6.jpg','productType'=>['name'=>'Synthetic type']];
$base=KTK_STOREFRONT_URL.'assets/';$url=$product['imageUrl'];
$image='<img src="'.$url.'" srcset="'.$base.'catalog-images/product-29-384-902b1cc407ae.jpg 384w, '.$url.' 1000w" sizes="(max-width: 620px) calc(100vw - 48px), 444px" width="1000" height="1500" alt="Synthetic card experience in Krakow" loading="lazy" decoding="async" data-no-lazy="1">';
$configuration=is_callable(['KTK_Storefront_Public_Content','catalog_avif_configuration'])?KTK_Storefront_Public_Content::catalog_avif_configuration():null;
$picture=is_callable(['KTK_Storefront_Public_Content','catalog_avif_picture'])?KTK_Storefront_Public_Content::catalog_avif_picture($image,$product,$url,$base):$image;
$media=(new ReflectionMethod('KTK_Storefront_Catalog_View','media'))->invoke(null,$product,2,$base);
KTK_Storefront::enqueue_assets();$inline=$GLOBALS['inline'][0][1]??'';
if(in_array('--expect-disabled',$argv??[],true)){
 avif_check($configuration===null&&$picture===$image&&!str_contains($media,'<picture')&&!str_contains($inline,'publicCatalogMedia'),'Every original path survives an absent optional source/method');
 avif_check($GLOBALS['requests']===[]&&$GLOBALS['transients']===[],'Disabled path has no network/transient writes');echo "Original catalogue retained exactly\n";return;
}
avif_check(is_array($configuration)&&$configuration['version']===1&&count($configuration['images'])===2,'Complete two-photo configuration');
avif_check(str_starts_with($picture,'<picture style="display:contents"><source type="image/avif"')&&str_contains($picture,$image),'Original IMG remains byte-identical inside picture');
avif_check(substr_count($picture,'<source ')===1&&!preg_match('/<source[^>]+\.jpe?g(?:\s|,|\")/i',$picture),'AVIF source contains no JPEG candidate');
avif_check(str_contains($media,'<picture')&&str_contains($media,'<span>Synthetic type</span>')&&str_contains($media,'aria-label="Synthetic card"'),'Actual server media caller retains labels/type/anchor');
avif_check(str_contains($inline,'"publicCatalogMedia":'.json_encode($configuration,JSON_THROW_ON_ERROR)),'Actual enqueue supplies the same validated configuration');
avif_check(($GLOBALS['scripts'][0][3]??null)==='d91dfcc28859'&&($GLOBALS['styles'][0][3]??null)==='8ba96a4e70fe','Reviewed generated client/CSS bindings');
$state=[$_SERVER,$_GET,$_COOKIE,$GLOBALS['query'],$GLOBALS['home'],$GLOBALS['site']];
foreach($configuration['images']as$source=>$record){
 foreach([$record['productId'],(string)$record['productId']]as$id){$p=$product;$p['id']=$id;$html='<img src="'.$source.'" sizes="100vw">';$out=KTK_Storefront_Public_Content::catalog_avif_picture($html,$p,$source,$base);avif_check(str_contains($out,$html)&&str_contains($out,'image/avif'),'Both current identity forms retain original IMG');}
 avif_check(count($record['variants'])===($record['productId']===29?3:4),'All original-size alternatives are ready together');
}
$server=$_SERVER;
foreach([['REQUEST_METHOD','HEAD'],['REQUEST_URI','/staging/store2']]as[$k,$v]){$_SERVER=array_merge($server,[$k=>$v]);avif_check(KTK_Storefront_Public_Content::catalog_avif_configuration()===$configuration,'Known HEAD/slash variant');}$_SERVER=$server;
foreach([['REQUEST_METHOD','POST'],['HTTP_HOST','foreign.invalid'],['REQUEST_URI','/staging/store2/cart/'],['REQUEST_URI','/staging/store2/?preview=1'],['QUERY_STRING','0'],['HTTP_COOKIE','0'],['HTTP_AUTHORIZATION','0'],['REDIRECT_HTTP_AUTHORIZATION','0'],['HTTP_X_WP_NONCE','0'],['HTTP_ORIGIN','0']]as[$k,$v]){
 $_SERVER=array_merge($server,[$k=>$v]);avif_check(KTK_Storefront_Public_Content::catalog_avif_configuration()===null,'Private request retains original source');avif_check(KTK_Storefront_Public_Content::catalog_avif_picture($image,$product,$url,$base)===$image,'Private picture remains exact');$_SERVER=$server;
}
foreach(['pub-crawl-28','cart','checkout','payment','api']as$path){$GLOBALS['query']['ktk_storefront_path']=$path;avif_check(KTK_Storefront_Public_Content::catalog_avif_configuration()===null,'Non-catalogue path retains original');}$GLOBALS['query']=$state[3];
foreach(['home','site']as$key){$old=$GLOBALS[$key];$GLOBALS[$key]='https://krawlthroughkrakow.com/';avif_check(KTK_Storefront_Public_Content::catalog_avif_configuration()===null,'Production retains original');$GLOBALS[$key]=$old;}
foreach(['admin','logged']as$key){$GLOBALS[$key]=true;avif_check(KTK_Storefront_Public_Content::catalog_avif_configuration()===null,'Signed-in/admin retains original');$GLOBALS[$key]=false;}
$_GET=['preview'=>'1'];avif_check(KTK_Storefront_Public_Content::catalog_avif_configuration()===null,'Query input retains original');$_GET=[];$_COOKIE=['_ga'=>'synthetic'];avif_check(KTK_Storefront_Public_Content::catalog_avif_configuration()===null,'Cookie request retains original');$_COOKIE=[];
foreach([[$product,$url,$base.'?changed=1'],[$product,$url.'?changed=1',$base],[array_merge($product,['id'=>28]),$url,$base]]as[$p,$source,$asset]){avif_check(KTK_Storefront_Public_Content::catalog_avif_picture($image,$p,$source,$asset)===$image,'Unknown original/base/identity remains exact');}
avif_check($state===[$_SERVER,$_GET,$_COOKIE,$GLOBALS['query'],$GLOBALS['home'],$GLOBALS['site']],'Request inputs remain exact');avif_check($GLOBALS['requests']===[]&&$GLOBALS['transients']===[],'No network or transient write');
echo 'Catalogue AVIF '.$checks.'/'.$checks." passed\n";
