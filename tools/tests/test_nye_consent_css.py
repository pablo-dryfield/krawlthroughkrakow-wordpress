from pathlib import Path
import json,subprocess,unittest,importlib.util
ROOT=Path(__file__).resolve().parents[2]

class NyeConsentStylesTests(unittest.TestCase):
    def test_exact_css_inverse_and_private_fallbacks(self):
        r=json.loads(subprocess.check_output(['php','tools/tests/nye-consent-css-fixture.php'],cwd=ROOT,text=True))
        self.assertTrue(r['passed']);self.assertGreaterEqual(r['checks'],24)
        self.assertEqual(r['networkCalls'],0);self.assertEqual(r['stateWrites'],0)

    def test_production_inverse_refuses_unknown_sources(self):
        s=importlib.util.spec_from_file_location('v',ROOT/'tools/nye-consent-css-variant.py');v=importlib.util.module_from_spec(s);s.loader.exec_module(v)
        raw=(ROOT/'staging/wp-content/mu-plugins/ktk-nye-consent-css.php').read_bytes()
        out=v.production_variant(raw,v.PRODUCTION_CLASS_SHA256)
        self.assertEqual(out.replace(v.PRODUCTION.encode(),v.STAGING.encode()).replace(v.PRODUCTION_CLASS_SHA256.encode(),v.STAGING_CLASS_SHA256.encode()),raw)
        with self.assertRaises(ValueError):v.production_variant(raw+b'x',v.PRODUCTION_CLASS_SHA256)
        with self.assertRaises(ValueError):v.production_variant(raw,'0'*64)

if __name__=='__main__':unittest.main()
