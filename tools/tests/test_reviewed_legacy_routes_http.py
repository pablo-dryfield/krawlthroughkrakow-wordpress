"""Loopback-only real HTTP contracts for the two owner-confirmed route identities."""
import os
import shutil
import socket
import subprocess
import time
import unittest
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


class ReviewedLegacyRoutesHTTPTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with socket.socket() as sock:
            sock.bind(('127.0.0.1', 0))
            cls.port = sock.getsockname()[1]
        cls.server = subprocess.Popen([shutil.which('php') or 'php', '-S', f'127.0.0.1:{cls.port}',
                                      str(ROOT / 'tools/tests/fixtures/reviewed-legacy-routes-http.php')],
                                     cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                                     creationflags=subprocess.CREATE_NO_WINDOW if os.name == 'nt' else 0)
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
        request = urllib.request.Request(f'http://127.0.0.1:{self.port}' + path + '?' + urllib.parse.urlencode(params), method=method)
        try:
            response = urllib.request.build_opener(NoRedirect()).open(request, timeout=5)
        except urllib.error.HTTPError as error:
            response = error
        with response:
            return response.status, {k.lower(): v for k, v in response.headers.items()}, response.read()

    def test_exact_routes_methods_hosts_and_tracking_queries(self):
        for environment, prefix, hosts in [('production', '', ['krawlthroughkrakow.com', 'www.krawlthroughkrakow.com']),
                                           ('staging', '/staging', ['krawlthroughkrakow.com'])]:
            for host in hosts:
                for old, new in [('home', '/'), ('apply', '/pub-crawl-jobs/')]:
                    for slash in ['', '/']:
                        for method in ['GET', 'HEAD']:
                            for query in ['', 'utm_source=internal-test&utm_campaign=legacy&gclid=synthetic%2Btest', 'redirect=https%3A%2F%2Fother.invalid%2F']:
                                with self.subTest(environment=environment, old=old, slash=slash, method=method, host=host, query=query):
                                    status, headers, body = self.request(prefix + '/' + old + slash, method, environment=environment,
                                                                         fixture_host=host, preserved_query=query)
                                    self.assertEqual(status, 301)
                                    self.assertEqual(headers['location'], 'https://krawlthroughkrakow.com' + prefix + new + ('?' + query if query else ''))
                                    self.assertEqual(body, b'')
                                    self.assertIn('no-store', headers['cache-control'])
                                    self.assertEqual('noindex' in headers.get('x-robots-tag', ''), environment == 'staging')

    def test_other_routes_and_write_methods_remain_untouched(self):
        for path in ['/', '/store2/', '/pub-crawl-jobs/', '/amp/', '/home/extra/', '/homepage/', '/apply-now/', '/Home/', '/home%2F', '/staging/home/']:
            status, headers, body = self.request(path)
            self.assertEqual((status, body), (200, b'untouched'), path)
            self.assertNotIn('location', headers)
        for method in ['POST', 'PUT', 'DELETE', 'OPTIONS']:
            for path in ['/home', '/home/', '/apply', '/apply/']:
                status, headers, body = self.request(path, method)
                self.assertEqual((status, body), (200, b'untouched'))
                self.assertNotIn('location', headers)

    def test_foreign_installation_or_host_cannot_activate(self):
        for params in [{'fixture_host': 'other.invalid'}, {'fixture_host': 'krawlthroughkrakow.com:443'},
                       {'fixture_home': 'https://other.invalid'}, {'fixture_site': 'https://other.invalid'},
                       {'environment': 'staging', 'fixture_host': 'www.krawlthroughkrakow.com'}]:
            status, headers, body = self.request('/home/', **params)
            self.assertEqual((status, body), (200, b'untouched'))
            self.assertNotIn('location', headers)


if __name__ == '__main__':
    unittest.main()
