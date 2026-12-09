"""Independent NYE preload keeps the existing resolver and all private fallbacks."""
from pathlib import Path
import json,subprocess,tempfile,unittest,importlib.util
ROOT=Path(__file__).resolve().parents[2]
BRIDGE=ROOT/'staging/wp-content/mu-plugins/ktk-nye-cover-preload.php'

class NyeCoverPreloadTests(unittest.TestCase):
    def test_production_variant_retains_complete_source_inverse(self):
        spec=importlib.util.spec_from_file_location('nye_variant',ROOT/'tools/nye-cover-preload-variant.py');v=importlib.util.module_from_spec(spec);spec.loader.exec_module(v)
        raw=BRIDGE.read_bytes();result=v.production_variant(raw,v.PRODUCTION_CLASS_SHA256)
        self.assertNotEqual(result,raw);self.assertEqual(result.replace(v.PRODUCTION.encode(),v.STAGING.encode()).replace(v.PRODUCTION_CLASS_SHA256.encode(),v.STAGING_CLASS_SHA256.encode()),raw)
        with self.assertRaises(ValueError):v.production_variant(raw+b' changed',v.PRODUCTION_CLASS_SHA256)
        with self.assertRaises(ValueError):v.production_variant(raw,'0'*64)

    def test_actual_resolver_late_hook_complete_inverse_and_private_fallbacks(self):
        result=json.loads(subprocess.check_output(['php','tools/tests/nye-cover-preload-fixture.php'],cwd=ROOT,text=True))
        self.assertTrue(result['passed']);self.assertGreaterEqual(result['checks'],20);self.assertEqual(result['networkCalls'],0);self.assertEqual(result['stateWrites'],0)

    def test_unknown_compiled_source_pin_keeps_the_complete_document(self):
        source=BRIDGE.read_text(encoding='utf-8');before='150008af4410a3d0e8fbcb6b39b79ace9fec057c5be6bb1caef81ae874edde45';self.assertEqual(source.count(before),1)
        with tempfile.TemporaryDirectory(prefix='ktk-nye-preload-') as name:
            path=Path(name)/'bridge.php';path.write_bytes(source.replace(before,'0'*64).encode())
            result=json.loads(subprocess.check_output(['php','tools/tests/nye-cover-preload-fixture.php',str(path),'unknown-source'],cwd=ROOT,text=True))
            self.assertTrue(result['passed']);self.assertFalse(result['positive']);self.assertEqual(result['networkCalls'],0)

if __name__=='__main__':unittest.main()
