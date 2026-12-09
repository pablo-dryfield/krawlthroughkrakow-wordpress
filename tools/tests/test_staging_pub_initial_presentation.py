"""Real product-font/consent producers with offline native scope witnesses.

The seven native witness bindings are inherited from the reviewed scope fixture.
Only its changed native-file SHA is rebound in the presentation fixture copy,
with a complete inverse. Application source has no test bypass or alternate scope.
"""
import base64
import hashlib
import json
import os
from pathlib import Path
import socket
import subprocess
import time
import unittest
from urllib.request import Request, urlopen

from tools.tests import test_staging_pub_native_optimizers as native_tests

ROOT = Path(__file__).resolve().parents[2]
MU = ROOT / 'staging/wp-content/mu-plugins'
SOURCE = MU / 'ktk-staging-pub-initial-presentation.php'
CARRIER = Path(__file__).with_name('staging-pub-initial-presentation-fixture.php')
sha = lambda b: hashlib.sha256(b).hexdigest()


class StagingPubInitialPresentationTests(unittest.TestCase):
    def setUp(self):
        self.native = native_tests.StagingPubNativeOptimizersTests('runTest')
        self.native.setUp()
        self.addCleanup(self.native.doCleanups)
        self.root, self.mu = self.native.root, self.native.mu
        self.dependencies = []
        for relative in ['mu-plugins/ktk-consent.php', 'mu-plugins/ktk-consent-assets/consent.css',
                         'plugins/ktk-storefront/includes/class-ktk-storefront-catalog-view.php',
                         'plugins/ktk-storefront/assets/storefront-montserrat-polish.woff2']:
            path = self.root / 'wp-content' / relative
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes((ROOT / 'staging/wp-content' / relative).read_bytes())
            self.dependencies.append(path)
        original = SOURCE.read_bytes()
        old = sha((MU / 'ktk-staging-pub-native-optimizers.php').read_bytes()).encode()
        new = sha(self.native.source.read_bytes()).encode()
        self.assertEqual(original.count(old), 1)
        variant = original.replace(old, new)
        self.assertEqual(variant.replace(new, old), original)
        (self.mu / SOURCE.name).write_bytes(variant)

    def case(self, changed=True, **args):
        run = subprocess.run(['php', '-d', 'display_errors=stderr', str(CARRIER)], input=json.dumps({'root': self.root.as_posix(), 'repo': ROOT.as_posix(), **args}).encode(), capture_output=True, timeout=20)
        self.assertEqual(run.returncode, 0, run.stderr.decode(errors='replace')[:1500])
        self.assertEqual(run.stderr, b'')
        result = json.loads(run.stdout)
        self.assertTrue(result['globalsExact'])
        self.assertTrue(result['idempotent'])
        if changed:
            self.assertTrue(result['scope'] and result['bundleReady'] and result['fontsReady'])
            css = (MU / 'ktk-consent-assets/consent.css').read_text(encoding='utf-8')
            uri = 'data:font/woff2;base64,' + base64.b64encode((ROOT / 'staging/wp-content/plugins/ktk-storefront/assets/storefront-montserrat-polish.woff2').read_bytes()).decode()
            style = '<style id="ktk-pub-consent-css">' + css + '</style>'
            preload = '<link id="ktk-pub-polish-preload" rel="preload" href="' + uri + '" as="font" type="font/woff2" crossorigin>'
            link = '<link rel="stylesheet" href="https://krawlthroughkrakow.com/staging/wp-content/mu-plugins/ktk-consent-assets/consent.css?v=f4d8445ebc13">'
            self.assertEqual(result['after'].count(style), 1)
            self.assertEqual(result['after'].count(preload), 1)
            self.assertEqual(result['after'].replace(style, link).replace(preload, ''), result['html'])
        else:
            self.assertEqual(result['after'], result['html'])
        return result

    def test_exact_real_producers_and_outer_buffer_order(self):
        result = self.case(buffers=True)
        self.assertEqual(result['buffered'], result['after'])
        self.assertIn(['muplugins_loaded', ['KTK_Staging_Pub_Initial_Presentation', 'begin'], -10001], result['actions'])

    def test_head_and_public_attribution_keep_inputs_and_scripts_exact(self):
        self.case(server={'REQUEST_METHOD': 'HEAD'})
        self.case(server={'REQUEST_URI': '/staging/store2/pub-crawl-28/?utm_source=owned', 'QUERY_STRING': 'utm_source=owned'}, get={'utm_source': 'owned'})

    def test_real_response_policy_headers_keep_the_existing_external_stylesheet(self):
        token = os.urandom(16).hex()
        source = CARRIER.read_text(encoding='utf-8')
        original_guard = "if (PHP_SAPI !== 'cli') { exit; }"
        guard = "if (PHP_SAPI !== 'cli-server' || ($_SERVER['REMOTE_ADDR'] ?? '') !== '127.0.0.1' || ($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST' || ($_SERVER['HTTP_X_OWNED_TEST'] ?? '') !== '" + token + "') { http_response_code(403); exit; }"
        self.assertEqual(source.count(original_guard), 1)
        self.assertEqual(source.count('stream_get_contents(STDIN)'), 1)
        router = self.root.parent / 'owned-header-router.php'
        router.write_text(source.replace(original_guard, guard).replace('stream_get_contents(STDIN)', "file_get_contents('php://input')").replace("http_response_code($input['status'] ?? 200);", "http_response_code($input['status'] ?? 200); if (!empty($input['testHeader'])) { header($input['testHeader']); }"), encoding='utf-8')
        with socket.socket() as sock:
            sock.bind(('127.0.0.1', 0))
            port = sock.getsockname()[1]
        process = subprocess.Popen(['php', '-d', 'display_errors=stderr', '-S', f'127.0.0.1:{port}', str(router)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        try:
            deadline = time.monotonic() + 5
            while True:
                try:
                    with socket.create_connection(('127.0.0.1', port), timeout=.2): break
                except OSError:
                    if process.poll() is not None or time.monotonic() >= deadline: self.fail('Owned PHP header fixture did not start')
                    time.sleep(.05)
            for header, unchanged in [('', False), ('Content-Security-Policy: style-src self', True), ('Content-Security-Policy-Report-Only: style-src self', True), ('X-Owned-Control: retained', False)]:
                with self.subTest(header=header):
                    request = Request(f'http://127.0.0.1:{port}/owned-test', data=json.dumps({'root': self.root.as_posix(), 'repo': ROOT.as_posix(), 'testHeader': header}).encode(), headers={'X-Owned-Test': token, 'Content-Type': 'application/json'}, method='POST')
                    with urlopen(request, timeout=10) as response:
                        result = json.loads(response.read(2097153))
                        if header:
                            name, value = header.split(': ', 1)
                            self.assertEqual(response.headers[name], value)
                    self.assertTrue(result['globalsExact'] and result['idempotent'])
                    self.assertEqual(result['after'] == result['html'], unchanged)
        finally:
            process.terminate()
            process.wait(timeout=10)

    def test_private_other_and_ambiguous_contexts_remain_unchanged(self):
        cases = [{'server': {'REQUEST_URI': '/store2/pub-crawl-28/'}}, {'server': {'REQUEST_URI': '/staging/store2/nye-pub-crawl-32/'}},
                 {'server': {'HTTP_AUTHORIZATION': 'owned'}}, {'server': {'HTTP_COOKIE': 'owned=1'}}, {'cookies': {'owned': '1'}},
                 {'server': {'HTTP_ORIGIN': 'https://other.invalid'}}, {'post': {'unchanged': 'not-submitted'}},
                 {'server': {'QUERY_STRING': 'unknown=1', 'REQUEST_URI': '/staging/store2/pub-crawl-28/?unknown=1'}, 'get': {'unknown': '1'}},
                 {'flags': {'DONOTCACHEPAGE': True}}, {'home': 'https://krawlthroughkrakow.com/'}]
        for args in cases:
            with self.subTest(args=args): self.case(False, **args)

    def test_changed_and_missing_dependencies_retain_the_whole_response(self):
        self.case()
        for path in [self.native.source, *self.dependencies]:
            body = path.read_bytes()
            for content in [None, body + b'/* changed dependency */']:
                try:
                    if content is None: path.unlink()
                    else: path.write_bytes(content)
                    with self.subTest(path=path.name, missing=content is None): self.case(False)
                finally: path.write_bytes(body)

    def test_unknown_duplicate_or_partial_markup_has_no_partial_rewrite(self):
        document = self.case()['html']
        link = '<link rel="stylesheet" href="https://krawlthroughkrakow.com/staging/wp-content/mu-plugins/ktk-consent-assets/consent.css?v=f4d8445ebc13">'
        for body in [document.replace(link, ''), document.replace(link, link + link),
                     document.replace('consent.css?v=f4d8445ebc13', 'consent.css?v=unknown'),
                     document.replace('id="ktk-consent-bootstrap"', 'id="unknown-bootstrap"'),
                     document.replace('<section id="ktk-consent"', '<div id="ktk-consent"'),
                     document.replace('data-ktk-product-hydration="1"', 'data-ktk-product-hydration="0"'),
                     document.replace('id="ktk-product-initial-css"', 'id="unknown-css"'),
                     document + '</head>', document + '</body>', document + 'x' * 2097153]:
            with self.subTest(length=len(body)): self.case(False, html=body)
        for status in [302, 404, 500]: self.case(False, status=status)


if __name__ == '__main__': unittest.main()
