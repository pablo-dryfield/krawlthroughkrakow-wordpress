"""Offline image-hint guards; actual native WordPress parsing is verified separately.

Only the fixture copy's one native-context SHA is rebound to a tiny healthy
context. The whole-source inverse is asserted. Real storefront bundle validation,
four AVIF bodies and the strict existing attribution validator remain unchanged.
DOM traversal is an explicit test adapter, never a native-parser certification.
"""
import hashlib
from html.parser import HTMLParser
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
import unittest
from urllib.parse import parse_qsl

ROOT=Path(__file__).resolve().parents[2]
MU=ROOT/'staging/wp-content/mu-plugins'
SOURCE=MU/'ktk-staging-product-cover-preload.php'
CARRIER=Path(__file__).with_name('staging-product-cover-fixture.php')
sha=lambda b:hashlib.sha256(b).hexdigest()

class Tags(HTMLParser):
    def __init__(self,text):
        super().__init__(convert_charrefs=True);self.tags=[];self.feed(text)
    def handle_starttag(self,tag,attrs):self.tags.append((tag,dict(attrs),self.get_starttag_text()))

class StagingProductCoverPreloadTests(unittest.TestCase):
    viewport='<meta name="viewport" content="width=device-width, initial-scale=1">'

    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory(prefix='ktk-cover-guard-')
        self.addCleanup(self.tmp.cleanup)
        self.root=Path(self.tmp.name)/'staging';self.mu=self.root/'wp-content/mu-plugins';self.mu.mkdir(parents=True)
        self.context=self.mu/'ktk-staging-campaign-cache-context.php'
        self.context_body=b'<?php\nfunction ktk_staging_campaign_cache_context_ready(){return true;}\n'
        self.context.write_bytes(self.context_body)
        source=SOURCE.read_bytes();actual=sha((MU/self.context.name).read_bytes()).encode()
        self.assertEqual(source.count(actual),1)
        variant=source.replace(actual,sha(self.context_body).encode())
        self.assertEqual(variant.replace(sha(self.context_body).encode(),actual),source)
        (self.mu/SOURCE.name).write_bytes(variant)
        self.pins=dict(re.findall(r"'(product-images/[^']+)'=>'([a-f0-9]{64})'",source.decode()))
        self.assertEqual(len(self.pins),4)
        for name,digest in self.pins.items():
            body=(ROOT/'staging/wp-content/plugins/ktk-storefront/assets'/name).read_bytes()
            self.assertEqual(sha(body),digest)
            target=self.root/'wp-content/plugins/ktk-storefront/assets'/name
            target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(body)
        run=subprocess.run(['php',str(CARRIER)],input=b'{"mode":"document"}',capture_output=True,timeout=15)
        self.assertEqual(run.returncode,0,run.stderr.decode(errors='replace'))
        stage=json.loads(run.stdout)['stage']
        entry=json.loads((ROOT/'staging/wp-content/plugins/ktk-storefront/assets/product-client.json').read_bytes())['entry']
        self.document='<!DOCTYPE html><html><head><meta charset="UTF-8">'+self.viewport+'<link rel="canonical" href="https://krawlthroughkrakow.com/staging/store2/pub-crawl-28/"></head><body><div id="ktk-storefront-root" data-ktk-product-hydration="1"><h1>Unchanged product</h1><div class="ktk-gallery__stage">'+stage+'</div></div><form><label>Existing field<input name="unchanged"></label></form><script type="module" src="https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/assets/'+entry+'"></script></body></html>'

    def case(self,text=None,**args):
        before=self.document if text is None else text
        run=subprocess.run(['php',str(CARRIER)],input=json.dumps({'root':self.root.as_posix(),'html':before,**args}).encode(),capture_output=True,timeout=15)
        self.assertEqual(run.returncode,0,run.stderr.decode(errors='replace')[:1500])
        self.assertEqual(run.stderr,b'')
        facts=json.loads(run.stdout)
        self.assertTrue(facts['globalsExact']);self.assertTrue(facts['idempotent']);self.assertTrue(facts['hookBufferOnce'])
        self.assertEqual(facts['hooks'],[['template_redirect',['KTK_Staging_Cover_Preload','begin'],-9]])
        return facts['html']

    def test_recognized_returning_cookie_gets_same_hint_with_no_cache_flag_preserved(self):
        cookies={'ktk_consent_staging_choice_v1':'1','ktk_consent_staging_v1':'owned-fixture'}
        raw='ktk_consent_staging_choice_v1=1; ktk_consent_staging_v1=owned-fixture'
        clean=self.case()
        for flag in [False,True]:
            self.assertEqual(self.case(cookies=cookies,server={'HTTP_COOKIE':raw},flags={'DONOTCACHEPAGE':flag}),clean)
        self.assertEqual(self.case(cookies=cookies,server={'HTTP_COOKIE':raw,'HTTP_X_WP_NONCE':'owned-fixture'}),self.document)

    def test_inserted_hint_matches_actual_picture_and_preserves_every_other_byte(self):
        after=self.case();self.assertNotEqual(after,self.document)
        link=next((a,raw)for t,a,raw in Tags(after).tags if t=='link'and a.get('id')=='ktk-pub-crawl-cover-preload')
        source=next(a for t,a,_ in Tags(after).tags if t=='source')
        attrs,raw=link
        self.assertEqual(attrs,{'id':'ktk-pub-crawl-cover-preload','rel':'preload','as':'image','type':'image/avif','imagesrcset':source['srcset'],'imagesizes':source['sizes'],'fetchpriority':'high'})
        self.assertEqual(after.replace(raw,''),self.document)
        self.assertEqual(after.index(raw),after.index(self.viewport)+len(self.viewport))
        self.assertEqual(self.case(after),after)

    def test_registered_hook_runs_once_and_matches_direct_transform(self):
        after=self.case(mode='hook');self.assertNotEqual(after,self.document)
        self.assertEqual(after,self.case())

    def test_methods_slashes_and_existing_strict_attribution_contract(self):
        expected=self.case()
        for method in ['GET','HEAD']:
            for path in ['/staging/store2/pub-crawl-28','/staging/store2/pub-crawl-28/']:
                self.assertEqual(self.case(server={'REQUEST_METHOD':method,'REQUEST_URI':path}),expected)
        for raw in ['utm_source=google&ad_id=9876543210123456789','utm_term=O%27Reilly+%2B+%25&ad_id=1','utm_source=Krak%C3%B3w&fbclid=fixture','utm_source=&ad_id=1','ad_id=']:
            self.assertEqual(self.case(server={'REQUEST_URI':'/staging/store2/pub-crawl-28/?'+raw,'QUERY_STRING':raw},get=dict(parse_qsl(raw,keep_blank_values=True))),expected)

    def test_production_private_requests_and_error_responses_retain_every_byte(self):
        contexts=[{'home':'https://krawlthroughkrakow.com/'},{'site':'https://krawlthroughkrakow.com/'},{'pluginURL':'https://krawlthroughkrakow.com/wp-content/plugins/ktk-storefront/'},{'consentEnabled':False},{'query':{'ktk_storefront':'0'}},{'query':{'ktk_storefront_path':'cart'}},{'admin':True},{'logged':True},{'cookies':{'fixture':'value'}},{'post':{'fixture':'value'}},{'missingParser':True}]
        contexts +=[{'status':x}for x in [302,404,500]]
        contexts +=[{'flags':{f:True}}for f in ['DONOTCACHEPAGE','DOING_AJAX','REST_REQUEST','WP_ADMIN']]
        contexts +=[{'server':{h:'fixture'}}for h in ['HTTP_COOKIE','HTTP_AUTHORIZATION','REDIRECT_HTTP_AUTHORIZATION','HTTP_X_WP_NONCE','PHP_AUTH_USER','PHP_AUTH_PW','REMOTE_USER','HTTP_ORIGIN']]
        contexts +=[{'server':{k:v}}for k,v in [('HTTP_HOST','www.krawlthroughkrakow.com'),('REQUEST_METHOD','POST'),('REQUEST_URI','/store2/pub-crawl-28/'),('REQUEST_URI','/staging/store2/nye-pub-crawl-32/')]]
        for context in contexts:
            with self.subTest(context=context):self.assertEqual(self.case(**context),self.document)

    def test_ambiguous_malformed_or_incoherent_queries_retain_every_byte(self):
        for raw in ['unknown=1','ad_id=a&ad_id=b','utm%5Fsource=x&ad_id=1','utm_source%5B%5D=x&ad_id=1','ad_id','ad_id=%FF','ad_id=%0A','ad_id=%GG','ad_id=a b','ad_id=a;z','ad_id='+('a'*1025)]:
            with self.subTest(raw=raw[:90]):
                self.assertEqual(self.case(server={'REQUEST_URI':'/staging/store2/pub-crawl-28/?'+raw,'QUERY_STRING':raw},get=dict(parse_qsl(raw,keep_blank_values=True))),self.document)
        self.assertEqual(self.case(server={'QUERY_STRING':'ad_id=1'},get={'ad_id':'1'}),self.document)
        self.assertEqual(self.case(server={'REQUEST_URI':'/staging/store2/pub-crawl-28/?ad_id=1','QUERY_STRING':'ad_id=1'},get={'ad_id':1}),self.document)

    def test_unknown_picture_duplicate_hint_and_nonhydrated_markup_are_unchanged(self):
        before=self.document
        variants=[before.replace('data-ktk-product-hydration="1"','data-ktk-product-hydration="0"'),before.replace('image/avif','image/webp'),before.replace('sizes="','sizes="changed-',1),before.replace('fetchPriority="high"','fetchPriority="low"'),before.replace('alt="Pub Crawl experience"','alt="changed"'),before.replace('type="module"','type="text/javascript"'),before.replace(self.viewport,''),before.replace(self.viewport,self.viewport+self.viewport),before.replace('</head>','<link rel="preload" as="image" href="https://example.test/other.avif"></head>'),before.replace('</head>','<link id="ktk-pub-crawl-cover-preload"></head>'),'x'*2097153]
        for i,text in enumerate(variants):
            with self.subTest(i=i):
                self.assertNotEqual(text,before)
                self.assertEqual(self.case(text),text)

    def test_changed_missing_and_false_context_fail_closed_with_healthy_control(self):
        self.assertNotEqual(self.case(),self.document)
        for body in [None,self.context_body+b'/* changed */',self.context_body.replace(b'return true',b'return false')]:
            try:
                if body is None:self.context.unlink()
                else:self.context.write_bytes(body)
                self.assertEqual(self.case(),self.document)
            finally:self.context.write_bytes(self.context_body)

    def test_each_missing_or_changed_real_image_fails_closed(self):
        self.assertNotEqual(self.case(),self.document)
        for name in self.pins:
            path=self.root/'wp-content/plugins/ktk-storefront/assets'/name;body=path.read_bytes()
            for altered in [None,b'changed fixture image']:
                try:
                    if altered is None:path.unlink()
                    else:path.write_bytes(altered)
                    self.assertEqual(self.case(),self.document)
                finally:path.write_bytes(body)

    def test_equal_byte_symlinks_fail_after_positive_control(self):
        self.assertNotEqual(self.case(),self.document)
        for path in [self.context,self.root/'wp-content/plugins/ktk-storefront/assets'/next(iter(self.pins))]:
            body=path.read_bytes();target=path.with_name(path.name+'.equal-byte-target');target.write_bytes(body)
            try:
                path.unlink()
                try:path.symlink_to(target)
                except OSError as error:self.skipTest('Host cannot create fixture symlinks: '+str(error))
                self.assertEqual(sha(path.read_bytes()),sha(body));self.assertEqual(self.case(),self.document)
            finally:
                if path.exists()or path.is_symlink():path.unlink()
                path.write_bytes(body)

    def test_application_uses_exact_original_native_context_without_a_test_bypass(self):
        source=SOURCE.read_text(encoding='utf-8');context=MU/'ktk-staging-campaign-cache-context.php'
        self.assertIn("CONTEXT_SHA256 = '"+sha(context.read_bytes())+"'",source)
        self.assertIn('ktk_staging_campaign_cache_context_ready()',source)
        self.assertNotIn('wp-rocket-config/',source)
        self.assertNotIn('$_GET =',source);self.assertNotIn('$_SERVER[\'QUERY_STRING\'] =',source)
        self.assertNotIn('update_option',source);self.assertNotIn('wp_remote_',source)

if __name__=='__main__':unittest.main()
