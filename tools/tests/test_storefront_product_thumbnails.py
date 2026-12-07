"""Optional thumbnail integrity, real PHP enqueue, and atomic recovery contracts."""
from pathlib import Path
import hashlib
import json
import shutil
import struct
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]
PLUGIN = ROOT / 'staging/wp-content/plugins/ktk-storefront'
RECIPE = json.loads((ROOT / 'tools/fixtures/product-thumbnail-images.json').read_text(encoding='utf-8'))
RUNTIME = json.loads((PLUGIN / 'includes/product-thumbnail-images.json').read_text(encoding='utf-8'))
AVIF = json.loads((PLUGIN / 'includes/product-avif-images.json').read_text(encoding='utf-8'))
FILES = {v['path']: v for image in RECIPE['images'].values() for v in image['variants'] + image.get('avifVariants', [])}
BASELINE_BYTES = (ROOT / 'tools/fixtures/product-thumbnail-before-20261207.json').read_bytes()
BASELINE = json.loads(BASELINE_BYTES)


class ThumbnailTests(unittest.TestCase):
    def test_exact_smaller_assets_originals_and_profiles(self):
        original = json.loads((ROOT / 'tools/fixtures/product-image-sizes.json').read_text(encoding='utf-8'))
        self.assertEqual(list(RECIPE['images']), list(original['images']))
        self.assertEqual(len(FILES), 32)
        self.assertEqual(hashlib.sha256(BASELINE_BYTES).hexdigest(), '1d8a4eae48bc835376dfc7893f551792e3f41873fb06ab6cc60ab0081be7b469')
        for index, (url, image) in enumerate(RECIPE['images'].items()):
            self.assertEqual(image['sourceSHA256'], original['images'][url]['sha256'])
            self.assertEqual([v['width'] for v in image['variants']], [160, 240, 480])
            expected = {
                'type': 'image/avif' if index < 6 else 'image/webp',
                'variants': [{'path': v['path'], 'width': v['width']} for v in image['variants']],
            }
            if index >= 6:
                expected['avifVariants'] = [{'path': v['path'], 'width': v['width']} for v in image['avifVariants']]
                self.assertEqual(image['variants'], BASELINE['images'][url]['variants'])
            self.assertEqual(RUNTIME['images'][url], expected)
            for v in image['variants']:
                raw = (PLUGIN / 'assets' / v['path']).read_bytes()
                self.assertEqual(raw, (PLUGIN / 'frontend/public' / v['path']).read_bytes())
                self.assertEqual(len(raw), v['bytes'])
                self.assertEqual(hashlib.sha256(raw).hexdigest(), v['sha256'])
                self.assertLess(len(raw), v['previousCandidateBytes'])
                if index < 6:
                    self.assertEqual(raw[4:8], b'ftyp')
                    at = raw.index(b'ispe')
                    self.assertEqual(struct.unpack('>II', raw[at + 8:at + 16]), (v['width'], v['height']))
                else:
                    self.assertEqual(raw[:4], b'RIFF')
                    self.assertEqual(raw[8:12], b'WEBP')
                    # Preserve the source's exact sRGB profile, without a colour conversion.
                    at = raw.index(b'ICCP')
                    size = struct.unpack('<I', raw[at + 4:at + 8])[0]
                    profile = raw[at + 8:at + 8 + size]
                    self.assertEqual(size, image['sourceICCBytes'])
                    self.assertEqual(hashlib.sha256(profile).hexdigest(), image['sourceICCSHA256'])

    def test_optional_avif_assets_preserve_profile_dimensions_and_quality_evidence(self):
        for url, image in list(RECIPE['images'].items())[6:]:
            previous = {v['width']: v for v in BASELINE['images'][url]['variants']}
            larger = json.loads((ROOT / 'tools/fixtures/product-image-sizes.json').read_bytes())
            previous[360] = next(v for v in larger['images'][url]['variants'] if v['width'] == 360)
            self.assertEqual([v['width'] for v in image['avifVariants']], [160, 240, 360, 480])
            old = (PLUGIN / 'assets' / image['variants'][0]['path']).read_bytes()
            at = old.index(b'ICCP'); size = struct.unpack('<I', old[at + 4:at + 8])[0]
            profile = old[at + 8:at + 8 + size]
            for v in image['avifVariants']:
                raw = (PLUGIN / 'assets' / v['path']).read_bytes()
                self.assertEqual(raw, (PLUGIN / 'frontend/public' / v['path']).read_bytes())
                self.assertEqual(hashlib.sha256(raw).hexdigest(), v['sha256'])
                self.assertEqual(raw[4:8], b'ftyp')
                at = raw.index(b'ispe')
                self.assertEqual(struct.unpack('>II', raw[at + 8:at + 16]), (v['width'], v['height']))
                self.assertIn(profile, raw)
                self.assertLess(len(raw), previous[v['width']]['bytes'])
                self.assertEqual(v['previousThumbnailSHA256'], previous[v['width']]['sha256'])
                self.assertGreaterEqual(v['PSNR'], v['previousThumbnailPSNR'])

    def php_case(self, context=None, damage=None):
        parent = Path(tempfile.gettempdir()).resolve()
        owned = Path(tempfile.mkdtemp(prefix='ktk-thumbnails-', dir=parent)).resolve()
        try:
            includes = ['class-ktk-storefront.php', 'class-ktk-storefront-public-content.php',
                        'class-ktk-storefront-product-avif.php', 'product-avif-images.json',
                        'class-ktk-storefront-product-thumbnails.php', 'product-thumbnail-images.json',
                        'product-image-sizes.json']
            paths = ['includes/' + name for name in includes]
            paths += ['assets/' + v['path'] for image in AVIF['images'].values() for v in image['variants']]
            paths += ['assets/' + name for name in FILES]
            for name in paths:
                dest = owned / name
                dest.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(PLUGIN / name, dest)
            if damage:
                file = owned / damage[0]
                if damage[1] is None:
                    file.unlink()
                else:
                    file.write_bytes(damage[1])
            config = {'home': 'https://krawlthroughkrakow.com/staging/',
                      'site': 'https://krawlthroughkrakow.com/staging/', 'flag': '1',
                      'path': 'pub-crawl-28', 'host': 'krawlthroughkrakow.com',
                      'uri': '/staging/store2/pub-crawl-28/', 'method': 'GET',
                      'admin': False, 'logged': False, **(context or {})}
            php = r'''<?php
define('ABSPATH',__DIR__);define('KTK_STOREFRONT_DIR',__DIR__.'/');
define('KTK_STOREFRONT_URL','https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/');define('KTK_STOREFRONT_VERSION','test');
$c=json_decode(stream_get_contents(STDIN),true);$_SERVER=array('HTTP_HOST'=>$c['host'],'REQUEST_URI'=>$c['uri'],'REQUEST_METHOD'=>$c['method']);
function get_query_var($n){return $GLOBALS['c'][$n==='ktk_storefront'?'flag':'path'];}
function home_url($p){return $GLOBALS['c']['home'].ltrim($p,'/');}function site_url($p){return $GLOBALS['c']['site'].ltrim($p,'/');}
function is_admin(){return $GLOBALS['c']['admin'];}function is_user_logged_in(){return $GLOBALS['c']['logged'];}
function esc_url_raw($s){return $s;}function sanitize_text_field($s){return $s;}
function rest_url($s){return home_url('/wp-json/').$s;}function wp_enqueue_style(...$a){}function wp_enqueue_script(...$a){}
function wp_json_encode($v){return json_encode($v,JSON_THROW_ON_ERROR);}
function wp_add_inline_script($h,$s,$p){$GLOBALS['inline']=$s;}
require __DIR__.'/includes/class-ktk-storefront.php';
$before=KTK_Storefront_Public_Content::avif_gallery_ready();$data=KTK_Storefront::product_thumbnail_images();
KTK_Storefront::enqueue_assets();$inline=$GLOBALS['inline']??'';
$config=$inline!==''?json_decode(substr($inline,strlen('window.KTK_STOREFRONT = '),-1),true):null;
echo json_encode(array('avifReady'=>$before,'data'=>$data,'config'=>$config),JSON_THROW_ON_ERROR);
'''
            file = owned / 'case.php'
            file.write_text(php, encoding='utf-8')
            result = subprocess.run(['php', str(file)], input=json.dumps(config), text=True,
                                    capture_output=True, check=True)
            return json.loads(result.stdout)
        finally:
            self.assertEqual(owned.parent, parent)
            self.assertTrue(owned.name.startswith('ktk-thumbnails-'))
            shutil.rmtree(owned)

    def test_actual_php_page_config_only_adds_optional_metadata(self):
        for context in [{}, {'method': 'HEAD'}, {'uri': '/staging/store2/pub-crawl-28/?utm_source=test'}]:
            with self.subTest(context=context):
                d = self.php_case(context)
                self.assertTrue(d['avifReady'])
                self.assertEqual(d['data'], RUNTIME)
                self.assertEqual(d['config']['publicGalleryThumbnails'], RUNTIME)
                self.assertTrue(d['config']['publicGalleryAvif'])

    def test_utility_production_auth_and_other_method_contexts_have_no_new_metadata(self):
        for context in [{'path': 'cart'}, {'path': 'nye-pub-crawl-32'}, {'flag': '0'},
                        {'home': 'https://krawlthroughkrakow.com/'}, {'site': 'https://krawlthroughkrakow.com/'},
                        {'uri': '/store2/pub-crawl-28/'}, {'host': 'example.com'}, {'method': 'POST'},
                        {'logged': True}, {'admin': True}]:
            with self.subTest(context=context):
                d = self.php_case(context)
                self.assertIsNone(d['data'])
                self.assertNotIn('publicGalleryThumbnails', d['config'] or {})

    def test_missing_or_changed_dependency_keeps_existing_gallery_atomically(self):
        names = ['includes/class-ktk-storefront-product-thumbnails.php',
                 'includes/product-thumbnail-images.json', 'includes/product-image-sizes.json',
                 'assets/' + next(iter(FILES)), 'assets/' + next(reversed(FILES)),
                 'assets/' + next(reversed(RECIPE['images'].values()))['variants'][-1]['path']]
        for name in names:
            for raw in [None, b'<?php throw new Exception("must never execute");']:
                with self.subTest(path=name, missing=raw is None):
                    d = self.php_case(damage=(name, raw))
                    self.assertTrue(d['avifReady'])
                    self.assertIsNone(d['data'])
                    self.assertNotIn('publicGalleryThumbnails', d['config'])
                    self.assertTrue(d['config']['publicGalleryAvif'])


if __name__ == '__main__':
    unittest.main()
