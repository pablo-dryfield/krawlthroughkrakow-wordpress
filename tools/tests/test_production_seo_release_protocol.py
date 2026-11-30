"""Exercise the unmodified compiled operator through a loopback PHP HTTP fixture."""
import ast,base64,hashlib,importlib.util,json,os,shutil,socket,subprocess,time,unittest,urllib.request,urllib.error,zipfile
from pathlib import Path
from tools.tests import test_production_protected_state as capture
SPEC=importlib.util.spec_from_file_location('release_compiler_protocol',Path(__file__).resolve().parents[1]/'compile-production-seo-release.py');m=importlib.util.module_from_spec(SPEC);SPEC.loader.exec_module(m)
sha=lambda b:hashlib.sha256(b).hexdigest()
PHP=shutil.which('php')
ROUTER=r'''<?php
$c=json_decode(file_get_contents(__DIR__.'/http-config.json'),true);$GLOBALS['c']=$c;
define('ABSPATH',$c['site'].'/');define('WP_CONTENT_DIR',$c['content']);define('WP_PLUGIN_DIR',$c['site'].'/wp-content/plugins');define('ARRAY_A','ARRAY_A');
function home_url($path){return $GLOBALS['c']['home'];}function site_url($path){return $GLOBALS['c']['siteurl'];}function get_option($name){return $name==='blog_public'?1:278;}function wp_get_environment_type(){return 'production';}
function status_header($status){http_response_code($status);}function nocache_headers(){}function wp_send_json($value,$status=200){http_response_code($status);header('Content-Type: application/json');echo json_encode($value,JSON_THROW_ON_ERROR);exit;}
class FixtureDB{public $posts='fixture_posts',$postmeta='fixture_postmeta',$options='fixture_options',$terms='fixture_terms',$term_taxonomy='fixture_term_taxonomy',$term_relationships='fixture_term_relationships',$termmeta='fixture_termmeta',$last_error='';public function get_results($query,$format){preg_match('/^SELECT \* FROM ([A-Za-z0-9_]+)/',$query,$match);return $GLOBALS['c']['rows'][substr($match[1]??'',8)]??array();}}
$wpdb=new FixtureDB();function add_action($name,$callback,$priority=10){$callback();}require WP_PLUGIN_DIR.'/ecwid-shopping-cart/ecwid-shopping-cart.php';require $c['helper'];
'''
@unittest.skipUnless(PHP,'PHP required for loopback operator fixture')
@unittest.skipIf(os.name=='nt','Full exact-cohort protocol runs on Linux CI; NTFS preparation exceeds the unchanged 60-second call budget')
class ProductionReleaseProtocolTests(unittest.TestCase):
 def test_full_manifest_preparation_and_reversible_public_file_release(self):
  owner=capture.ProductionCapturePHPTests('runTest')
  with owner.fixture()as(root,mu,config,driver):
   keys=('contact','pub-crawl-jobs','student-trips-poland','krakow-hen-do','krakow-stag-do','stagshens','post-welcome-to-alcohol');variantNames={f'ktk-code-pages-assets/{folder}/{key}{ext}'for folder,ext in [('content','.html'),('pages','.php')]for key in keys}|{'ktk-code-pages-assets/forms.php','ktk-code-pages-assets/runtime.js'}
   names=set(variantNames)|{'ktk-code-pages.php','ktk-code-pages-assets/registry.php','ktk-code-pages-assets/runtime.css','ktk-code-pages-assets/runtime.js'};names.update(f'ktk-code-pages-assets/fixture-{i:04d}.txt'for i in range(2141-len(names)));names=sorted(names);priorNames=set(names[:1915]);priorNames.update(['ktk-code-pages.php','ktk-code-pages-assets/runtime.js','ktk-code-pages-assets/runtime.css','ktk-code-pages-assets/registry.php']);priorNames=set(sorted(priorNames)[:1915])
   # Ensure the mandatory active files stay in the exact 1915-file prior cohort.
   for name in ['ktk-code-pages.php','ktk-code-pages-assets/registry.php','ktk-code-pages-assets/runtime.css','ktk-code-pages-assets/runtime.js']:
    if name not in priorNames:priorNames.remove(next(n for n in sorted(priorNames,reverse=True)if n not in variantNames and n.endswith('.txt')));priorNames.add(name)
   stage=Path(config['site'])/'staging/wp-content/mu-plugins';stage.mkdir(parents=True);expected={};reviewed={};variants={};originals={}
   for name in names:
    new=b'production form fixture'if name in variantNames else b'stable fixture';source=b'staging form fixture'if name in variantNames else new;target=stage/name;target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(source);expected[name]=sha(new);reviewed[name]=sha(source)
    if name in variantNames:variants[name]=base64.b64encode(new).decode()
    if name in priorNames:
     old=b'original runtime'if name=='ktk-code-pages-assets/runtime.css'else new;target=mu/name;target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(old);originals[name]=sha(old)
   activation=mu/'ktk-code-pages-production.php';originals['ktk-code-pages-production.php']=sha(activation.read_bytes());originals=dict(sorted(originals.items()));home={}
   for i in range(18):
    name=f'ktk-homepage-assets/fixture-{i}.css'if i<17 else'ktk-homepage-assets/svg-delivery.php';new=b'new homepage fixture';source=stage/name;source.parent.mkdir(parents=True,exist_ok=True);source.write_bytes(new if i<17 else b'staging svg fixture');old=None
    if i<9:target=mu/name;target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(b'old homepage fixture');old=sha(b'old homepage fixture')
    home[name]={'before':old,'after':sha(new)}
   clock=str(int(time.time())-60);config['rows']['options'].append({'option_name':'ecwid_last_api_cache_check','option_value':clock});helper=mu/('ktk-production-transaction-update-'+'2'*32+'.php');helper.write_bytes(b'<?php // fixture placeholder\n');config['helper']=helper.as_posix()
   baseline=owner.run_capture(root,config,driver)['value'];self.assertEqual(len(baseline['ownedContentFiles']),1915)
   maintenanceFile=Path(config['site'])/'wp-content/plugins/ecwid-shopping-cart/ecwid-shopping-cart.php';maintenanceFile.parent.mkdir();functions={name:f'function {name}() {{ return true; }}'for name in ['ecwid_check_api_cache','ecwid_regular_cache_check']};maintenanceFile.write_text('<?php\n'+'\n'.join(functions.values())+'\n');maintenance={n:sha(s.encode())for n,s in functions.items()}
   fingerprintDriver=root/'fingerprint.php';fingerprintDriver.write_text("<?php define('KTK_PRODUCTION_SEO_GUARDS_ALLOWED',true);require $argv[1];$v=json_decode(stream_get_contents(STDIN),true);echo ktk_production_seo_guard_fingerprint($v['state'],$v['clock'],$v['maintenance'],$v['maintenance'],time(),$v['exclude']);")
   fp=subprocess.run([PHP,str(fingerprintDriver),str(m.ROOT/'tools/production-seo-release-guards.php')],input=json.dumps({'state':baseline,'clock':clock,'maintenance':maintenance,'exclude':list(home)}),capture_output=True,text=True);self.assertEqual(fp.returncode,0,fp.stderr)
   packet={'plan':{'transactionId':'1'*32,'applicationCommit':m.APPLICATION,'protectedStateSha256':baseline['protectedStateSha256'],'expected':expected,'prior':originals},'home':home,'homeProtectedSha256':fp.stdout,'clock':clock,'maintenance':maintenance,'reviewedSource':reviewed,'variants':variants,'reviewedHomeSource':{n:sha((stage/n).read_bytes())for n in home},'homeVariants':{'ktk-homepage-assets/svg-delivery.php':base64.b64encode(b'new homepage fixture').decode()},'modules':{name:sha((m.ROOT/'tools'/name).read_bytes())for name in [*m.MODULES.values(),'production-seo-release-template.php']}}
   token='z'*43;helper.write_bytes(m.compile_helper(packet,token,helper.name,int(time.time())+600));(root/'http-config.json').write_text(json.dumps(config));(root/'router.php').write_text(ROUTER)
   sock=socket.socket();sock.bind(('127.0.0.1',0));port=sock.getsockname()[1];sock.close();process=subprocess.Popen([PHP,'-S',f'127.0.0.1:{port}',str(root/'router.php')],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0));fence='';backup=''
   def request(action,expectedStatus=200):
    nonlocal fence,backup
    body=json.dumps({'action':action,'fence':fence,'backupSha256':backup}).encode();r=urllib.request.Request(f'http://127.0.0.1:{port}/',data=body,headers={'Host':'krawlthroughkrakow.com','X-KTK-Deploy-Token':token,'Content-Type':'application/json'})
    try:response=urllib.request.urlopen(r,timeout=60)
    except urllib.error.HTTPError as error:response=error
    data=json.loads(response.read());self.assertEqual(response.status,expectedStatus,data)
    if expectedStatus==200:self.assertTrue(data['ok'],data);fence=data['fence']
    return data
   try:
    for _ in range(100):
     try:
      with socket.create_connection(('127.0.0.1',port),timeout=.1):break
     except OSError:time.sleep(.03)
    self.assertEqual(request('inspect')['phase'],'uninitialized');prepared=request('prepare');self.assertEqual(prepared['result']['content']['phase'],'prepared');self.assertEqual(prepared['result']['homepage']['phase'],'prepared')
    # ZIP is independently exercised when the local PHP build provides it.
    zipProbe=subprocess.run([PHP],input="<?php echo class_exists('ZipArchive')?'yes':'no';",capture_output=True,text=True)
    private=root/('.ktk-seo-release-'+'1'*32)
    if zipProbe.stdout=='yes':
     exported=request('export-backup')['result'];archive=private/'originals.zip';self.assertEqual(sha(archive.read_bytes()),exported['archiveSha256']);backup=exported['archiveSha256']
     with zipfile.ZipFile(archive)as z:self.assertIsNone(z.testzip());self.assertEqual(len(z.namelist()),len(exported['members'])+1)
    else:
     # This fixture receipt enables testing the remaining file state machine;
     # live execution still requires the actual verified ZIP export/download.
     archive=private/'originals.zip';archive.write_bytes(b'offline fixture archive receipt');backup=sha(archive.read_bytes())
    for _ in range(30):
     applied=request('apply')['result']
     if applied['phase']=='applied':break
    self.assertEqual(applied['phase'],'applied');self.assertEqual(applied['actual'],expected|{'ktk-code-pages-production.php':originals['ktk-code-pages-production.php']});self.assertEqual(request('home-apply')['result']['phase'],'applied');self.assertEqual(request('home-rollback')['result']['phase'],'rolled-back')
    for _ in range(30):
     rolled=request('rollback')['result']
     if rolled['phase']=='rolled-back':break
    self.assertEqual(rolled['phase'],'rolled-back');self.assertEqual(rolled['actual'],originals)
   finally:process.terminate();process.wait(timeout=10)

if __name__=='__main__':unittest.main()
