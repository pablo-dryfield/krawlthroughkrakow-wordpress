"""Server/browser photo parity, scope and atomic dependency recovery; no HTTP."""
from pathlib import Path
import hashlib,json,shutil,subprocess,tempfile,unittest

ROOT=Path(__file__).resolve().parents[2]
PLUGIN=ROOT/'staging/wp-content/plugins/ktk-storefront'
RECIPE=json.loads((ROOT/'tools/fixtures/product-responsive-32.json').read_bytes())
MANIFEST=json.loads((PLUGIN/'includes/product-responsive-32.json').read_bytes())

class ResponsiveTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.parent=Path(tempfile.gettempdir()).resolve()
        cls.owned=Path(tempfile.mkdtemp(prefix='ktk-responsive-',dir=cls.parent)).resolve()
        names=['includes/'+n for n in ['class-ktk-storefront-public-content.php','class-ktk-storefront-product-responsive.php','product-responsive-32.json']]
        names+=['assets/'+n for n in MANIFEST['files']]
        for name in names:
            target=cls.owned/name;target.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(PLUGIN/name,target)
        cls.php=cls.owned/'case.php'
        cls.php.write_text(r'''<?php
define('ABSPATH',__DIR__);$c=json_decode(stream_get_contents(STDIN),true);define('KTK_STOREFRONT_URL',$c['plugin']);
$_SERVER=array('HTTP_HOST'=>$c['host'],'REQUEST_URI'=>$c['uri'],'REQUEST_METHOD'=>$c['method']);
function home_url($p){return $GLOBALS['c']['home'];}function site_url($p){return $GLOBALS['c']['site'];}
function get_query_var($n){return $GLOBALS['c']['path'];}function is_admin(){return $GLOBALS['c']['admin'];}function is_user_logged_in(){return $GLOBALS['c']['logged'];}
function esc_attr($s){return htmlspecialchars($s,ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8');}
class KTK_Storefront{static function public_html_enabled(){return $GLOBALS['c']['enabled'];}}
require __DIR__.'/includes/class-ktk-storefront-public-content.php';
$config=KTK_Storefront_Public_Content::responsive_gallery_configuration();$rows=array();
$method=new ReflectionMethod('KTK_Storefront_Public_Content','image_attributes');
foreach($c['urls']as$url){
 $row=array('attrs'=>$method->invoke(null,array('id'=>32),$url,$c['plugin'].'assets/'));
 $img='<img src="'.$url.'" alt="Same photo"'.$row['attrs'].'>';
 $row['image']=$img;$row['picture']=KTK_Storefront_Public_Content::avif_gallery_picture($img,array('id'=>32),$url,$c['plugin'].'assets/');
 if(null!==$config){foreach(array('stage','thumbnail')as$role){$row[$role]=KTK_Storefront_Product_Responsive::attributes(32,$url,$role,$c['plugin'].'assets/');}
 $row['otherProduct']=KTK_Storefront_Product_Responsive::attributes(28,$url,'stage',$c['plugin'].'assets/');}
 $rows[$url]=$row;
}
echo json_encode(array('config'=>$config,'rows'=>$rows),JSON_THROW_ON_ERROR);
''',encoding='utf-8')

    @classmethod
    def tearDownClass(cls):
        assert cls.owned.parent==cls.parent and cls.owned.name.startswith('ktk-responsive-')
        shutil.rmtree(cls.owned)

    def case(self,context=None,damage=None):
        config={'home':'https://krawlthroughkrakow.com/staging/','site':'https://krawlthroughkrakow.com/staging/','plugin':'https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/','path':'nye-pub-crawl-32','host':'krawlthroughkrakow.com','uri':'/staging/store2/nye-pub-crawl-32/','method':'GET','admin':False,'logged':False,'enabled':True,'urls':list(MANIFEST['images']),**(context or {})}
        file=self.owned/damage[0]if damage else None;before=file.read_bytes()if file else None
        try:
            if file:
                if damage[1]is None:file.unlink()
                else:file.write_bytes(damage[1])
            return json.loads(subprocess.check_output(['php',str(self.php)],input=json.dumps(config),text=True))
        finally:
            if file:file.write_bytes(before)

    def test_exact_assets_quality_and_original_fallback_policy(self):
        self.assertEqual(len(MANIFEST['files']),128)
        for url,image in RECIPE['images'].items():
            actual=MANIFEST['images'][url]
            self.assertEqual(actual['avifStage'],image['variants']['avifVariants'][-1]['bytes']<image['originalBytes'])
            for kind,variants in image['variants'].items():
                for v in variants:
                    raw=(PLUGIN/'assets'/v['path']).read_bytes()
                    self.assertEqual(raw,(PLUGIN/'frontend/public'/v['path']).read_bytes())
                    self.assertEqual(len(raw),v['bytes']);self.assertEqual(hashlib.sha256(raw).hexdigest(),v['sha256'])
                    self.assertLessEqual(v['width'],image['width'])
                    self.assertTrue(v['encodingMode']=='lossless' or v['PSNRdB']>=35)
                    if kind=='originalVariants':self.assertLess(v['bytes'],image['originalBytes'])

    def test_server_browser_parity_for_every_photo_and_role(self):
        current=self.case();self.assertIsNotNone(current['config']);self.assertNotIn('files',current['config'])
        js="""import{responsiveProductMedia}from'./staging/wp-content/plugins/ktk-storefront/frontend/src/responsive-product-media.js';let s='';for await(const c of process.stdin)s+=c;const m=JSON.parse(s);const b='https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/assets/';console.log(JSON.stringify(Object.fromEntries(Object.keys(m.images).map(u=>[u,Object.fromEntries(['stage','thumbnail'].map(r=>[r,responsiveProductMedia('32',u,r,b,m)]))]))));"""
        browser=json.loads(subprocess.check_output(['node','--input-type=module','-e',js],cwd=ROOT,input=json.dumps(current['config']),text=True))
        for url,row in current['rows'].items():
            self.assertIsNone(row['otherProduct'])
            for role in ['stage','thumbnail']:
                expected=browser[url][role];actual=dict(row[role]);source=actual.pop('source',None)
                self.assertEqual(actual,expected['image']);self.assertEqual(source,expected['source'])
            self.assertIn('srcset=',row['attrs']);self.assertIn(url,row['attrs'])
            if MANIFEST['images'][url]['avifStage']:
                self.assertTrue(row['picture'].startswith('<picture'));self.assertIn('object-fit:cover',row['picture'])
            else:self.assertEqual(row['picture'],row['image'])

    def test_unrelated_and_protected_contexts_remain_original(self):
        for context in [{'home':'https://krawlthroughkrakow.com/'},{'site':'https://krawlthroughkrakow.com/'},{'plugin':'https://krawlthroughkrakow.com/wp-content/plugins/ktk-storefront/'},{'path':'pub-crawl-28'},{'path':'cart'},{'uri':'/store2/nye-pub-crawl-32/'},{'host':'example.com'},{'method':'POST'},{'logged':True},{'admin':True},{'enabled':False}]:
            with self.subTest(context=context):
                result=self.case(context);self.assertIsNone(result['config'])
                for row in result['rows'].values():self.assertEqual(row['picture'],row['image']);self.assertEqual(row['attrs'],' width="1200" height="750"')
        for context in [{'method':'HEAD'},{'uri':'/staging/store2/nye-pub-crawl-32/?utm_source=ktk'}]:self.assertIsNotNone(self.case(context)['config'])

    def test_unknown_updated_photo_retains_original(self):
        url=next(iter(MANIFEST['images']))+'?changed=1';row=self.case({'urls':[url]})['rows'][url]
        self.assertEqual(row['attrs'],' width="1200" height="750"');self.assertEqual(row['picture'],row['image']);self.assertIsNone(row['stage'])

    def test_missing_or_changed_dependency_falls_back_atomically(self):
        last='assets/'+next(reversed(MANIFEST['files']))
        for damage in [('includes/class-ktk-storefront-product-responsive.php',None),('includes/class-ktk-storefront-product-responsive.php',b'<?php throw new Exception("must never execute");'),('includes/product-responsive-32.json',None),('includes/product-responsive-32.json',b'{}'),(last,None),(last,b'changed')]:
            with self.subTest(file=damage[0],missing=damage[1]is None):
                result=self.case(damage=damage);self.assertIsNone(result['config'])
                for row in result['rows'].values():self.assertEqual(row['picture'],row['image']);self.assertEqual(row['attrs'],' width="1200" height="750"')

if __name__=='__main__':unittest.main()
