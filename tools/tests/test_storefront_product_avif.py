"""Optional-image dependency and fallback contracts; no network or PHP server."""
from pathlib import Path
import hashlib,json,shutil,struct,subprocess,tempfile,unittest
ROOT=Path(__file__).resolve().parents[2]
PLUGIN=ROOT/'staging/wp-content/plugins/ktk-storefront'
RECIPE=json.loads((ROOT/'tools/fixtures/product-avif-images.json').read_text(encoding='utf-8'))
RUNTIME=json.loads((PLUGIN/'includes/product-avif-images.json').read_text(encoding='utf-8'))
FILES={v['path']:v for image in RECIPE['images'].values()for v in image['variants']}

class AVIFTests(unittest.TestCase):
    def test_exact_smaller_assets_and_original_scope(self):
        original=json.loads((ROOT/'tools/fixtures/product-image-sizes.json').read_text(encoding='utf-8'))
        self.assertEqual(list(RECIPE['images']),list(original['images'])[:6]);self.assertEqual(len(FILES),24)
        for url,image in RECIPE['images'].items():
            old=original['images'][url]
            self.assertEqual([v['width']for v in image['variants']],[360,720,1080,old['width']])
            self.assertEqual(RUNTIME['images'][url],{'width':old['width'],'height':old['height'],'variants':[{'path':v['path'],'width':v['width']}for v in image['variants']]})
            for v in image['variants']:
                raw=(PLUGIN/'assets'/v['path']).read_bytes()
                self.assertEqual(raw,(PLUGIN/'frontend/public'/v['path']).read_bytes());self.assertEqual(len(raw),v['bytes']);self.assertEqual(hashlib.sha256(raw).hexdigest(),v['sha256']);self.assertLess(len(raw),v['sourceBytes'])
                self.assertEqual(raw[4:8],b'ftyp');at=raw.index(b'ispe');self.assertEqual(struct.unpack('>II',raw[at+8:at+16]),(v['width'],v['height']))

    def php_case(self,context=None,damage=None):
        parent=Path(tempfile.gettempdir()).resolve();owned=Path(tempfile.mkdtemp(prefix='ktk-avif-',dir=parent)).resolve()
        try:
            for name in ['class-ktk-storefront-public-content.php','class-ktk-storefront-product-avif.php','product-avif-images.json']:
                dest=owned/'includes'/name;dest.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(PLUGIN/'includes'/name,dest)
            for name in FILES:
                dest=owned/'assets'/name;dest.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(PLUGIN/'assets'/name,dest)
            if damage:
                file=owned/damage[0]
                if damage[1]is None:file.unlink()
                else:file.write_bytes(damage[1])
            config={'home':'https://krawlthroughkrakow.com/staging/','site':'https://krawlthroughkrakow.com/staging/','path':'pub-crawl-28','host':'krawlthroughkrakow.com','uri':'/staging/store2/pub-crawl-28/','method':'GET','admin':False,'logged':False,**(context or {})}
            php='''<?php
define('ABSPATH',__DIR__);$c=json_decode(stream_get_contents(STDIN),true);$_SERVER=array('HTTP_HOST'=>$c['host'],'REQUEST_URI'=>$c['uri'],'REQUEST_METHOD'=>$c['method']);
function get_query_var($n){return $GLOBALS['c']['path'];}function is_admin(){return $GLOBALS['c']['admin'];}function is_user_logged_in(){return $GLOBALS['c']['logged'];}function esc_attr($s){return htmlspecialchars($s,ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8');}
class KTK_Storefront{static function public_html_enabled(){return $GLOBALS['c']['home']==='https://krawlthroughkrakow.com/staging/'&&$GLOBALS['c']['site']==='https://krawlthroughkrakow.com/staging/';}}
require __DIR__.'/includes/class-ktk-storefront-public-content.php';$url='__URL__';$img='<img src="'.$url.'" alt="Same photo" width="1440" height="960">';$base='https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/assets/';
$ready=KTK_Storefront_Public_Content::avif_gallery_ready();$wrapped=KTK_Storefront_Public_Content::avif_gallery_picture($img,array('id'=>28),$url,$base);$other=KTK_Storefront_Public_Content::avif_gallery_picture($img,array('id'=>29),$url,$base);echo json_encode(array('ready'=>$ready,'original'=>$img,'picture'=>$wrapped,'other'=>$other),JSON_THROW_ON_ERROR);
'''.replace('__URL__',next(iter(RECIPE['images'])))
            file=owned/'case.php';file.write_text(php,encoding='utf-8')
            result=subprocess.run(['php',str(file)],input=json.dumps(config),text=True,capture_output=True,check=True)
            return json.loads(result.stdout)
        finally:
            self.assertEqual(owned.parent,parent);self.assertTrue(owned.name.startswith('ktk-avif-'));shutil.rmtree(owned)

    def test_complete_source_bound_cohort_wraps_only_known_product(self):
        d=self.php_case();self.assertTrue(d['ready']);self.assertTrue(d['picture'].startswith('<picture style="display:contents"><source type="image/avif"'));self.assertIn('object-fit:cover',d['picture']);self.assertEqual(d['other'],d['original'])

    def test_utility_production_auth_and_other_method_contexts_remain_exact(self):
        for context in [{'path':'cart'},{'path':'nye-pub-crawl-32'},{'home':'https://krawlthroughkrakow.com/'},{'site':'https://krawlthroughkrakow.com/'},{'uri':'/store2/pub-crawl-28/'},{'host':'example.com'},{'method':'POST'},{'logged':True},{'admin':True}]:
            with self.subTest(context=context):
                d=self.php_case(context);self.assertFalse(d['ready']);self.assertEqual(d['picture'],d['original'])

    def test_missing_or_changed_dependency_falls_back_atomically(self):
        last='assets/'+next(reversed(FILES))
        for damage in [('includes/class-ktk-storefront-product-avif.php',None),('includes/class-ktk-storefront-product-avif.php',b'<?php throw new Exception("must never execute");'),('includes/product-avif-images.json',None),('includes/product-avif-images.json',b'{}'),(last,None),(last,b'changed')]:
            with self.subTest(damage=damage[0]):
                d=self.php_case(damage=damage);self.assertFalse(d['ready']);self.assertEqual(d['picture'],d['original'])

if __name__=='__main__':unittest.main()
