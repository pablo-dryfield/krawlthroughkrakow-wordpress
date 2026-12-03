"""Loopback-only HTTP safety contracts; never contacts hosting or Google."""
import os
import shutil
import socket
import subprocess
import time
import unittest
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


class PublicDiscoveryHTTPTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with socket.socket() as sock:
            sock.bind(('127.0.0.1', 0))
            cls.port = sock.getsockname()[1]
        flags = subprocess.CREATE_NO_WINDOW if os.name == 'nt' else 0
        cls.server = subprocess.Popen([shutil.which('php') or 'php', '-S', f'127.0.0.1:{cls.port}',
                                      str(ROOT / 'tools/tests/fixtures/public-discovery-http.php')],
                                     cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                                     creationflags=flags)
        for _ in range(60):
            try:
                with socket.create_connection(('127.0.0.1', cls.port), timeout=.2):
                    return
            except OSError:
                if cls.server.poll() is not None:
                    raise RuntimeError('Isolated PHP fixture exited')
                time.sleep(.05)
        cls.server.terminate()
        raise RuntimeError('Isolated PHP fixture did not start')

    @classmethod
    def tearDownClass(cls):
        cls.server.terminate()
        cls.server.wait(timeout=5)

    def request(self, path, method='GET', **params):
        url = f'http://127.0.0.1:{self.port}' + path
        if params:
            url += '?' + urllib.parse.urlencode(params)
        request = urllib.request.Request(url, method=method)
        try:
            response = urllib.request.build_opener(NoRedirect()).open(request, timeout=5)
        except urllib.error.HTTPError as error:
            response = error
        with response:
            return response.status, {k.lower(): v for k, v in response.headers.items()}, response.read()

    def test_public_and_staging_native_protocol_and_exact_selection(self):
        for env, prefix in [('production', '/'), ('staging', '/staging/seo-preview/')]:
            for suffix, count in [('sitemap-ktk.xml', 2), ('sitemap-ktk-content.xml', 116), ('sitemap-ktk-storefront.xml', 7)]:
                with self.subTest(environment=env, suffix=suffix):
                    status, headers, body = self.request(prefix + suffix, environment=env)
                    self.assertEqual(status, 200)
                    self.assertEqual(headers['content-type'], 'application/xml; charset=UTF-8')
                    root = ET.fromstring(body)
                    self.assertEqual(len(root), count)
                    self.assertNotIn(b'lastmod', body)
                    if env == 'staging':
                        self.assertEqual(headers['x-robots-tag'], 'noindex, nofollow')
                        self.assertIn('no-store', headers['cache-control'])
                    else:
                        self.assertNotIn('x-robots-tag', headers)
                        self.assertEqual(headers['cache-control'], 'public, max-age=300')
                    head_status, head_headers, head_body = self.request(prefix + suffix, 'HEAD', environment=env)
                    self.assertEqual(head_status, 200)
                    self.assertEqual(head_headers['content-type'], headers['content-type'])
                    self.assertEqual(head_body, b'')

    def test_write_methods_are_refused_before_catalogue_work(self):
        for method in ['POST', 'PUT', 'DELETE', 'OPTIONS']:
            with self.subTest(method=method):
                status, headers, body = self.request('/sitemap-ktk-storefront.xml', method, catalogue='down')
                self.assertEqual(status, 405)
                self.assertEqual(headers['allow'], 'GET, HEAD')
                self.assertEqual(body, b'')

    def test_upstream_failure_is_temporary_503_not_an_empty_sitemap(self):
        for case in ['down', 'empty']:
            for method in ['GET', 'HEAD']:
                with self.subTest(case=case, method=method):
                    status, headers, body = self.request('/sitemap-ktk-storefront.xml', method, catalogue=case)
                    self.assertEqual(status, 503)
                    self.assertIn('no-store', headers['cache-control'])
                    self.assertEqual(headers['retry-after'], '300')
                    self.assertNotIn(b'urlset', body)
                    if method == 'HEAD':
                        self.assertEqual(body, b'')

    def test_identity_and_route_boundaries_leave_normal_pages_and_native_maps_unchanged(self):
        for path, params in [('/', {'catalogue': 'down'}), ('/wp-sitemap.xml', {}), ('/robots.txt', {}),
                             ('/sitemap-ktk.xml/', {}), ('/sitemap-ktk.xml', {'fixture_host': 'other.example'}),
                             ('/sitemap-ktk.xml', {'environment': 'staging'})]:
            with self.subTest(path=path, params=params):
                status, _, body = self.request(path, **params)
                self.assertEqual((status, body), (200, b'untouched:0'))

    def test_www_redirect_applies_only_to_new_discovery_paths(self):
        status, headers, body = self.request('/sitemap-ktk.xml', fixture_host='www.krawlthroughkrakow.com')
        self.assertEqual(status, 301)
        self.assertEqual(headers['location'], 'https://krawlthroughkrakow.com/sitemap-ktk.xml')
        self.assertEqual(body, b'')
        self.assertEqual(self.request('/', fixture_host='www.krawlthroughkrakow.com')[2], b'untouched:0')


if __name__ == '__main__':
    unittest.main()
