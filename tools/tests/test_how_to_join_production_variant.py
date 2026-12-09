"""How to Join environment rebasing preserves the current production form runtime."""
from pathlib import Path
import hashlib,importlib.util,json,shutil,subprocess,tempfile,unittest
ROOT=Path(__file__).resolve().parents[2]; ASSETS=ROOT/'staging/wp-content/mu-plugins/ktk-code-pages-assets'
spec=importlib.util.spec_from_file_location('howjoin_variant',ROOT/'tools/how-to-join-production-variant.py');variant=importlib.util.module_from_spec(spec);spec.loader.exec_module(variant)

def fixture():
    text=(ASSETS.parent/'ktk-code-pages.php').read_text(encoding='utf-8')
    for start,end in [('const KTK_HOW_TO_JOIN_FONT_MANIFEST_SHA256 = ','function ktk_pages_font_preload_html('),('/** How to Join only: run the unchanged owner navigation after its complete header. */','/** Slow first visits keep their visible fallback instead of moving text on font arrival. */')]:text=text[:text.index(start)]+text[text.index(end):]
    text=text.replace('ktk_pages_asset(ktk_pages_font_resilience_stylesheet($page))',"ktk_pages_asset('font-resilience.css')").replace("echo ktk_pages_how_to_join_navigation_body(ktk_pages_nye_bootstrap_body(ktk_pages_nojs_navigation_body(ktk_pages_static_body(), home_url('/')), $page), $page);","echo ktk_pages_nye_bootstrap_body(ktk_pages_nojs_navigation_body(ktk_pages_static_body(), home_url('/')), $page);")
    return text.encode(),(ASSETS/'runtime.js').read_bytes()+b'\n/* Existing different production form implementation remains exact. */'

class HowToJoinProductionVariantTests(unittest.TestCase):
    def test_exact_live_root_inverse_and_runtime_binding(self):
        root,runtime=fixture(); result=variant.variant(root,runtime)
        self.assertEqual(len(result),3); self.assertNotIn('mu-plugins/ktk-code-pages-assets/runtime.js',result)
        manifest=json.loads(result['mu-plugins/ktk-code-pages-assets/how-to-join-fonts.json'])
        self.assertEqual(manifest['sources']['runtime.js'],hashlib.sha256(runtime).hexdigest());self.assertEqual(manifest['home'],variant.PRODUCTION)
        self.assertEqual(result['mu-plugins/ktk-code-pages-assets/'+manifest['stylesheet']['file']],(ASSETS/manifest['stylesheet']['file']).read_bytes())
        with self.assertRaises(ValueError):variant.variant(root,runtime.replace(b'/* BEGIN owner progressive navigation */',b'/* changed navigation */'))
        with self.assertRaises(ValueError):variant.variant(result['mu-plugins/ktk-code-pages.php'],runtime)
        with self.assertRaises(ValueError):variant.variant(root.replace(b"ktk_pages_asset('font-resilience.css')",b'unknown_anchor'),runtime)

    def test_actual_production_functions_and_private_fallbacks(self):
        root,runtime=fixture(); output=variant.variant(root,runtime); temp=Path(tempfile.mkdtemp(prefix='ktk-howjoin-production-')).resolve()
        try:
            for name,data in output.items():p=temp/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(data)
            assets=temp/'mu-plugins/ktk-code-pages-assets'; manifest=json.loads(output['mu-plugins/ktk-code-pages-assets/how-to-join-fonts.json'])
            for name in manifest['sources']:p=assets/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(runtime if name=='runtime.js' else (ASSETS/name).read_bytes())
            for name in ['integrations.php','forms.php','nojs-navigation.php','icon-fonts.php','../ktk-homepage-assets/tag-loading.php']:
                p=assets/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_text('<?php\n',encoding='utf-8')
            script='''<?php
define('ABSPATH',__DIR__);$home='https://krawlthroughkrakow.com';
function home_url($path){return $GLOBALS['home'].$path;}function site_url($path){return home_url($path);}function add_action(...$a){}
require __DIR__.'/mu-plugins/ktk-code-pages.php';
$_SERVER=array('REQUEST_METHOD'=>'GET','REQUEST_URI'=>'/about-us/how-to-join/','HTTP_HOST'=>'krawlthroughkrakow.com','QUERY_STRING'=>'');$_GET=array();$_COOKIE=array();
$page=require __DIR__.'/mu-plugins/ktk-code-pages-assets/pages/how-to-join.php';
if(ktk_pages_font_resilience_stylesheet($page)==='font-resilience.css')throw new RuntimeException('Production font bundle missing');
$body='<header id="main-header"><div id="et-top-navigation"><ul id="top-menu"></ul><ul id="mobile_menu"></ul></div></header><main>Original</main>';
if(ktk_pages_how_to_join_navigation_body($body,$page)===$body)throw new RuntimeException('Original production navigation not enabled');
$original=$_SERVER;$checks=2;
foreach(array('REQUEST_METHOD'=>'POST','REQUEST_URI'=>'/contact/','HTTP_HOST'=>'other.test','QUERY_STRING'=>'test=1','HTTP_AUTHORIZATION'=>'test')as$k=>$v){$_SERVER[$k]=$v;if(ktk_pages_font_resilience_stylesheet($page)!=='font-resilience.css')throw new RuntimeException('Context fallback');$_SERVER=$original;$checks++;}
$_COOKIE=array('test'=>'1');if(ktk_pages_font_resilience_stylesheet($page)!=='font-resilience.css')throw new RuntimeException('Cookie fallback');$_COOKIE=array();$checks++;
$home='https://krawlthroughkrakow.com/staging';if(ktk_pages_font_resilience_stylesheet($page)!=='font-resilience.css')throw new RuntimeException('Environment fallback');$checks++;
echo json_encode(array('passed'=>true,'checks'=>$checks));
'''
            p=temp/'fixture.php';p.write_text(script,encoding='utf-8'); result=json.loads(subprocess.check_output(['php',str(p)],text=True));self.assertTrue(result['passed']);self.assertEqual(result['checks'],9)
        finally:
            self.assertEqual(temp.parent,Path(tempfile.gettempdir()).resolve());self.assertTrue(temp.name.startswith('ktk-howjoin-production-'));shutil.rmtree(temp)

if __name__=='__main__':unittest.main()
