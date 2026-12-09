"""NYE original400 selection, source fallbacks and exact production specialization."""
from pathlib import Path
import hashlib,importlib.util,json,shutil,subprocess,tempfile,unittest
ROOT=Path(__file__).resolve().parents[2];ASSETS=ROOT/'staging/wp-content/mu-plugins/ktk-code-pages-assets'
spec=importlib.util.spec_from_file_location('nye_font_variant',ROOT/'tools/nye-information-production-variant.py');variant=importlib.util.module_from_spec(spec);spec.loader.exec_module(variant)

class NyeInformationFontVariantTests(unittest.TestCase):
    def test_production_inverse_preserves_how_to_join_and_native_runtime(self):
        text=(ASSETS.parent/'ktk-code-pages.php').read_text(encoding='utf-8');start=text.index(variant.BEGIN);end=text.index(variant.END,start)
        original=(text[:start]+text[end:]).replace(variant.DISPATCH+'\n','').replace(variant.INLINE_AFTER,variant.INLINE_BEFORE).encode()
        inputs=json.loads((ROOT/'tools/nye-information-font-sources.json').read_bytes());runtime=inputs['production']['sources']['runtime.js']
        result=variant.variant(original,runtime);self.assertEqual(len(result),2);self.assertNotIn('mu-plugins/ktk-code-pages-assets/runtime.js',result)
        manifest=json.loads(result['mu-plugins/ktk-code-pages-assets/nye-information-fonts.json']);self.assertEqual(manifest['sources'],inputs['production']['sources']);self.assertEqual(manifest['home'],'https://krawlthroughkrakow.com/')
        candidate=result['mu-plugins/ktk-code-pages.php'].decode();a=candidate.index(variant.BEGIN);b=candidate.index(variant.END,a);self.assertEqual((candidate[:a]+candidate[b:]).replace('\n'+variant.DISPATCH,'').replace(variant.INLINE_AFTER,variant.INLINE_BEFORE).encode(),original)
        with self.assertRaises(ValueError):variant.variant(original,'f'*64)
        with self.assertRaises(ValueError):variant.variant(result['mu-plugins/ktk-code-pages.php'],runtime)
        with self.assertRaises(ValueError):variant.variant(original.replace(b'ktk_pages_how_to_join_navigation_body',b'changed_how_to_join_navigation_body'),runtime)

    def test_actual_staging_selector_and_unknown_source_fallbacks(self):
        owned=Path(tempfile.mkdtemp(prefix='ktk-nye-font-selector-')).resolve()
        try:
            target=owned/'mu-plugins';assets=target/'ktk-code-pages-assets';assets.mkdir(parents=True)
            (target/'ktk-code-pages.php').write_bytes((ASSETS.parent/'ktk-code-pages.php').read_bytes())
            manifest=json.loads((ASSETS/'nye-information-fonts.json').read_bytes())
            for name in ['nye-information-fonts.json',*manifest['sources'],manifest['stylesheet']['file']]:
                p=assets/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes((ASSETS/name).read_bytes())
            for name in ['integrations.php','forms.php','nojs-navigation.php','icon-fonts.php','../ktk-homepage-assets/tag-loading.php']:
                p=assets/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(b'<?php\n')
            for name in ['parity/e5109a227107-modules.woff','parity/4ec95df48507-modules.ttf','etmodules-full.woff2','nye-icons-critical-ede90f4fd58c.woff2']:
                p=target/'ktk-homepage-assets'/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes((ASSETS.parent/'ktk-homepage-assets'/name).read_bytes())
            script=r'''<?php
define('ABSPATH',__DIR__);$home='https://krawlthroughkrakow.com/staging';$site=$home;$admin=false;$logged=false;
function home_url($path){return $GLOBALS['home'].$path;}function site_url($path){return $GLOBALS['site'].$path;}function add_action(...$a){}function add_filter(...$a){}function is_admin(){return $GLOBALS['admin'];}function is_user_logged_in(){return $GLOBALS['logged'];}function esc_url($v){return $v;}
require __DIR__.'/mu-plugins/ktk-code-pages.php';$_SERVER=array('REQUEST_METHOD'=>'GET','REQUEST_URI'=>'/staging/new-years-eve/','HTTP_HOST'=>'krawlthroughkrakow.com','QUERY_STRING'=>'');$_GET=array();$_COOKIE=array();
$page=require __DIR__.'/mu-plugins/ktk-code-pages-assets/pages/new-years-eve.php';$file='styles/how-to-join-passion-400-bb49e67cc03b.css';$checks=0;
function check_nye_font($yes){if(!$yes)throw new RuntimeException('NYE font selection boundary');$GLOBALS['checks']++;}
check_nye_font(ktk_pages_font_resilience_stylesheet($page)===$file);$server=$_SERVER;
$original=file_get_contents(__DIR__.'/mu-plugins/ktk-code-pages-assets/font-resilience.css');$small=file_get_contents(__DIR__.'/mu-plugins/ktk-code-pages-assets/'.$file);$active=ktk_pages_nye_inline_style_html($page,'/review-assets/');
check_nye_font(str_contains($active,'<style id="ktk-nye-display-fonts">'.$small.'</style>'));
check_nye_font(!str_contains($active,'<style id="ktk-nye-display-fonts">'.$original.'</style>'));
check_nye_font(strlen($original)-strlen($small)===26495);
check_nye_font(ktk_pages_nye_information_inline_font_css($page,'unknown original')==='unknown original');
$_COOKIE=array('owned'=>'1');$fallback=ktk_pages_nye_inline_style_html($page,'/review-assets/');$_COOKIE=array();
check_nye_font(str_contains($fallback,'<style id="ktk-nye-display-fonts">'.$original.'</style>'));
check_nye_font(str_replace('<style id="ktk-nye-display-fonts">'.$small.'</style>','<style id="ktk-nye-display-fonts">'.$original.'</style>',$active)===$fallback);
foreach(array('GET','HEAD')as$method)foreach(array('/staging/new-years-eve/','/staging/new-years-eve')as$uri){$_SERVER['REQUEST_METHOD']=$method;$_SERVER['REQUEST_URI']=$uri;check_nye_font(ktk_pages_font_resilience_stylesheet($page)===$file);}$_SERVER=$server;
foreach(array('REQUEST_METHOD'=>'POST','REQUEST_URI'=>'/staging/contact/','HTTP_HOST'=>'other.test','QUERY_STRING'=>'utm_source=owned','HTTP_AUTHORIZATION'=>'owned','HTTP_X_WP_NONCE'=>'owned')as$key=>$value){$_SERVER[$key]=$value;check_nye_font(ktk_pages_font_resilience_stylesheet($page)==='font-resilience.css');$_SERVER=$server;}
foreach(array('key'=>'other','route'=>'/contact/','main_file'=>'other.html','shell_file'=>'other.html','css'=>'other.css')as$key=>$value){$changed=$page;$changed[$key]=$value;check_nye_font(ktk_pages_font_resilience_stylesheet($changed)==='font-resilience.css');}
$_COOKIE=array('owned'=>'1');check_nye_font(ktk_pages_font_resilience_stylesheet($page)==='font-resilience.css');$_COOKIE=array();$_GET=array('owned'=>'1');check_nye_font(ktk_pages_font_resilience_stylesheet($page)==='font-resilience.css');$_GET=array();
$admin=true;check_nye_font(ktk_pages_font_resilience_stylesheet($page)==='font-resilience.css');$admin=false;$logged=true;check_nye_font(ktk_pages_font_resilience_stylesheet($page)==='font-resilience.css');$logged=false;
$home='https://krawlthroughkrakow.com';check_nye_font(ktk_pages_font_resilience_stylesheet($page)==='font-resilience.css');$home='https://krawlthroughkrakow.com/staging';
foreach(array('content/new-years-eve.html','nye-information-fonts.json',$file)as$name){$p=__DIR__.'/mu-plugins/ktk-code-pages-assets/'.$name;$raw=file_get_contents($p);file_put_contents($p,$raw.' ');clearstatcache();check_nye_font(ktk_pages_font_resilience_stylesheet($page)==='font-resilience.css');file_put_contents($p,$raw);clearstatcache();check_nye_font(ktk_pages_font_resilience_stylesheet($page)===$file);}
echo json_encode(array('passed'=>true,'checks'=>$checks));
'''
            p=owned/'fixture.php';p.write_bytes(script.encode());result=json.loads(subprocess.check_output(['php',str(p)],text=True));self.assertTrue(result['passed']);self.assertEqual(result['checks'],33)
        finally:
            self.assertEqual(owned.parent,Path(tempfile.gettempdir()).resolve());self.assertTrue(owned.name.startswith('ktk-nye-font-selector-'));shutil.rmtree(owned)

if __name__=='__main__':unittest.main()
