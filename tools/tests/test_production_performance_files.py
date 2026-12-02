"""Run the actual PHP homepage transaction against disposable filesystem fixtures."""
import hashlib,json,shutil,subprocess,tempfile,unittest
from pathlib import Path
CORE=Path(__file__).resolve().parents[1]/'production-performance-files.php'
PHP=shutil.which('php')
sha=lambda b:hashlib.sha256(b).hexdigest()
DRIVER=r'''<?php
define('KTK_PRODUCTION_PERFORMANCE_FILES_ALLOWED',true);$c=json_decode(file_get_contents($argv[2]),true);define('KTK_PRODUCTION_PERFORMANCE_TARGETS',$c['plan']);require $argv[1];$calls=0;$fault=$argv[4]??'';
$privateTemporaryObserved=false;
$guard=static function()use(&$calls,$c,$fault,&$privateTemporaryObserved){$calls++;if($fault==='foreign-before-rename'&&$calls===3){file_put_contents($c['target'].'/mu-plugins/ktk-homepage-assets/a.css','foreign');}if($fault==='journal-change'&&$calls===3){file_put_contents($c['private'].'/journal.json','foreign journal');}if($fault==='strict-inventory'){$privateTemporaryObserved=$privateTemporaryObserved||count(glob($c['private'].'/replacement-*.tmp'))>0;$files=array();foreach(new RecursiveIteratorIterator(new RecursiveDirectoryIterator($c['target'],FilesystemIterator::SKIP_DOTS))as$f)if($f->isFile()){$n=str_replace('\\','/',substr($f->getPathname(),strlen($c['target'])+1));if(!isset($c['plan'][$n]))$files[$n]=hash_file('sha256',$f->getPathname());}ksort($files);if($files!==$c['protected'])return'changed-public-inventory';}return$fault==='protected-change'?'different':str_repeat('a',64);};
try{$tx=new KTK_Production_Performance_Files($c['source'],$c['target'],$c['private'],$c['plan'],$guard,str_repeat('a',64));$result=$argv[3]==='apply-four'?$tx->apply(4):$tx->{$argv[3]}();echo json_encode(array('ok'=>true,'result'=>$result,'privateTemporaryObserved'=>$privateTemporaryObserved),JSON_THROW_ON_ERROR);}catch(Throwable$e){echo json_encode(array('ok'=>false,'error'=>$e->getMessage()),JSON_THROW_ON_ERROR);}
'''
@unittest.skipUnless(PHP,'PHP required for filesystem fixture')
class ProductionPerformanceFileTests(unittest.TestCase):
 def setUp(self):
  self.temp=tempfile.TemporaryDirectory();self.root=Path(self.temp.name);self.source=self.root/'source';self.target=self.root/'target';self.private=self.root/'private'
  for directory in [self.source,self.target,self.private]:directory.mkdir()
  self.original={'mu-plugins/ktk-homepage-assets/a.css':b'original CSS','mu-plugins/ktk-homepage-shortcode.php':b'original renderer'}
  self.candidate={**{n:b'new '+b for n,b in self.original.items()},'mu-plugins/ktk-homepage-assets/new.svg':b'new asset'}
  for prefix,values in [(self.source,self.candidate),(self.target,self.original)]:
   for n,b in values.items():p=prefix/n;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(b)
  self.config={'source':self.source.as_posix(),'target':self.target.as_posix(),'private':self.private.as_posix(),'plan':{n:{'before':sha(self.original[n])if n in self.original else None,'after':sha(b)}for n,b in self.candidate.items()}}
  (self.root/'driver.php').write_text(DRIVER)
 def tearDown(self):self.temp.cleanup()
 def call(self,action,fault=''):
  cfg=self.root/'config.json';cfg.write_text(json.dumps(self.config));r=subprocess.run([PHP,str(self.root/'driver.php'),str(CORE),str(cfg),action,fault],capture_output=True,text=True);self.assertEqual(r.returncode,0,r.stderr);return json.loads(r.stdout)
 def assert_original(self):
  self.assertEqual({p.relative_to(self.target).as_posix():p.read_bytes()for p in self.target.rglob('*')if p.is_file()},self.original)
 def test_prepare_apply_inspect_and_exact_rollback(self):
  self.assertTrue(self.call('prepare')['ok']);self.assert_original();self.assertEqual(self.call('apply')['result']['phase'],'applied');self.assertEqual({n:(self.target/n).read_bytes()for n in self.candidate},self.candidate);self.assertEqual(self.call('inspect')['result']['phase'],'applied');self.assertEqual(self.call('rollback')['result']['phase'],'rolled-back');self.assert_original()
 def test_ordinary_apply_cannot_skip_verified_preparation(self):self.assertFalse(self.call('apply')['ok']);self.assert_original()
 def test_bounded_steps_retain_intents_and_complete_without_replacing_twice(self):
  for i in range(21):
   name=f'mu-plugins/ktk-homepage-assets/new-{i:02}.css';body=f'asset {i}'.encode();(self.source/name).write_bytes(body);self.config['plan'][name]={'before':None,'after':sha(body)}
  self.assertTrue(self.call('prepare')['ok']);first=self.call('apply');self.assertTrue(first['ok']);self.assertEqual(first['result']['phase'],'applying');self.assertEqual(len(first['result']['intents']),3)
  for count in range(6,25,3):
   step=self.call('apply');self.assertTrue(step['ok']);self.assertEqual(step['result']['phase'],'applied'if count==24 else'applying');self.assertEqual(len(step['result']['intents']),count)
  self.assertTrue(self.call('rollback')['ok']);self.assert_original()
 def test_hosting_step_ceiling_refuses_before_any_file_change(self):
  self.assertTrue(self.call('prepare')['ok']);self.assertFalse(self.call('apply-four')['ok']);self.assert_original()
 def test_changed_source_refuses_before_application_write(self):
  self.assertTrue(self.call('prepare')['ok']);(self.source/'mu-plugins/ktk-homepage-assets/new.svg').write_bytes(b'changed source');self.assertFalse(self.call('apply')['ok']);self.assert_original()
 def test_changed_backup_refuses_before_application_write(self):
  self.assertTrue(self.call('prepare')['ok']);(self.private/'prior/mu-plugins/ktk-homepage-assets/a.css').write_bytes(b'changed backup');self.assertFalse(self.call('apply')['ok']);self.assert_original()
 def test_protected_state_change_refuses_before_application_write(self):
  self.assertTrue(self.call('prepare')['ok']);self.assertFalse(self.call('apply','protected-change')['ok']);self.assert_original()
 def test_foreign_target_before_atomic_rename_is_retained_and_not_claimed(self):
  self.assertTrue(self.call('prepare')['ok']);self.assertFalse(self.call('apply','foreign-before-rename')['ok']);self.assertEqual((self.target/'mu-plugins/ktk-homepage-assets/a.css').read_bytes(),b'foreign');self.assertFalse(self.call('rollback')['ok']);self.assertEqual((self.target/'mu-plugins/ktk-homepage-assets/a.css').read_bytes(),b'foreign')
 def test_private_journal_change_is_preserved(self):
  self.assertTrue(self.call('prepare')['ok']);self.assertFalse(self.call('apply','journal-change')['ok']);self.assertEqual((self.private/'journal.json').read_bytes(),b'foreign journal');self.assert_original()
 def test_other_namespaces_and_traversal_are_rejected(self):
  for name in ['ktk-code-pages.php','mu-plugins/ktk-homepage-assets/../secret','../wp-config.php','mu-plugins/ktk-homepage-assets//file']:
   old=self.config['plan'];self.config['plan']={name:{'before':None,'after':sha(b'new')}};self.assertFalse(self.call('prepare')['ok']);self.config['plan']=old;self.assert_original()
 def test_full_public_inventory_guard_never_sees_the_owned_private_replacement(self):
  foreign=self.target/'unrelated.php';foreign.write_bytes(b'protected unrelated bytes');self.config['protected']={'unrelated.php':sha(foreign.read_bytes())}
  self.assertTrue(self.call('prepare','strict-inventory')['ok']);applied=self.call('apply','strict-inventory');self.assertTrue(applied['ok'],applied);self.assertTrue(applied['privateTemporaryObserved']);self.assertFalse(list(self.private.glob('replacement-*.tmp')))
  rolled=self.call('rollback','strict-inventory');self.assertTrue(rolled['ok'],rolled);self.assertTrue(rolled['privateTemporaryObserved']);self.assertEqual(foreign.read_bytes(),b'protected unrelated bytes');self.assertFalse(list(self.private.glob('replacement-*.tmp')))

if __name__=='__main__':unittest.main()
