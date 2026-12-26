"""Production loading behavior and fail-closed live dependency specialization."""
import copy, importlib.util, json, shutil, subprocess, tempfile, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('homepage_production', ROOT / 'tools/prepare-homepage-performance-production.py')
builder = importlib.util.module_from_spec(spec); spec.loader.exec_module(builder)


class HomepageProductionTests(unittest.TestCase):
    def setUp(self):
        self.directory = Path(tempfile.mkdtemp(prefix='ktk-homepage-production-'))
        self.live = self.directory / 'live'
        source = ROOT / 'staging/wp-content'
        manifest = json.loads((source / (builder.ASSETS + 'performance-manifest.json')).read_bytes())
        known = {}
        for name in manifest['inputs']:
            owned = 'mu-plugins/' + name
            raw = (source / owned).read_bytes()
            if owned == builder.LOADER:
                activation = b"if ( is_file( __DIR__ . '/ktk-homepage-assets/performance-delivery.php' ) ) {\n    try { require_once __DIR__ . '/ktk-homepage-assets/performance-delivery.php'; } catch ( Throwable $error ) { /* Keep the original loader. */ }\n}\n"
                self.assertEqual(raw.count(activation), 1)
                raw = raw.replace(activation, b'')
            target = self.live / owned; target.parent.mkdir(parents=True, exist_ok=True); target.write_bytes(raw)
            known['mu/' + name] = builder.sha(raw)
        self.snapshot = {'after': {'identity': {'home': builder.PRODUCTION, 'siteurl': builder.PRODUCTION}, 'ownedContentFiles': {}, 'protectedFiles': known}}

    def tearDown(self):
        self.assertEqual(self.directory.parent, Path(tempfile.gettempdir()))
        self.assertTrue(self.directory.name.startswith('ktk-homepage-production-'))
        shutil.rmtree(self.directory)

    def test_exact_loader_and_current_live_dependencies_preserve_consent_and_tracking(self):
        out = self.directory / 'candidate'
        result = builder.prepare(self.snapshot, self.live, out)
        self.assertEqual(len(result['targets']), 8)
        self.assertEqual(result['deletions'], [])
        for name in ['ktk-consent-assets/consent.js', 'ktk-homepage-assets/parity.js']:
            self.assertEqual(result['liveDependencies'][name]['sha256'], builder.sha((self.live / 'mu-plugins' / name).read_bytes()))
            self.assertFalse((out / 'mu-plugins' / name).exists())
        # Execute the generated PHP against complete current production inputs.
        fixture_root = self.directory / 'fixture'
        shutil.copytree(self.live, fixture_root / 'staging/wp-content')
        shutil.copytree(out, fixture_root / 'staging/wp-content', dirs_exist_ok=True)
        tests = fixture_root / 'tools/tests'; tests.mkdir(parents=True)
        fixture = (ROOT / 'tools/tests/homepage-critical-delivery-fixture.php').read_text(encoding='utf-8')
        fixture = fixture.replace(builder.STAGING, builder.PRODUCTION).replace("'REQUEST_URI' => '/staging/'", "'REQUEST_URI' => '/'")
        (tests / 'homepage-critical-delivery-fixture.php').write_text(fixture, encoding='utf-8')
        shutil.copyfile(ROOT / 'tools/tests/storefront-style-processor-stub.php', tests / 'storefront-style-processor-stub.php')
        def run(context):
            return json.loads(subprocess.check_output(['php', str(tests / 'homepage-critical-delivery-fixture.php')], input=json.dumps(context).encode()))
        normal = run({})
        self.assertFalse(normal['unchanged'])
        self.assertTrue(normal['requestExact'])
        self.assertTrue('id="ktk-homepage-font-inline"' in normal['html'])
        self.assertTrue('parity.min.js' in normal['html'])
        self.assertTrue('data-ktk-purpose="5">window.fixtureMetaCall()' in normal['html'])
        for context in [{'home': builder.STAGING}, {'site': 'https://other.invalid/'}, {'admin': True}, {'loggedIn': True}, {'bundleReady': False}, {'withoutParser': True}, {'server': {'REQUEST_URI': '/contact/'}}, {'server': {'REQUEST_METHOD': 'POST'}}, {'server': {'HTTP_AUTHORIZATION': '0'}}, {'server': {'HTTP_ORIGIN': '0'}}]:
            self.assertTrue(run(context)['unchanged'], context)
        dependency = fixture_root / 'staging/wp-content/mu-plugins/ktk-consent-assets/consent.js'
        dependency.write_bytes(dependency.read_bytes() + b'changed')
        self.assertTrue(run({})['unchanged'])

    def test_live_loader_drift_rejects_before_output(self):
        path = self.live / builder.LOADER
        path.write_bytes(path.read_bytes() + b'changed')
        with self.assertRaises(ValueError): builder.prepare(self.snapshot, self.live, self.directory / 'candidate')
        self.assertFalse((self.directory / 'candidate').exists())

    def test_live_dependency_drift_rejects_before_output(self):
        path = self.live / 'mu-plugins/ktk-consent-assets/consent.js'
        path.write_bytes(path.read_bytes() + b'changed')
        with self.assertRaises(ValueError): builder.prepare(self.snapshot, self.live, self.directory / 'candidate')
        self.assertFalse((self.directory / 'candidate').exists())

    def test_changed_hero_motion_source_rejects_before_output(self):
        for suffix in ('php', 'js', 'css'):
            with self.subTest(suffix=suffix):
                path = self.live / (builder.ASSETS + 'hero-motion.' + suffix)
                original = path.read_bytes()
                path.write_bytes(original + b'changed')
                with self.assertRaisesRegex(ValueError, 'Fresh live dependency differs'):
                    builder.prepare(self.snapshot, self.live, self.directory / 'candidate')
                self.assertFalse((self.directory / 'candidate').exists())
                path.write_bytes(original)

    def test_foreign_identity_rejects_before_output(self):
        snapshot = copy.deepcopy(self.snapshot); snapshot['after']['identity']['siteurl'] = builder.STAGING
        with self.assertRaises(ValueError): builder.prepare(snapshot, self.live, self.directory / 'candidate')
        self.assertFalse((self.directory / 'candidate').exists())


if __name__ == '__main__': unittest.main()
