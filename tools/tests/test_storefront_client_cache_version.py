"""Staging cache recovery URL only; actual enqueue and whole-class inverse, no network."""
from pathlib import Path
import hashlib,json,shutil,subprocess,tempfile,unittest

ROOT=Path(__file__).resolve().parents[2]
PLUGIN=ROOT/'staging/wp-content/plugins/ktk-storefront'
LEGACY_CLIENT=ROOT/'tools/fixtures/storefront-react-9c3686ca8fd6.js'
BLOCK="""		// Retire the staging URL briefly cached with the rejected transport response.
		if ( '9c3686ca8fd6' === $js_version && function_exists( 'site_url' )
			&& home_url( '/' ) === 'https://krawlthroughkrakow.com/staging/'
			&& site_url( '/' ) === 'https://krawlthroughkrakow.com/staging/'
			&& KTK_STOREFRONT_URL === 'https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/' ) {
			$js_version .= '-staging-recovery1';
		}
""".rstrip('\n')

class ClientCacheVersionTests(unittest.TestCase):
    def sources(self, raw=None):
        raw=(PLUGIN/'includes/class-ktk-storefront.php').read_bytes() if raw is None else raw
        helper_hash=hashlib.sha256((PLUGIN/'includes/class-ktk-storefront-product-view.php').read_bytes()).hexdigest()
        # Reuse the complete independently pinned module inverse. It preserves
        # exact mixed line endings and rejects any unrelated renderer mutation.
        javascript="""import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const root=process.argv[1],input=JSON.parse(readFileSync(0,'utf8'));
const {inverseProductModuleRoot}=await import(pathToFileURL(root+'/tools/product-module-root-inverse.mjs'));
process.stdout.write(JSON.stringify(await inverseProductModuleRoot(root,input.code,input.helperSHA256)));
"""
        result=subprocess.run(['node','--input-type=module','-e',javascript,str(ROOT)],
            input=json.dumps({'code':raw.decode('utf-8'),'helperSHA256':helper_hash}).encode(),
            capture_output=True,check=True,timeout=10)
        self.assertFalse(result.stderr,result.stderr.decode(errors='replace'))
        prior=json.loads(result.stdout).encode('utf-8')
        start=prior.index(b'\t/** Optional source-bound initial product; unknown or production requests keep the original output. */')
        end=prior.index(b'\tpublic static function catalog_hydration_html(',start)
        caller=prior[start:end]
        binding=("$expected = '"+helper_hash+"'; // Generated product-view binding.").encode()
        self.assertEqual(caller.count(binding),1)
        self.assertEqual(hashlib.sha256(caller.replace(helper_hash.encode(),b'0'*64)).hexdigest(),
            '321cfd7b10048b24352646b93e669e648b3e8b4d9ec49fe8bb4683f4bb611b82')
        prior=prior[:start]+prior[end:]
        self.assertEqual(hashlib.sha256(prior).hexdigest(),'bd07a409e1b589df4f4253ec8f8fbaf0e2e36567c54537316174a4524a5e00b1')

        def without_recovery_block(source):
            blocks=[b'\n'+BLOCK.encode(),b'\r\n'+BLOCK.replace('\n','\r\n').encode()]
            self.assertEqual(sum(source.count(block)for block in blocks),1)
            block=next(block for block in blocks if block in source)
            return source.replace(block,b'',1)

        actual_before=without_recovery_block(raw)
        # The older cache-version witness is projected only through the two
        # already pinned later additions; its whole historical hash stays exact.
        nl=b'\r\n'if b'\r\n'in prior else b'\n'
        before=without_recovery_block(prior)
        # Retain delivery139's independently inverted four-edit policy snapshot
        # correction while removing only this older cache-recovery URL block.
        # The complete remainder is still pinned, including all booking,
        # transport, attribution, consent and policy code.
        self.assertEqual(before.count(b'product_presentation_eligible'),2)
        # Delivery147 adds only its independently pinned catalogue font method
        # and caller. Remove those exact additions for this older source witness;
        # the historical whole-class hash below must remain unchanged.
        start=before.index(b'\t/** Same optional consent face,')
        end=before.index(b'\tpublic static function public_not_found()',start)
        alias=before[start:end]
        self.assertEqual(hashlib.sha256(alias.replace(nl,b'\n')).hexdigest(),'5020eb4113df0e797c67c795bedd43093a7901284cc838cd92260b33efb0feae')
        historical=before[:start]+before[end:]
        caller=b'\t\t\t\t$html = self::catalog_consent_font_html( $html );'+nl
        self.assertEqual(historical.count(caller),1)
        historical=historical.replace(caller,b'',1)
        catalog_config=b"\t\t$catalog_media = is_callable( array( 'KTK_Storefront_Public_Content', 'catalog_avif_configuration' ) )\n\t\t\t? KTK_Storefront_Public_Content::catalog_avif_configuration() : null;\n\t\tif ( null !== $catalog_media ) { $config['publicCatalogMedia'] = $catalog_media; }\n"
        self.assertEqual(historical.count(catalog_config),1)
        historical=historical.replace(catalog_config,b'',1)
        historical=historical.replace(b'product_presentation_eligible',b'product_request_eligible')
        self.assertEqual(hashlib.sha256(historical).hexdigest(),'872cd2b7477afe95b7c2b8ae78576a5150a8e31c88f46a36c30ab40bd6e06b6d')
        return actual_before,raw

    def test_exact_whole_class_inverse_preserves_all_other_code(self):
        self.sources()
        self.assertEqual(hashlib.sha256(LEGACY_CLIENT.read_bytes()).hexdigest(),'9c3686ca8fd6550b165532ea400c7dfb06ceb824edc4d9da498f244298acd9ca')
        self.assertEqual(hashlib.sha256((PLUGIN/'assets/storefront.js').read_bytes()).hexdigest(),'87a91030acbabd3e5e92f65b14735af6ae127816e9b3fe75574cd419dd24496d')
        self.assertEqual(hashlib.sha256((PLUGIN/'assets/storefront.css').read_bytes()).hexdigest(),'8ba96a4e70fe4d62b73cc40cb48144bf7a611c4bc47f3f7c576cae3105859eef')

    def test_unrelated_current_renderer_change_is_not_hidden_by_historical_projection(self):
        raw=(PLUGIN/'includes/class-ktk-storefront.php').read_bytes()
        changes=[(b'final class KTK_Storefront {',b'final class KTK_Storefront { /* unreviewed */'),
                 (b'Observed WP7.2/Meta5.2.2',b'Observed WP7.3/Meta5.2.2'),
                 (b"'ktk-consent.php' => '4c6554e4d6aaa49c9119262608d704c1064a1d1acf210b036ae3b35c79e14c32'",
                  b"'ktk-consent.php' => '"+b'0'*64+b"'")]
        for before,after in changes:
            changed=raw.replace(before,after,1)
            self.assertNotEqual(changed,raw)
            with self.subTest(before=before),self.assertRaises(subprocess.CalledProcessError):
                self.sources(changed)

    def enqueue(self,source,context=None):
        parent=Path(tempfile.gettempdir()).resolve();owned=Path(tempfile.mkdtemp(prefix='ktk-client-version-',dir=parent)).resolve()
        c={'home':'https://krawlthroughkrakow.com/staging/','site':'https://krawlthroughkrakow.com/staging/','assetURL':'https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/','path':'pub-crawl-28','future':False,'currentClient':False,**(context or {})}
        try:
            (owned/'includes').mkdir();(owned/'assets').mkdir()
            (owned/'includes/class-ktk-storefront.php').write_bytes(source)
            shutil.copyfile(PLUGIN/'includes/class-ktk-storefront-public-content.php',owned/'includes/class-ktk-storefront-public-content.php')
            for name in ['storefront.js','storefront.css']:
                origin=LEGACY_CLIENT if name=='storefront.js'and not c['currentClient']else PLUGIN/'assets'/name
                shutil.copyfile(origin,owned/'assets'/name)
            if c['future']:(owned/'assets/storefront.js').write_bytes(b'/* future reviewed client fixture */\n')
            php=r'''<?php
$c=json_decode(stream_get_contents(STDIN),true,512,JSON_THROW_ON_ERROR);
define('ABSPATH',__DIR__);define('KTK_STOREFRONT_DIR',__DIR__.'/');define('KTK_STOREFRONT_URL',$c['assetURL']);define('KTK_STOREFRONT_VERSION','fixture');
$_SERVER=['REQUEST_METHOD'=>'GET','HTTP_HOST'=>'krawlthroughkrakow.com','QUERY_STRING'=>'','REQUEST_URI'=>'/staging/store2/'.$c['path'].'/'];
function get_query_var($n){return $n==='ktk_storefront'?'1':$GLOBALS['c']['path'];}
function home_url($p='/'){return $GLOBALS['c']['home'].ltrim($p,'/');}function site_url($p='/'){return $GLOBALS['c']['site'].ltrim($p,'/');}
function rest_url($p=''){return home_url('/wp-json/').$p;}function esc_url_raw($v){return $v;}function sanitize_text_field($v){return $v;}
function wp_json_encode($v){return json_encode($v,JSON_THROW_ON_ERROR);}function wp_add_inline_script(...$a){$GLOBALS['inline'][]=$a;}
function wp_enqueue_script(...$a){$GLOBALS['scripts'][]=$a;}function wp_enqueue_style(...$a){$GLOBALS['styles'][]=$a;}
function is_admin(){return false;}
require __DIR__.'/includes/class-ktk-storefront.php';KTK_Storefront::enqueue_assets();
echo json_encode(['scripts'=>$GLOBALS['scripts']??[],'styles'=>$GLOBALS['styles']??[],'inline'=>$GLOBALS['inline']??[]],JSON_THROW_ON_ERROR);
'''
            (owned/'case.php').write_text(php,encoding='utf-8')
            p=subprocess.run(['php',str(owned/'case.php')],input=json.dumps(c).encode(),capture_output=True,check=True,timeout=10)
            self.assertFalse(p.stderr,p.stderr.decode(errors='replace'))
            return json.loads(p.stdout)
        finally:
            self.assertEqual(owned.parent,parent);self.assertTrue(owned.name.startswith('ktk-client-version-'));shutil.rmtree(owned)

    def test_actual_enqueue_only_versions_the_reviewed_staging_client(self):
        before,after=self.sources()
        cases=[({},True),({'path':''},True),({'path':'cart'},True),({'path':'checkout/success'},True),({'home':'https://krawlthroughkrakow.com/','site':'https://krawlthroughkrakow.com/','assetURL':'https://krawlthroughkrakow.com/wp-content/plugins/ktk-storefront/'},False),({'site':'https://other.example/'},False),({'assetURL':'https://other.example/plugin/'},False),({'future':True},False),({'currentClient':True},False)]
        for context,changes in cases:
            with self.subTest(context=context):
                a=self.enqueue(before,context);b=self.enqueue(after,context)
                self.assertEqual(len(a['scripts']),1)
                if changes:
                    self.assertEqual(a['scripts'][0][3],'9c3686ca8fd6')
                    self.assertEqual(b['scripts'][0][3],'9c3686ca8fd6-staging-recovery1')
                    b['scripts'][0][3]=a['scripts'][0][3]
                self.assertEqual(a,b,'Every URL, style, attribution/configuration and other enqueue argument stays exact')

if __name__=='__main__':unittest.main()
