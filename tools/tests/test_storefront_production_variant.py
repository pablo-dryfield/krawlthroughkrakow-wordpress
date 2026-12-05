"""Offline production specialization, tracking preservation and image guards."""
import importlib.util, json, shutil, subprocess, tempfile, unittest
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('storefront_production', ROOT/'tools/prepare-storefront-production.py')
builder = importlib.util.module_from_spec(spec); spec.loader.exec_module(builder)

class ProductionVariantTests(unittest.TestCase):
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
        finally:
            self.assertEqual(directory.parent,Path(tempfile.gettempdir()).resolve())
            self.assertTrue(directory.name.startswith('ktk-production-storefront-'))
            shutil.rmtree(directory)

if __name__ == '__main__': unittest.main()
