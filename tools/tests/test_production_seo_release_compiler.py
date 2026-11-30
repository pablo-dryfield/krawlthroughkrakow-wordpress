"""Exact-cohort/authentication compilation and pure PHP guard contracts, offline only."""
import base64,copy,hashlib,importlib.util,json,shutil,subprocess,unittest
from pathlib import Path
SPEC=importlib.util.spec_from_file_location('production_compiler',Path(__file__).resolve().parents[1]/'compile-production-seo-release.py');m=importlib.util.module_from_spec(SPEC);SPEC.loader.exec_module(m)
sha=lambda b:hashlib.sha256(b).hexdigest()
def packet():
 keys=('contact','pub-crawl-jobs','student-trips-poland','krakow-hen-do','krakow-stag-do','stagshens','post-welcome-to-alcohol');variants={f'ktk-code-pages-assets/{folder}/{key}{ext}':base64.b64encode(b'inert fixture').decode()for folder,ext in [('content','.html'),('pages','.php')]for key in keys};variants['ktk-code-pages-assets/forms.php']=base64.b64encode(b'inert fixture').decode();variants['ktk-code-pages-assets/runtime.js']=base64.b64encode(b'inert fixture').decode();expected={n:sha(b'inert fixture')for n in variants};expected.update({n:'a'*64 for n in ['ktk-code-pages.php','ktk-code-pages-assets/registry.php','ktk-code-pages-assets/runtime.css']});expected.update({f'ktk-code-pages-assets/fixture-{i}.txt':'a'*64 for i in range(2141-len(expected))});prior=dict(list(expected.items())[:1915]);prior['ktk-code-pages-production.php']='b8a99198a1d910ea2c7266bf5ad1cafc9bc89844f0313b0aeb80a1e1c520d833'
 home={f'ktk-homepage-assets/fixture-{i}.css':{'before':'c'*64,'after':'d'*64}for i in range(17)};home['ktk-homepage-assets/svg-delivery.php']={'before':None,'after':sha(b'inert fixture')};homeSource={n:pair['after']for n,pair in home.items()};homeSource['ktk-homepage-assets/svg-delivery.php']=sha(b'staging fixture')
 return {'plan':{'transactionId':'1'*32,'applicationCommit':m.APPLICATION,'protectedStateSha256':'b'*64,'expected':expected,'prior':prior},'home':home,'homeProtectedSha256':'e'*64,'clock':'1796068467','maintenance':{'ecwid_check_api_cache':'f'*64,'ecwid_regular_cache_check':'a'*64},'reviewedSource':dict(expected),'variants':variants,'reviewedHomeSource':homeSource,'homeVariants':{'ktk-homepage-assets/svg-delivery.php':base64.b64encode(b'inert fixture').decode()},'modules':{name:sha((m.ROOT/'tools'/name).read_bytes())for name in [*m.MODULES.values(),'production-seo-release-template.php']}}
class CompilerTests(unittest.TestCase):
 def test_offline_compilation_binds_all_modules_and_contains_no_plain_authentication_token(self):
  p=packet();source=m.compile_helper(p,'z'*43,'ktk-production-transaction-update-'+'2'*32+'.php',1796069704+3600,1796069704);self.assertNotIn(b'z'*43,source);self.assertIn(sha(b'z'*43).encode(),source);self.assertNotIn(b'__KTK_',source);self.assertIn(b'->apply(12)',source);self.assertIn(b'->rollback(12)',source)
  if shutil.which('php'):self.assertEqual(subprocess.run(['php','-l'],input=source,capture_output=True).returncode,0)
 def test_changed_frozen_release_count_namespace_or_module_refuses(self):
  for field in ['commit','count','namespace','activation','variant','module']:
   p=packet()
   if field=='commit':p['plan']['applicationCommit']='0'*40
   if field=='count':p['plan']['expected'].pop(next(iter(p['plan']['expected'])))
   if field=='namespace':p['home']['../wp-config.php']=p['home'].pop(next(iter(p['home'])))
   if field=='activation':p['plan']['prior']['ktk-code-pages-production.php']='0'*64
   if field=='variant':p['variants']['ktk-code-pages-assets/forms.php']=base64.b64encode(b'changed').decode()
   if field=='module':p['modules']['code-pages-update-engine.php']='0'*64
   with self.subTest(field=field),self.assertRaises(ValueError):m.validate(p)
 def test_fresh_helper_identity_token_and_expiry_are_required(self):
  for token,name,expires in [('short','ktk-production-transaction-update-'+'2'*32+'.php',200),('z'*43,'../helper.php',200),('z'*43,'ktk-production-transaction-update-'+'2'*32+'.php',100),('z'*43,'ktk-production-transaction-update-'+'2'*32+'.php',7301)]:
   with self.subTest(tokenLength=len(token),name=name,expires=expires),self.assertRaises(ValueError):m.compile_helper(packet(),token,name,expires,100)
 @unittest.skipUnless(shutil.which('php'),'PHP required for pure state contracts')
 def test_actual_php_state_fingerprint_contracts(self):
  result=subprocess.run(['php',str(m.ROOT/'tools/tests/test_production_seo_release_guards.php')],capture_output=True,text=True);self.assertEqual(result.returncode,0,result.stderr);self.assertIn('21/21 passed',result.stdout)

if __name__=='__main__':unittest.main()
