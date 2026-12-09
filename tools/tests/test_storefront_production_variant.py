"""Offline production specialization, tracking preservation and image guards."""
import importlib.util, json, shutil, subprocess, tempfile, unittest
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('storefront_production', ROOT/'tools/prepare-storefront-production.py')
builder = importlib.util.module_from_spec(spec); spec.loader.exec_module(builder)

class ProductionVariantTests(unittest.TestCase):
    def consent_dependency_fixture(self):
        old = 'a' * 64
        source = ("<?php\r\nclass Owned {\r\n" + ''.join(
            "\tpublic static function " + name + "( $html ) {\r\n"
            "\t\t$files = array( 'ktk-consent.php' => '" + old + "' );\r\n"
            "\t\treturn $html;\r\n\t}\r\n"
            for name in ['product_consent_font_html', 'catalog_consent_font_html']) +
            "\tpublic static function protected_tracking() { return 'AW-956184209 " + old + "'; }\r\n}\r\n").encode()
        target = b'<?php\nfunction ktk_consent_bundle_ready(){return true;}\n'
        return source, old, target

    def test_consent_dependency_rebind_preserves_every_other_byte(self):
        source, old, target = self.consent_dependency_fixture()
        candidate = builder.consent_font_dependency_variant(source, builder.sha(source), old, target)
        before = ("'ktk-consent.php' => '" + old + "'").encode()
        after = ("'ktk-consent.php' => '" + builder.sha(target) + "'").encode()
        self.assertEqual(candidate.count(after), 2)
        self.assertEqual(candidate.replace(after, before), source)
        self.assertIn(('AW-956184209 ' + old).encode(), candidate)
        self.assertEqual(candidate.count(b'\r\n'), source.count(b'\r\n'))

    def test_consent_dependency_rebind_refuses_source_or_method_drift(self):
        source, old, target = self.consent_dependency_fixture()
        with self.assertRaises(ValueError):
            builder.consent_font_dependency_variant(source + b' ', builder.sha(source), old, target)
        for name in [b'product_consent_font_html', b'catalog_consent_font_html']:
            changed = source.replace(name, b'unreviewed_method')
            with self.subTest(method=name), self.assertRaises(ValueError):
                builder.consent_font_dependency_variant(changed, builder.sha(changed), old, target)

    def test_consent_dependency_rebind_refuses_incomplete_or_ambiguous_targets(self):
        source, old, target = self.consent_dependency_fixture()
        before = ("'ktk-consent.php' => '" + old + "'").encode()
        after = ("'ktk-consent.php' => '" + builder.sha(target) + "'").encode()
        for changed in [source.replace(before, b'unrelated', 1), source + before, source + after]:
            with self.subTest(source=builder.sha(changed)), self.assertRaises(ValueError):
                builder.consent_font_dependency_variant(changed, builder.sha(changed), old, target)
        for wrong in [b'not PHP', b'<?php // a different dependency', b'<?php' + b' ' * 65536]:
            with self.subTest(target=builder.sha(wrong)), self.assertRaises(ValueError):
                builder.consent_font_dependency_variant(source, builder.sha(source), old, wrong)

    def test_tracking_changes_only_the_reader_and_ignores_empty_suffix(self):
        raw = b"(() => {\r\n  const keys = ['utm_source'];\r\n  const newAttribution = keys.some(key => query.get(key)?.trim());\r\n  keys.forEach(key => query.get(key));\r\n  for(const key of keys) { const incoming = query.get(key); }\r\n  function existingFormHandler(){return 'untouched';}\r\n})();"
        result = builder.tracking_variant(raw)
        self.assertIn(b'params.getAll(key)', result)
        self.assertIn(b"filter(value => value && !/[{}]/.test(value))", result)
        self.assertTrue(result.endswith(b"  function existingFormHandler(){return 'untouched';}\r\n})();"))
        self.assertEqual(builder.tracking_variant(result), result)
        with self.assertRaises(ValueError): builder.tracking_variant(raw.replace(b'query.get(key)', b'unknown(key)', 1))

    def test_binary_assets_and_unrelated_modules_are_exact(self):
        for name in ['plugins/ktk-storefront/assets/photo.avif','plugins/ktk-storefront/assets/font.woff2']:
            self.assertEqual(builder.environment_variant(name, b'\xff\x00\x81'), b'\xff\x00\x81')
        self.assertEqual(builder.environment_variant('plugins/ktk-storefront/includes/unchanged.php', b'<?php // untouched'), b'<?php // untouched')

    def test_promoted_image_guards_keep_all_private_request_exclusions(self):
        for filename in ['class-ktk-storefront-catalog-avif.php', 'class-ktk-storefront-product-responsive.php']:
            name = 'plugins/ktk-storefront/includes/' + filename
            original = (ROOT / 'staging/wp-content' / name).read_bytes()
            promoted = builder.environment_variant(name, original)
            self.assertNotEqual(original, promoted)
            self.assertEqual(promoted.replace(builder.PRODUCTION.encode(), builder.STAGING.encode()).replace(b'/store2', b'/staging/store2'), original)
            for guard in [b'HTTP_COOKIE', b'HTTP_AUTHORIZATION', b'HTTP_ORIGIN', b'is_user_logged_in']:
                self.assertEqual(original.count(guard), promoted.count(guard))

    def test_production_public_guards_retain_the_staging_test_analytics_method(self):
        plugin = ROOT/'staging/wp-content/plugins/ktk-storefront'
        source = (plugin/'includes/class-ktk-storefront.php').read_bytes()
        result = builder.environment_variant('plugins/ktk-storefront/includes/class-ktk-storefront.php', source)
        start = source.index(b'\tpublic static function staging_ga4_purchase_config() {')
        end = source.index(b'\n\t}',start)+len(b'\n\t}')
        self.assertIn(source[start:end],result)
        self.assertIn(b"home_url( '/' ) === 'https://krawlthroughkrakow.com/'",result)
        self.assertIn(b"'#^/store(?:/",result)
        for key in [b'STRIPE',b'AW-956184209',b'GTM-PHXGRZ']:
            self.assertEqual(source.count(key),result.count(key))

    def test_complete_candidate_rebinds_manifest_and_enables_only_production_images(self):
        directory = Path(tempfile.mkdtemp(prefix='ktk-production-storefront-'))
        try:
            live = directory/'live'; destination = directory/'candidate'
            mu = ROOT/'staging/wp-content/mu-plugins'
            protected = {}
            for name in ['ktk-consent.php','ktk-consent-assets/notice.html','ktk-consent-assets/consent.css','ktk-homepage-assets/montserrat-variable-latin.woff2']:
                protected['mu/'+name] = builder.sha((mu/name).read_bytes())
            for name in builder.TRACKING + [builder.NYE_GUARD]:
                path = live/name; path.parent.mkdir(parents=True,exist_ok=True)
                path.write_bytes((ROOT/'staging/wp-content'/name).read_bytes())
                protected['mu/'+name.removeprefix('mu-plugins/')] = builder.sha(path.read_bytes())
            snapshot = {'after': {'identity': {'home':builder.PRODUCTION,'siteurl':builder.PRODUCTION},'ownedContentFiles':{},'protectedFiles':protected}}
            manifest = builder.prepare(snapshot,live,destination)
            self.assertEqual(manifest['deletions'],[])
            # Staging experiments are not part of a production payload.
            for name in ['ktk-staging-product-cover-preload.php', 'ktk-staging-campaign-cache.php', 'ktk-staging-campaign-cache-context.php', 'ktk-staging-pub-native-optimizers.php']:
                self.assertFalse((destination/'mu-plugins'/name).exists())
                self.assertNotIn('mu-plugins/'+name,json.dumps(manifest))
            script = destination/'plugins/ktk-storefront/assets/storefront.js'
            php_manifest = (destination/'plugins/ktk-storefront/includes/catalog-view-manifest.php').read_text(encoding='utf-8')
            self.assertIn(builder.sha(script.read_bytes()),php_manifest)
            self.assertNotIn(builder.sha((ROOT/'staging/wp-content/plugins/ktk-storefront/assets/storefront.js').read_bytes()),php_manifest)
            for path in destination.rglob('*.php'):
                result = subprocess.run(['php','-l',str(path)],capture_output=True)
                self.assertEqual(result.returncode,0,result.stdout+result.stderr)
            avif = destination/'plugins/ktk-storefront/includes/class-ktk-storefront-product-avif.php'
            content = (destination/'plugins/ktk-storefront/includes/class-ktk-storefront-public-content.php').read_text(encoding='utf-8')
            self.assertIn(builder.sha(avif.read_bytes()),content)
            self.assertIn('/store2/pub-crawl-28/',avif.read_text(encoding='utf-8'))
            self.assertNotIn('/staging/store2/pub-crawl-28/',avif.read_text(encoding='utf-8'))
            styles_path = destination/'plugins/ktk-storefront/includes/catalog-initial-styles-template.php'
            styles_bytes = builder.php_data(styles_path)
            styles = json.loads(styles_bytes)
            manifest_data = json.loads(builder.php_data(destination/'plugins/ktk-storefront/includes/catalog-view-manifest.php'))
            self.assertNotIn(b'krawlthroughkrakow.com/staging/', styles_bytes)
            self.assertEqual(manifest_data['initialStyles']['dataSHA256'], builder.sha(styles_bytes))
            self.assertEqual(manifest_data['initialStyles']['bytes'], len(styles_path.read_bytes()))
            original = json.loads((ROOT/'tools/catalog-style-inputs.json').read_text(encoding='utf-8'))
            for row in styles['styles']:
                self.assertEqual(row['beforeSHA256'], builder.sha(builder.rebase_public_style(original['styles'][row['id']]['css']).encode()))
            for name in builder.TRACKING:
                self.assertEqual((destination/name).read_bytes(),(live/name).read_bytes())
            self.assertEqual((destination/builder.NYE_GUARD).read_bytes(), (live/builder.NYE_GUARD).read_bytes())
            # Execute the existing exact inverse and negative-context font proof
            # against the complete generated production tree, not the staging files.
            proof_root = directory/'native-proof'
            shutil.copytree(destination, proof_root/'staging/wp-content')
            proof_tools = proof_root/'tools/tests'; proof_tools.mkdir(parents=True)
            for name in ['storefront-public-stubs.php','storefront-style-processor-stub.php','test_storefront_product_consent_font.php']:
                text = (ROOT/'tools/tests'/name).read_text(encoding='utf-8')
                if name == 'test_storefront_product_consent_font.php':
                    text = text.replace("$GLOBALS[$key]='https://krawlthroughkrakow.com/';", "$GLOBALS[$key]='https://example.invalid/';")
                text = text.replace(builder.STAGING,builder.PRODUCTION).replace('/staging/store2','/store2')
                (proof_tools/name).write_text(text,encoding='utf-8')
            production_inputs = builder.rebase_public_style(original)
            for row in production_inputs['styles'].values(): row['sha256'] = builder.sha(row['css'].encode())
            (proof_root/'tools/catalog-style-inputs.json').write_text(json.dumps(production_inputs),encoding='utf-8')
            for name in ['ktk-consent.php','ktk-consent-assets/notice.html','ktk-consent-assets/consent.css','ktk-homepage-assets/montserrat-variable-latin.woff2']:
                path = proof_root/'staging/wp-content/mu-plugins'/name; path.parent.mkdir(parents=True,exist_ok=True)
                path.write_bytes((mu/name).read_bytes())
            result = subprocess.run(['php',str(proof_tools/'test_storefront_product_consent_font.php')],capture_output=True)
            self.assertEqual(result.returncode,0,result.stdout+result.stderr)
            self.assertIn(b'passed',result.stdout)
            # Execute the new product outer caller and actual template against
            # the fully transformed production tree. The staging presentation
            # pilot must remain disabled even after the compiler rebinds hashes.
            fixture = (ROOT/'tools/tests/storefront-product-view-fixture.php').read_text(encoding='utf-8')
            fixture = fixture.replace(builder.STAGING,builder.PRODUCTION).replace('/staging/store2','/store2')
            (proof_tools/'storefront-product-view-fixture.php').write_text(fixture,encoding='utf-8')
            probe = {'data': {'kind':'product','product': {'id':28,'slug':'pub-crawl-28','name':'Pub Crawl','price': {'amount':120,'currency':'PLN'},'config':{},'addons':[],'images':[]},'cancellationPolicy':None},'template': {'head':'<title>Owned production fixture</title>'}}
            result = subprocess.run(['php',str(proof_tools/'storefront-product-view-fixture.php')],input=json.dumps(probe).encode(),capture_output=True)
            self.assertEqual(result.returncode,0,result.stdout+result.stderr)
            public = json.loads(result.stdout)
            self.assertFalse(public['rendered']); self.assertIsNone(public['result'])
            self.assertEqual(public['requests'],[]); self.assertTrue(public['templateCacheExact'])
            self.assertNotIn('data-ktk-product-hydration',public['template'])
            self.assertNotIn('id="ktk-storefront-product-bootstrap"',public['template'])
            self.assertIn('id="ktk-storefront-public-content"',public['template'])
            self.assertIn('<div id="ktk-storefront-root" hidden>',public['template'])
            # The fully transformed caller must also keep the experimental modules
            # disabled when a capable WordPress tag processor is present.
            for name in ['storefront-product-module-fixture.php','storefront-module-processor-stub.php']:
                text = (ROOT/'tools/tests'/name).read_text(encoding='utf-8')
                text = text.replace(builder.STAGING,builder.PRODUCTION).replace('/staging/store2','/store2')
                (proof_tools/name).write_text(text,encoding='utf-8')
            result = subprocess.run(['php',str(proof_tools/'storefront-product-module-fixture.php')],input=b'{"core":true}',capture_output=True)
            self.assertEqual(result.returncode,0,result.stdout+result.stderr)
            module = json.loads(result.stdout)
            self.assertEqual(module['scripts'][0][1],builder.PRODUCTION+'wp-content/plugins/ktk-storefront/assets/storefront.js')
            self.assertEqual(module['scripts'][0][3],builder.sha(script.read_bytes())[:12])
            self.assertEqual(module['tag'],module['originalTag'])
            self.assertNotIn('type="module"',module['tag'])
            self.assertEqual(module['requests'],[]); self.assertEqual(module['transients'],[])

            # Run the real positive/negative media and stylesheet contracts on
            # the fully compiled production tree. Digest-only rebinding used
            # to leave three staging byte lengths behind and silently disable
            # these optimizations after URL specialization.
            for fixture_name, prefix, marker in [
                ('test_storefront_product_native_loading.php', 'ktk-product-native-loading-', '.ktk-native-loading-test-owned'),
                ('test_storefront_product_theme_styles.php', 'ktk-product-theme-styles-', '.ktk-theme-test-owned'),
            ]:
                native_root = Path(tempfile.mkdtemp(prefix=prefix)).resolve()
                try:
                    (native_root / marker).write_text(native_root.name, encoding='utf-8')
                    shutil.copytree(proof_root / 'staging/wp-content', native_root / 'staging/wp-content')
                    native_tools = native_root / 'tools/tests'; native_tools.mkdir(parents=True)
                    for name in ['storefront-public-stubs.php', 'storefront-style-processor-stub.php', fixture_name]:
                        text = (ROOT / 'tools/tests' / name).read_text(encoding='utf-8')
                        text = text.replace("'https://krawlthroughkrakow.com/'", "'https://foreign.invalid/'")
                        text = text.replace(builder.STAGING, builder.PRODUCTION).replace('/staging/store2', '/store2')
                        (native_tools / name).write_text(text, encoding='utf-8')
                    (native_root / 'tools/catalog-style-inputs.json').write_text(json.dumps(production_inputs), encoding='utf-8')
                    (native_tools / 'fixtures').mkdir()
                    shutil.copyfile(ROOT / 'tools/tests/fixtures/product-theme-styles.json', native_tools / 'fixtures/product-theme-styles.json')
                    result = subprocess.run(['php', str(native_tools / fixture_name)], capture_output=True)
                    self.assertEqual(result.returncode, 0, (result.stdout + result.stderr).decode(errors='replace')[:2000])
                    witness = json.loads(result.stdout)
                    self.assertTrue(witness['passed']); self.assertGreater(witness['checks'], 30)
                finally:
                    self.assertEqual(native_root.parent, Path(tempfile.gettempdir()).resolve())
                    self.assertTrue(native_root.name.startswith(prefix))
                    shutil.rmtree(native_root)

        finally:
            self.assertEqual(directory.parent,Path(tempfile.gettempdir()).resolve())
            self.assertTrue(directory.name.startswith('ktk-production-storefront-'))
            shutil.rmtree(directory)

if __name__ == '__main__': unittest.main()
