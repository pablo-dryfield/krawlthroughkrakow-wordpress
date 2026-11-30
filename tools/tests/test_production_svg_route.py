"""Actual production-route SVG dispatcher on loopback; no hosting or edge writes."""
import gzip,hashlib,http.client,importlib.util,os,shutil,socket,subprocess,tempfile,time,unittest
from pathlib import Path
SPEC=importlib.util.spec_from_file_location('production_svg_builder',Path(__file__).resolve().parents[1]/'build-production-seo-candidate.py');m=importlib.util.module_from_spec(SPEC);SPEC.loader.exec_module(m)
PHP=shutil.which('php');ASSETS=Path(__file__).resolve().parents[2]/'staging/wp-content/mu-plugins/ktk-homepage-assets'
@unittest.skipUnless(PHP,'PHP required for HTTP asset fixture')
class ProductionSVGRouteTests(unittest.TestCase):
 def test_both_production_assets_negotiate_exact_bytes_and_reject_staging(self):
  with tempfile.TemporaryDirectory(prefix='ktk-production-svg-')as directory:
   root=Path(directory);(root/'svg-delivery.php').write_bytes(m.production_svg_dispatcher((ASSETS/'svg-delivery.php').read_bytes()))
   for kind in ['regular','seasonal']:
    for suffix in ['','.br','.gz']:shutil.copyfile(ASSETS/f'hero-statue-{kind}.svg{suffix}',root/f'hero-statue-{kind}.svg{suffix}')
   (root/'router.php').write_text("<?php preg_match('/hero-statue-(regular|seasonal)[.]svg/',$_SERVER['REQUEST_URI'],$m);$_GET['asset']=$m[1]??'';require __DIR__.'/svg-delivery.php';")
   sock=socket.socket();sock.bind(('127.0.0.1',0));port=sock.getsockname()[1];sock.close();process=subprocess.Popen([PHP,'-S',f'127.0.0.1:{port}',str(root/'router.php')],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
   def get(kind,coding='identity',method='GET',prefix='',extra=None):
    connection=http.client.HTTPConnection('127.0.0.1',port,timeout=10);headers={'Host':'krawlthroughkrakow.com','Accept-Encoding':coding};headers.update(extra or {});connection.request(method,prefix+f'/wp-content/mu-plugins/ktk-homepage-assets/hero-statue-{kind}.svg',headers=headers);response=connection.getresponse();body=response.read();out=(response.status,dict(response.headers),body);connection.close();return out
   try:
    for _ in range(100):
     try:
      with socket.create_connection(('127.0.0.1',port),timeout=.1):break
     except OSError:time.sleep(.03)
    for kind in ['regular','seasonal']:
     for coding,suffix in [('identity',''),('gzip','.gz'),('br','.br')]:
      status,headers,body=get(kind,coding);self.assertEqual(status,200);self.assertEqual(body,(root/f'hero-statue-{kind}.svg{suffix}').read_bytes());self.assertEqual(headers.get('Content-Encoding'),None if coding=='identity'else coding);self.assertEqual(headers['Vary'],'Accept-Encoding');self.assertIn('image/svg+xml',headers['Content-Type']);self.assertEqual(headers['ETag'],'"'+hashlib.sha256(body).hexdigest()+'"');self.assertEqual(get(kind,coding,'HEAD')[2],b'');self.assertEqual(get(kind,coding,extra={'If-None-Match':headers['ETag']})[0],304)
      if coding=='gzip':self.assertEqual(gzip.decompress(body),(root/f'hero-statue-{kind}.svg').read_bytes())
     self.assertEqual(get(kind,prefix='/staging')[0],403);self.assertEqual(get(kind,'br;q=.5')[0],400);self.assertEqual(get(kind,'identity;q=0,br;q=0,gzip;q=0')[0],406);self.assertEqual(get(kind,method='POST')[0],405)
   finally:process.terminate();process.wait(timeout=10)

if __name__=='__main__':unittest.main()
