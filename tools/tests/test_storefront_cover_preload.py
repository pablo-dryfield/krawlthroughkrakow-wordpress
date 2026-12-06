"""Exact picture/preload selection and recovery; isolated PHP files, no HTTP."""
from pathlib import Path
from html.parser import HTMLParser
import base64,json,shutil,subprocess,tempfile,unittest

ROOT=Path(__file__).resolve().parents[2]
PREFIX='staging/wp-content/plugins/ktk-storefront/'
class Tags(HTMLParser):
    def __init__(self,text):
        super().__init__(convert_charrefs=True);self.tags=[];self.feed(text)
    def handle_starttag(self,tag,attrs):self.tags.append((tag,dict(attrs),self.get_starttag_text()))

class CoverPreloadTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.parent=Path(tempfile.gettempdir()).resolve();cls.owned=Path(tempfile.mkdtemp(prefix='ktk-cover-preload-',dir=cls.parent)).resolve()
        cls.addClassCleanup(cls.cleanup)
        names=['tools/catalog-style-inputs.json','tools/tests/storefront-public-stubs.php','tools/tests/storefront-style-processor-stub.php','tools/tests/fixtures/product-theme-styles.json']
        names += [PREFIX+'includes/'+n for n in ['class-ktk-storefront.php','class-ktk-storefront-public-content.php','class-ktk-storefront-catalog-view.php','class-ktk-storefront-product-responsive.php','product-responsive-32.json','product-content-fallbacks.json','catalog-image-sizes.json','catalog-view-manifest.php','catalog-view-template.php','catalog-card-template.php','catalog-feature-template.php','catalog-font-template.php','catalog-initial-styles-template.php']]
        names += [PREFIX+'assets/'+n for n in ['storefront.js','storefront.css','storefront-oswald-latin.woff2','storefront-oswald-latin-ext.woff2','storefront-oswald-core.woff2','storefront-montserrat-latin.woff2','storefront-montserrat-latin-ext.woff2','storefront-montserrat-polish.woff2']]
        cls.manifest=json.loads((ROOT/PREFIX/'includes/product-responsive-32.json').read_bytes())
        names += [PREFIX+'assets/'+n for n in cls.manifest['files']]
        for name in names:
            target=cls.owned/name;target.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(ROOT/name,target)
        cls.php=cls.owned/'case.php';cls.php.write_text(r'''<?php
define('KTK_FIRST_PARTY_CONSENT',true);define('KTK_STOREFRONT_URL','https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/');define('KTK_STOREFRONT_DIR',__DIR__.'/staging/wp-content/plugins/ktk-storefront/');
require __DIR__.'/tools/tests/storefront-public-stubs.php';require __DIR__.'/tools/tests/storefront-style-processor-stub.php';
$c=json_decode(stream_get_contents(STDIN),true,512,JSON_THROW_ON_ERROR);
function is_admin(){return $GLOBALS['c']['admin']??false;}function is_user_logged_in(){return $GLOBALS['c']['logged']??false;}function ktk_consent_bundle_ready(){return $GLOBALS['c']['ready']??true;}function get_body_class(){return $GLOBALS['bodyClasses'];}
$GLOBALS['query']['ktk_storefront_path']='nye-pub-crawl-32';$_SERVER=array('REQUEST_METHOD'=>'GET','QUERY_STRING'=>'','REQUEST_URI'=>'/staging/store2/nye-pub-crawl-32/','HTTP_HOST'=>'krawlthroughkrakow.com');$_GET=array();$_COOKIE=array();
if(($c['mode']??'')==='font-data'){
 $GLOBALS['home']=$c['home']??'https://krawlthroughkrakow.com/staging/';$GLOBALS['site']=$c['site']??$GLOBALS['home'];$GLOBALS['query']['ktk_storefront_path']=$c['path']??'nye-pub-crawl-32';$_SERVER=array_merge($_SERVER,$c['server']??array());
 $method=new ReflectionMethod('KTK_Storefront_Catalog_View','product_font_data');echo json_encode(array('fonts'=>$method->invoke(null),'requests'=>$GLOBALS['requests'],'transients'=>$GLOBALS['transients']),JSON_THROW_ON_ERROR);exit;
}
if(($c['mode']??'')==='build'){
 $input=json_decode(file_get_contents(__DIR__.'/tools/catalog-style-inputs.json'),true);$GLOBALS['bodyClasses']=$input['bodyClasses'];$head='';foreach($input['styles']as$id=>$style)$head.='<style id="'.$id.'">'.$style['css'].'</style>';$head.=$input['stylesheetLink'];
 ob_start();KTK_Storefront::output_font_preloads();$head.=ob_get_clean();$head=KTK_Storefront_Catalog_View::product_initial_head($head);
 $head=preg_replace('~<style id="divi-dynamic-critical-inline-css">.*?</style>~s','',$head);$blocks=json_decode(file_get_contents(__DIR__.'/tools/tests/fixtures/product-theme-styles.json'),true)['blocks'];foreach($blocks as$b)$head.=$b['block'];
 $head.='<style id="ktk-product-consent-font-reuse" data-no-minify="1" data-no-optimize="1" nowprocket>#ktk-consent{font-family:Montserrat,Arial,sans-serif}</style>';
 $m=json_decode(file_get_contents(KTK_STOREFRONT_DIR.'includes/product-responsive-32.json'),true);$url=array_key_first($m['images']);$method=new ReflectionMethod('KTK_Storefront_Public_Content','image_attributes');$img='<img src="'.$url.'" alt="Unchanged cover"'.$method->invoke(null,array('id'=>32),$url,KTK_STOREFRONT_URL.'assets/').'>';$picture=KTK_Storefront_Public_Content::avif_gallery_picture($img,array('id'=>32),$url,KTK_STOREFRONT_URL.'assets/');
 $body='<body><div id="ktk-storefront-public-content"><div class="ktk-gallery__stage">'.$picture.'</div></div><div id="ktk-storefront-root"></div><form><label>Existing label<input name="name"></label><button>Existing action</button></form><script>window.__unchanged=1;</script></body>';
 echo json_encode(array('head'=>$head,'body'=>$body,'blocks'=>array_column($blocks,'block'),'cover'=>$url),JSON_THROW_ON_ERROR);exit;
}
$GLOBALS['home']=$c['home']??'https://krawlthroughkrakow.com/staging/';$GLOBALS['site']=$c['site']??$GLOBALS['home'];$GLOBALS['query']['ktk_storefront_path']=$c['path']??'nye-pub-crawl-32';
$_SERVER=array_merge($_SERVER,$c['server']??array());$_GET=$c['get']??array();$_COOKIE=$c['cookies']??array();$html=$c['html'];
$out=($c['pipeline']??false)?KTK_Storefront::performance_head_html($html):KTK_Storefront_Catalog_View::product_cover_preload_head($html);
echo json_encode(array('html'=>$out,'requests'=>$GLOBALS['requests'],'transients'=>$GLOBALS['transients']),JSON_THROW_ON_ERROR);
''',encoding='utf-8')
        cls.fixture=json.loads(subprocess.check_output(['php',str(cls.php)],input=b'{"mode":"build"}'))
        cls.original='<link rel="preload" data-rocket-preload as="image" href="'+cls.fixture['cover']+'" fetchpriority="high">'

    @classmethod
    def cleanup(cls):
        assert cls.owned.parent==cls.parent and cls.owned.name.startswith('ktk-cover-preload-')
        shutil.rmtree(cls.owned)

    viewport='<meta name="viewport" content="width=device-width, initial-scale=1">'

    def document(self,original=False):
        return '<!DOCTYPE html><html><head><meta charset="UTF-8">'+(self.original if original else '')+self.viewport+self.fixture['head']+'</head>'+self.fixture['body']+'</html>'

    def case(self,text=None,context=None,damage=None):
        file=self.owned/PREFIX/damage[0]if damage else None;before=file.read_bytes()if file else None
        try:
            if file:
                if damage[1]is None:file.unlink()
                else:file.write_bytes(damage[1])
            result=json.loads(subprocess.check_output(['php',str(self.php)],input=json.dumps({'html':self.document()if text is None else text,**(context or {})}).encode()))
            self.assertEqual(result['requests'],[]);self.assertEqual(result['transients'],[])
            return result['html']
        finally:
            if file:file.write_bytes(before)

    def test_exact_matching_source_and_early_charset_without_duplicate_download(self):
        for original in [False,True]:
            with self.subTest(originalPreload=original):
                before=self.document(original);after=self.case(before);self.assertNotEqual(before,after)
                tags=Tags(after).tags;preloads=[(a,raw)for t,a,raw in tags if t=='link'and a.get('id')=='ktk-nye-cover-preload'];self.assertEqual(len(preloads),1)
                a,raw=preloads[0];source=next(a for t,a,_ in tags if t=='source'and a.get('type')=='image/avif')
                self.assertEqual(a['imagesrcset'],source['srcset']);self.assertEqual(a['imagesizes'],source['sizes']);self.assertEqual(a['type'],'image/avif');self.assertEqual(a['as'],'image');self.assertEqual(a['fetchpriority'],'high')
                self.assertLess(after.index('<meta charset="UTF-8">'),1024);self.assertEqual(after.index(raw),after.index(self.viewport)+len(self.viewport));self.assertEqual(after.count(self.viewport),1)
                self.assertNotIn(self.original,after);self.assertEqual(after.replace(raw,''),before.replace(self.original,''));self.assertIn(self.fixture['body'],after)
                self.assertEqual(self.case(after),after)

    def test_existing_full_pipeline_is_atomic_and_idempotent(self):
        before=self.document(True);after=self.case(before,{'pipeline':True});self.assertIn('ktk-nye-cover-preload',after);self.assertIn(self.fixture['body'],after)
        for block in self.fixture['blocks']:self.assertNotIn(block,after)
        self.assertEqual(self.case(after,{'pipeline':True}),after)

    def test_public_head_and_get_both_use_the_same_source(self):
        expected=self.case()
        for server in [{'REQUEST_METHOD':'HEAD'},{'REQUEST_URI':'/staging/store2/nye-pub-crawl-32'}]:
            with self.subTest(server=server):self.assertEqual(self.case(context={'server':server}),expected)

    def test_other_and_protected_request_contexts_keep_every_byte(self):
        before=self.document(True)
        contexts=[{'home':'https://krawlthroughkrakow.com/'},{'site':'https://krawlthroughkrakow.com/'},{'path':'pub-crawl-28'},{'path':'cart'},{'admin':True},{'logged':True},{'ready':False},{'get':{'utm_source':'ktk'}},{'cookies':{'_fbp':'synthetic-existing-cookie'}},*({'server':s}for s in [{'REQUEST_METHOD':'POST'},{'HTTP_HOST':'example.test'},{'REQUEST_URI':'/store2/nye-pub-crawl-32/'},{'REQUEST_URI':'/staging/store2/nye-pub-crawl-32/?utm_source=ktk'},{'QUERY_STRING':'utm_source=ktk'},*({h:'synthetic-existing-value'}for h in ['HTTP_COOKIE','HTTP_AUTHORIZATION','REDIRECT_HTTP_AUTHORIZATION','HTTP_X_WP_NONCE','HTTP_ORIGIN'])])]
        for context in contexts:
            with self.subTest(context=context):self.assertEqual(self.case(before,context),before)

    def test_unknown_or_ambiguous_markup_keeps_the_complete_head(self):
        before=self.document(True);charset='<meta charset="UTF-8">';tags=Tags(before).tags;source=next(raw for t,a,raw in tags if t=='source');stage='<div class="ktk-gallery__stage">'
        variations=[before.replace(charset,''),before.replace(charset,charset+charset),before.replace(charset,'<!--'+charset+'-->'),before.replace(charset,'<meta charset="ISO-8859-1">'),before.replace(charset,'x'*1024+charset),before.replace(stage,'<div class="unknown-stage">'),before.replace(source,'<!--'+source+'-->'),before.replace(source,source+source),before.replace(self.original,self.original+self.original),before.replace(self.original,self.original.replace(' data-rocket-preload',' nonce="unknown" data-rocket-preload')),before.replace(self.viewport,''),before.replace(self.viewport,self.viewport+self.viewport),before.replace(self.viewport,'<!--'+self.viewport+'-->'),before.replace('width=device-width','width=980'),before.replace(self.viewport,'').replace('</body>',self.viewport+'</body>'),before.replace('</head>',''),before.replace('</body>',''),before.replace('id="ktk-storefront-public-content"','id="changed-root"'),before.replace('id="ktk-product-initial-css"','id="changed-css"'),before.replace('sizes="','sizes="changed-',1),'x'*2097153]
        for i,text in enumerate(variations):
            with self.subTest(variation=i):self.assertEqual(self.case(text),text)

    def test_missing_or_changed_sources_and_optional_assets_keep_the_head(self):
        last='assets/'+next(reversed(self.manifest['files']));before=self.document(True)
        damages=[('assets/storefront.js',None),('assets/storefront.css',b'changed'),('includes/class-ktk-storefront-public-content.php',b'<?php final class KTK_Storefront_Public_Content {}'),('includes/class-ktk-storefront-product-responsive.php',None),('includes/product-responsive-32.json',b'{}'),(last,None),(last,b'changed'),('assets/storefront-oswald-latin.woff2',b'changed')]
        for damage in damages:
            with self.subTest(file=damage[0],missing=damage[1]is None):self.assertEqual(self.case(before,damage=damage),before)

    def font_case(self,context=None,damage=None):
        path=self.owned/PREFIX/damage[0] if damage else None; before=path.read_bytes() if path else None
        try:
            if path:
                if damage[1] is None:path.unlink()
                else:path.write_bytes(damage[1])
            result=json.loads(subprocess.check_output(['php',str(self.php)],input=json.dumps({'mode':'font-data',**(context or {})}).encode()))
            self.assertEqual(result['requests'],[]);self.assertEqual(result['transients'],[])
            return result['fonts']
        finally:
            if path:path.write_bytes(before)

    def test_nye_preloads_the_complete_original_font_while_pub_crawl_keeps_inline_delivery(self):
        nye=self.font_case();pub=self.font_case({'path':'pub-crawl-28','server':{'REQUEST_URI':'/staging/store2/pub-crawl-28/'}})
        url='https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/assets/storefront-montserrat-latin.woff2'
        data='data:font/woff2;base64,'+base64.b64encode((self.owned/PREFIX/'assets/storefront-montserrat-latin.woff2').read_bytes()).decode()
        source='url('+url+') format("woff2")';inline='url('+data+') format("woff2"),'+source
        self.assertEqual(pub['inlineCSS'].count(inline),1);self.assertEqual(nye['inlineCSS'].count(source),1)
        self.assertNotIn(data,nye['inlineCSS']);self.assertTrue(nye['inlineCSS']==pub['inlineCSS'].replace(inline,source))
        self.assertEqual(nye['originalCSS'],pub['originalCSS']);self.assertEqual(nye['urls'],pub['urls'])
        for original,preload in pub['preloads'].items():
            self.assertTrue(nye['preloads'][original]==preload.replace(data,url))
        self.assertTrue(nye['style']==pub['style'].replace(inline,source))
        self.assertEqual(nye,self.font_case({'server':{'REQUEST_METHOD':'HEAD'}}))

    def test_full_font_delivery_keeps_original_request_and_source_recovery_guards(self):
        contexts=[{'home':'https://krawlthroughkrakow.com/'},{'site':'https://krawlthroughkrakow.com/'},{'path':'cart'},{'path':''},{'admin':True},{'logged':True},*({'server':s}for s in [{'REQUEST_METHOD':'POST'},{'REQUEST_URI':'/store2/nye-pub-crawl-32/'},{'QUERY_STRING':'utm_source=ktk'}])]
        for context in contexts:
            with self.subTest(context=context):self.assertIsNone(self.font_case(context))
        for damage in [('assets/storefront-montserrat-latin.woff2',None),('assets/storefront-montserrat-latin.woff2',b'changed'),('assets/storefront.css',b'changed')]:
            with self.subTest(damage=damage[0]):self.assertIsNone(self.font_case(damage=damage))

if __name__=='__main__':unittest.main()
