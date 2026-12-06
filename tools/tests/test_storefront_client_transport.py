"""Actual standalone PHP HTTP/decoding/fallback contracts; loopback and owned fixtures only."""
from pathlib import Path
import contextlib,gzip,hashlib,http.client,importlib.util,json,os,shutil,socket,subprocess,tempfile,time,unittest

ROOT=Path(__file__).resolve().parents[2]
ASSETS=ROOT/'staging/wp-content/plugins/ktk-storefront/assets'
spec=importlib.util.spec_from_file_location('client_transport_builder',ROOT/'tools/build-storefront-transport.py')
builder=importlib.util.module_from_spec(spec);spec.loader.exec_module(builder)
PATH='/staging/wp-content/plugins/ktk-storefront/assets/storefront.js?ver=9c3686ca8fd6'
NAMES=['storefront.js',*builder.SIDECARS,'storefront-precompressed.php','.htaccess']
sha=lambda b:hashlib.sha256(b).hexdigest()

class Profile:
    def __enter__(self):
        self.parent=Path(tempfile.gettempdir()).resolve()
        self.root=Path(tempfile.mkdtemp(prefix='ktk-client-transport-',dir=self.parent)).resolve()
        for name in NAMES:shutil.copyfile(ASSETS/name,self.root/name)
        # This router models only rewrite selection. Native LiteSpeed/Cloudflare
        # checks remain separately required; it does not pretend to execute Apache.
        router=r'''<?php
$p=parse_url($_SERVER['REQUEST_URI'],PHP_URL_PATH);
$original='/staging/wp-content/plugins/ktk-storefront/assets/storefront.js';
if($p===$original&&($_SERVER['QUERY_STRING']??'')==='ver=9c3686ca8fd6'
 &&($_SERVER['HTTP_HOST']??'')==='krawlthroughkrakow.com'
 &&in_array($_SERVER['REQUEST_METHOD'],['GET','HEAD'],true)&&empty($_SERVER['HTTP_RANGE'])&&empty($_SERVER['HTTP_IF_RANGE'])) {
 require __DIR__.'/storefront-precompressed.php';return;
}
if($p==='/staging/wp-content/plugins/ktk-storefront/assets/storefront-precompressed.php') {
 require __DIR__.'/storefront-precompressed.php';return;
}
if($p===$original) {
 header('Content-Type: application/javascript; charset=UTF-8');header('X-Fixture-Static-Dispatch: 1');
 $b=file_get_contents(__DIR__.'/storefront.js');header('Content-Length: '.strlen($b));if($_SERVER['REQUEST_METHOD']!=='HEAD')echo $b;return;
}
http_response_code(404);header('Cache-Control: no-store');echo 'Not found';
'''
        (self.root/'router.php').write_text(router,encoding='utf-8')
        with socket.socket()as sock:sock.bind(('127.0.0.1',0));self.port=sock.getsockname()[1]
        self.log=(self.root/'php-server.log').open('wb')
        self.process=subprocess.Popen(['php','-S','127.0.0.1:'+str(self.port),'router.php'],cwd=self.root,stdout=subprocess.DEVNULL,stderr=self.log)
        for _ in range(60):
            try:
                with socket.create_connection(('127.0.0.1',self.port),timeout=.1):return self
            except OSError:time.sleep(.05)
        self.__exit__(None,None,None);raise AssertionError('Owned loopback PHP did not start')

    def __exit__(self,*args):
        self.process.terminate();self.process.wait(timeout=10);self.log.close()
        assert self.root.parent==self.parent and self.root.name.startswith('ktk-client-transport-')
        shutil.rmtree(self.root)

    def request(self,path=PATH,method='GET',headers=None):
        c=http.client.HTTPConnection('127.0.0.1',self.port,timeout=10)
        c.request(method,path,headers={'Host':'krawlthroughkrakow.com',**(headers or {})})
        r=c.getresponse();body=r.read(1000001);h={k.lower():v for k,v in r.getheaders()};c.close()
        return r.status,h,body

    @contextlib.contextmanager
    def damage(self,name,body):
        p=self.root/name;original=p.read_bytes()
        if body is None:p.unlink()
        else:p.write_bytes(body)
        try:yield
        finally:
            if p.is_symlink():p.unlink()
            p.write_bytes(original)

class ClientTransportTests(unittest.TestCase):
    def test_exact_decoding_and_reproducible_compiled_metadata(self):
        payload=builder.compile_payload()
        self.assertEqual(set(payload),{*builder.SIDECARS,'storefront-precompressed.php','.htaccess'})
        for name,body in payload.items():self.assertEqual(body,(ASSETS/name).read_bytes())
        self.assertEqual(sha((ASSETS/'storefront.js').read_bytes()),builder.ORIGINAL_SHA)
        self.assertEqual(len(payload[builder.SIDECARS[0]]),112866)
        self.assertNotIn(b'no-transform',payload['storefront-precompressed.php'].split(b"header('Cache-Control: public",1)[1].split(b"\n",1)[0])

    def test_actual_php_identity_brotli_gzip_and_head(self):
        raw=(ASSETS/'storefront.js').read_bytes()
        with Profile()as p:
            for encoding in ['identity','br','gzip']:
                s,h,b=p.request(headers={'Accept-Encoding':encoding})
                self.assertEqual(s,200);self.assertEqual(h['content-type'],'application/javascript; charset=UTF-8')
                self.assertEqual(h.get('content-encoding','identity'),encoding)
                self.assertEqual(h['vary'],'Accept-Encoding');self.assertNotIn('set-cookie',h)
                self.assertEqual(h['cache-control'],'public, max-age=31536000, immutable')
                if encoding=='br':
                    decoded=subprocess.run(['node','-e',"process.stdout.write(require('node:zlib').brotliDecompressSync(require('node:fs').readFileSync(0),{maxOutputLength:1000000}))"],input=b,capture_output=True,check=True,timeout=15).stdout
                elif encoding=='gzip':decoded=gzip.decompress(b)
                else:decoded=b
                self.assertEqual(decoded,raw);self.assertEqual(h['etag'],'"'+sha(b)+'"')
                hs,hh,hb=p.request(method='HEAD',headers={'Accept-Encoding':encoding})
                self.assertEqual((hs,hb),(200,b''));self.assertEqual(int(hh['content-length']),len(b))

    def test_actual_conditionals_dates_and_uncached_errors(self):
        with Profile()as p:
            for encoding in ['identity','br','gzip']:
                _,h,_=p.request(headers={'Accept-Encoding':encoding});tag=h['etag']
                for headers,status in [({'If-None-Match':tag},304),({'If-None-Match':'W/'+tag},304),({'If-Match':'"wrong"'},412),({'If-Match':'W/'+tag},412),({'If-Match':tag},200),({'If-Modified-Since':'Sat, 05 Dec 2026 20:00:00 GMT'},304),({'If-Unmodified-Since':'Fri, 04 Dec 2026 20:00:00 GMT'},412)]:
                    s,h,b=p.request(headers={'Accept-Encoding':encoding,**headers});self.assertEqual(s,status)
                    if status==304:self.assertFalse(b);self.assertNotIn('content-length',h)
                    if status==412:self.assertIn('no-store',h['cache-control']);self.assertNotIn('content-encoding',h)
            for ae,status in [('br;q=0,gzip;q=0,identity;q=0',406),('br;q=0,br;q=1',400),('br;q=1.1',400),('gzip;q=-1',400),('x'*1025,400)]:
                s,h,_=p.request(headers={'Accept-Encoding':ae});self.assertEqual(s,status);self.assertIn('no-store',h['cache-control'])

    def test_changed_and_missing_sources_fall_back_to_actual_static_bytes(self):
        with Profile()as p:
            for name in ['storefront.js',*builder.SIDECARS]:
                raw=(p.root/name).read_bytes();encoding='gzip'if name.endswith('.gz')else'br'
                for damaged in [None,raw+b'X',bytes([raw[0]^1])+raw[1:]]:
                    with p.damage(name,damaged):
                        s,h,_=p.request(headers={'Accept-Encoding':encoding})
                        self.assertEqual(s,307);self.assertIn('no-store',h['cache-control']);self.assertEqual(h['location'],PATH+'&ktk_original=1')
                        if name!='storefront.js'or damaged is not None:
                            s,h,b=p.request(h['location']);self.assertEqual(s,200);self.assertEqual(b,(p.root/'storefront.js').read_bytes())

    def test_same_content_symlink_dependencies_are_refused(self):
        exercised=0
        with Profile()as p:
            for name in ['storefront.js',*builder.SIDECARS]:
                original=(p.root/name).read_bytes();target=p.root/('actual-'+name);target.write_bytes(original)
                try:
                    with p.damage(name,None):
                        try:os.symlink(target,p.root/name)
                        except OSError:
                            if os.name=='nt':self.skipTest('Native Windows privilege cannot create a test symlink; Linux must execute all three')
                            raise
                        s,h,_=p.request(headers={'Accept-Encoding':'gzip'if name.endswith('.gz')else'br'})
                        self.assertEqual(s,307);self.assertIn('no-store',h['cache-control']);exercised+=1
                finally:target.unlink()
        self.assertEqual(exercised,3)

    def test_future_queries_ranges_and_other_hosts_keep_static_dispatch(self):
        raw=(ASSETS/'storefront.js').read_bytes()
        with Profile()as p:
            for query in ['', '?ver=future','?ver=9c3686ca8fd6&ktk_original=1','?ver=9c3686ca8fd6&extra=1']:
                s,h,b=p.request(PATH.split('?')[0]+query);self.assertEqual((s,b),(200,raw));self.assertEqual(h['x-fixture-static-dispatch'],'1')
            for headers in [{'Range':'bytes=0-31'},{'If-Range':'"previous"'},{'Host':'other.example'}]:
                s,h,b=p.request(headers=headers);self.assertEqual((s,b),(200,raw));self.assertEqual(h['x-fixture-static-dispatch'],'1')
            direct=PATH.replace('storefront.js','storefront-precompressed.php')
            for method,status in [('GET',403),('HEAD',403),('POST',405)]:
                s,h,_=p.request(direct,method);self.assertEqual(s,status);self.assertIn('no-store',h['cache-control'])
        ht=(ASSETS/'.htaccess').read_text(encoding='utf-8')
        for guard in ['%{HTTP_HOST} ^krawlthroughkrakow[.]com$','%{REQUEST_URI} ^/staging/wp-content/plugins/ktk-storefront/assets/storefront[.]js$','%{QUERY_STRING} ^ver=9c3686ca8fd6$','%{HTTP:Range} ^$','%{HTTP:If-Range} ^$']:
            self.assertIn('RewriteCond '+guard,ht)

    def test_builder_refuses_unreviewed_or_linked_inputs_before_writing(self):
        parent=Path(tempfile.gettempdir()).resolve();owned=Path(tempfile.mkdtemp(prefix='ktk-client-build-',dir=parent)).resolve()
        try:
            names=['tools/fixtures/storefront-client-transport.json','tools/storefront-transport-template.php','tools/storefront-transport.htaccess',*[builder.PREFIX+n for n in ['storefront.js',*builder.SIDECARS]]]
            for name in names:
                dst=owned/name;dst.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(ROOT/name,dst)
            self.assertEqual(builder.compile_payload(owned),builder.compile_payload())
            path=owned/(builder.PREFIX+'storefront.js');original=path.read_bytes();path.write_bytes(original+b'X')
            with self.assertRaisesRegex(ValueError,'Original source changed'):builder.compile_payload(owned)
            path.write_bytes(original)
            path=owned/(builder.PREFIX+builder.SIDECARS[0]);original=path.read_bytes();path.write_bytes(original+b'X')
            with self.assertRaisesRegex(ValueError,'Reviewed sidecar changed'):builder.compile_payload(owned)
            path.write_bytes(original)
            recipe=owned/'tools/fixtures/storefront-client-transport.json';r=json.loads(recipe.read_text(encoding='utf-8'));r['representations']['identity']['file']='../private.php';recipe.write_text(json.dumps(r),encoding='utf-8')
            with self.assertRaisesRegex(ValueError,'Closed identity representation'):builder.compile_payload(owned)
        finally:
            self.assertEqual(owned.parent,parent);self.assertTrue(owned.name.startswith('ktk-client-build-'));shutil.rmtree(owned)

if __name__=='__main__':unittest.main()
