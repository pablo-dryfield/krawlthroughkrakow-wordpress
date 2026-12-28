import contextlib
import importlib.util
import io
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

SOURCE=Path(__file__).resolve().parents[2]
spec=importlib.util.spec_from_file_location('gallery_release',SOURCE/'tools/publish-social-gallery.py')
release=importlib.util.module_from_spec(spec);spec.loader.exec_module(release)

class ReleaseTest(unittest.TestCase):
    def run_release(self,production=False,ready=True,fail=False,publish=True):
        with tempfile.TemporaryDirectory() as folder:
            root=Path(folder)
            for name in release.FILES:
                target=root/'staging/wp-content/mu-plugins'/name;target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(b'candidate')
            old={release.base.remote_root('staging')+'/'+name:b'old' for name in release.FILES}
            if production and ready:old.update({release.base.remote_root('staging')+'/'+name:b'candidate' for name in release.FILES})
            original=old.copy();writes=[]
            class FTP:
                def quit(self):pass
            def snapshot(ftp,env,purge=False):
                return {'owned':{n:release.base.sha(old[release.base.remote_root(env)+'/'+n]) if release.base.remote_root(env)+'/'+n in old else None for n in release.FILES},'home_url':env,'blog_public':int(env=='production'),'wordpress_state_sha256':'state','protected':{'untouched.php':'changed' if fail and purge else 'original'}}
            def upload(ftp,path,value):writes.append(path);old[path]=value
            def remove(ftp,path):writes.append(path);old.pop(path,None)
            args=['publisher','--environment','production' if production else 'staging','--report',str(root/'report.json')]+(['--publish'] if publish else [])
            with contextlib.ExitStack() as stack:
                for obj,key,value in [(release,'ROOT',root),(release.base.common,'StagingFTP',FTP),(release.base.common,'retrieve_file',lambda ftp,path:old.get(path)),(release.base.common.store2,'ensure_dir',lambda *args:None),(release.base,'snapshot',snapshot),(release.base,'atomic_upload',upload),(release.base,'remove_file',remove),(sys,'argv',args)]:stack.enter_context(patch.object(obj,key,value))
                with contextlib.redirect_stdout(io.StringIO()):
                    if fail or (production and not ready):
                        with self.assertRaises(RuntimeError):release.main()
                    else:release.main()
            report=json.loads((root/'report.json').read_text())
            return report,writes,old,original
    def test_dry_run_changes_no_application_files(self):
        report,writes,_,_=self.run_release(publish=False);self.assertEqual(writes,[]);self.assertEqual(report['phase'],'dry-run')
    def test_production_requires_exact_staging_candidate(self):
        report,writes,_,_=self.run_release(production=True,ready=False);self.assertEqual(writes,[]);self.assertEqual(report['phase'],'failed')
    def test_release_touches_only_owned_component(self):
        report,writes,_,_=self.run_release();self.assertEqual(report['phase'],'verified');self.assertEqual(len(writes),3);self.assertEqual({p.split('/mu-plugins/')[1] for p in writes},set(release.FILES))
    def test_protected_change_restores_only_component_bytes(self):
        report,_,after,before=self.run_release(fail=True);self.assertTrue(report['rollbackVerified']);self.assertEqual(after,before)

if __name__=='__main__':unittest.main()
