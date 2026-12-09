"""Synthetic offline artifact controls; no browser, network or website acceptance."""
import copy
import hashlib
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('site_verifier', ROOT / 'tools/verify-site-performance.py')
v = importlib.util.module_from_spec(spec)
spec.loader.exec_module(v)


class VerifierTests(unittest.TestCase):
    def setUp(self):
        self.owned = tempfile.TemporaryDirectory(prefix='ktk-site-verifier-')
        self.folder = Path(self.owned.name)
        (self.folder / 'labs').mkdir()
        self.body = b'<script id="ktk-consent-bootstrap"></script><main><h1>Fixture</h1></main>'
        rows = []
        for device in ['mobile', 'desktop']:
            for route in ['home', 'page']:
                for run in [1, 2, 3]:
                    key = f'staging-{route}-{device}-{run}'
                    target = 'https://krawlthroughkrakow.com/staging/' + ('store2/' if route == 'page' else '')
                    row = dict(device=device, route=route, run=run, key=key, target=target, forwardedWrites=0, googleSDKPresent=True, runtimeErrors=[], unknownDependencies=[], cache='HIT', documentSHA256=hashlib.sha256(self.body).hexdigest(), score=99, LCP=1000, FCP=500, TBT=50, CLS=0, bytes=500000, benchmark=2000,
                               validity={k: True for k in ['nativeDocument', 'visibleCompleteContent', 'googleSDK', 'requiredDependencies', 'aboveFoldImages', 'noRuntimeError', 'noForwardedWrites', 'expectedInstalledEntry', 'allWorkerTrafficFiltered', 'requiredWorkerDependencies']})
                    row['workerNetwork'] = {'requests': [], 'errors': [], 'targets': []}
                    row['sdkBodyProofs'] = [{'status': 200, 'origin': 'https://krawlthroughkrakow.com', 'path': '/9z78/', 'bytes': 200000, 'sha256': '1' * 64}]
                    rows.append(row)
                    audits = {k: {'numericValue': val} for k, val in [('largest-contentful-paint', 1000), ('first-contentful-paint', 500), ('total-blocking-time', 50), ('cumulative-layout-shift', 0), ('total-byte-weight', 500000)]}
                    audits['network-requests'] = {'details': {'items': [{'resourceType': 'Script', 'url': 'https://krawlthroughkrakow.com/9z78/', 'statusCode': 200, 'resourceSize': 200000}]}}
                    self.save_raw(key, {'lighthouseVersion': '13.6.0', 'finalUrl': target, 'audits': audits, 'categories': {'performance': {'score': .99}}, 'environment': {'benchmarkIndex': 2000}})
                    (self.folder / 'labs' / (key + '-document.html')).write_bytes(self.body)
                    self.save_requests(key, [{'method': 'GET', 'outcome': 'allowed-document', 'url': target}])
        medians = {device + '-' + route: {k: rows[0][k] for k in ['score', 'LCP', 'FCP', 'TBT', 'CLS', 'bytes', 'benchmark']} for device in ['mobile', 'desktop'] for route in ['home', 'page']}
        self.data = {'complete': True, 'executionPassed': True, 'errors': [], 'sourceDirty': False, 'sourceCommit': 'a' * 40, 'versions': {'lighthouse': '13.6.0', 'puppeteer-core': '25.19.0'}, 'environment': 'staging', 'path': '/store2/', 'rows': rows,
                     'assessment': {'medians': medians, 'checks': [{'device': device, 'metric': k, 'pass': True} for device in ['mobile', 'desktop'] for k in ['LCP', 'TBT', 'CLS', 'score']], 'absoluteMobileAims': {k: True for k in ['LCP', 'TBT', 'CLS', 'score']}, 'passed': True}}
        self.save()

    def tearDown(self):
        assert self.folder.resolve().parent == Path(tempfile.gettempdir()).resolve() and self.folder.name.startswith('ktk-site-verifier-')
        self.owned.cleanup()

    def save(self):
        (self.folder / 'CURRENT-LABS.json').write_text(json.dumps(self.data), encoding='utf-8')

    def save_raw(self, key, value):
        (self.folder / 'labs' / (key + '.json')).write_text(json.dumps(value), encoding='utf-8')

    def save_requests(self, key, value):
        (self.folder / 'labs' / (key + '-requests.json')).write_text(json.dumps(value), encoding='utf-8')

    def test_complete_native_shape_recalculates_all112_metrics(self):
        self.assertEqual(v.verify(self.folder)['rawMetricAndMedianChecks'], 112)

    def test_missing_duplicate_or_private_target_is_rejected(self):
        original = copy.deepcopy(self.data)
        for change in ['missing', 'duplicate', 'private']:
            self.data = copy.deepcopy(original)
            if change == 'missing': self.data['rows'].pop()
            elif change == 'duplicate': self.data['rows'][0] = self.data['rows'][1]
            else: self.data['path'] = '/store2/checkout/'
            self.save()
            with self.assertRaises(AssertionError): v.verify(self.folder)

    def test_modified_metric_or_median_is_rejected(self):
        for place in ['rows', 'assessment']:
            original = copy.deepcopy(self.data)
            if place == 'rows': self.data['rows'][0]['LCP'] += 1
            else: self.data['assessment']['medians']['mobile-page']['LCP'] += 1
            self.save()
            with self.assertRaises(AssertionError): v.verify(self.folder)
            self.data = original

    def test_forwarded_mutation_is_rejected(self):
        self.save_requests('staging-page-mobile-1', [{'method': 'POST', 'outcome': 'allowed-readonly-api'}])
        with self.assertRaises(AssertionError): v.verify(self.folder)

    def test_html_instead_of_required_script_is_rejected_even_with_claimed_validity(self):
        self.data['rows'][0]['assetFailures'] = [{'type': 'script', 'status': 200, 'headers': {'content-type': 'text/html'}}]
        self.save()
        with self.assertRaises(AssertionError): v.verify(self.folder)

    def test_failed_or_dummy_sdk_is_rejected(self):
        key = 'staging-page-mobile-1'
        raw = json.loads((self.folder / 'labs' / (key + '.json')).read_text())
        for field, value in [('statusCode', 404), ('resourceSize', 0)]:
            bad = copy.deepcopy(raw)
            bad['audits']['network-requests']['details']['items'][0][field] = value
            self.save_raw(key, bad)
            with self.assertRaises(AssertionError): v.verify(self.folder)

    def test_worker_write_or_interception_error_is_rejected(self):
        original = copy.deepcopy(self.data)
        for change in ['write', 'error']:
            self.data = copy.deepcopy(original)
            if change == 'write': self.data['rows'][0]['workerNetwork']['requests'].append({'method': 'POST', 'continued': True, 'outcome': 'allowed-invalid'})
            else: self.data['rows'][0]['workerNetwork']['errors'].append('Synthetic interception failure')
            self.save()
            with self.assertRaises(AssertionError): v.verify(self.folder)

    def test_unknown_worker_read_is_rejected(self):
        self.data['rows'][0]['workerNetwork']['requests'].append({'method': 'GET', 'continued': False, 'outcome': 'blocked-unknown'})
        self.save()
        with self.assertRaises(AssertionError): v.verify(self.folder)

    def test_missing_full_sdk_body_witness_is_rejected(self):
        self.data['rows'][0]['sdkBodyProofs'] = []
        self.save()
        with self.assertRaises(AssertionError): v.verify(self.folder)

    def test_current_product_module_identity_is_required_when_initial_markup_is_present(self):
        self.assert_module_identity('pub-crawl-28', 'product-client.json')

    def test_nye_requires_its_own_complete_module_identity(self):
        self.assert_module_identity('nye-pub-crawl-32', 'nye-product-client.json')

    def assert_module_identity(self, slug, manifest):
        client = json.loads((ROOT / 'staging/wp-content/plugins/ktk-storefront/assets' / manifest).read_bytes())
        entry = client['entry']; meta = client['files'][entry]
        module = 'https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/assets/' + entry
        body = self.body + ('<script id="ktk-storefront-product-bootstrap"></script><script type="module" src="' + module + '"></script>').encode()
        self.data['path'] = '/store2/' + slug + '/'
        for row in self.data['rows']:
            if row['route'] != 'page': continue
            row['target'] = 'https://krawlthroughkrakow.com/staging/store2/' + slug + '/'
            row['documentSHA256'] = hashlib.sha256(body).hexdigest()
            row['entryBodyProofs'] = [{'file': entry, 'status': 200, 'sha256': meta['sha256'], 'bytes': meta['bytes']}]
            key = row['key']; raw = json.loads((self.folder / 'labs' / (key + '.json')).read_bytes()); raw['finalUrl'] = row['target']
            raw['audits']['network-requests']['details']['items'].append({'resourceType': 'Script', 'url': module, 'statusCode': 200, 'resourceSize': meta['bytes']})
            self.save_raw(key, raw); (self.folder / 'labs' / (key + '-document.html')).write_bytes(body)
            self.save_requests(key, [{'method': 'GET', 'outcome': 'allowed-document', 'url': row['target']}])
        self.save(); self.assertEqual(v.verify(self.folder)['rawMetricAndMedianChecks'], 112)
        target = next(row for row in self.data['rows'] if row['route'] == 'page')
        target['entryBodyProofs'][0]['sha256'] = '0' * 64
        self.save()
        with self.assertRaises(AssertionError): v.verify(self.folder)

    def test_unbound_document_or_false_positive_render_is_rejected(self):
        (self.folder / 'labs/staging-page-mobile-1-document.html').write_bytes(b'<h1>Broken</h1>')
        with self.assertRaises(AssertionError): v.verify(self.folder)
        (self.folder / 'labs/staging-page-mobile-1-document.html').write_bytes(self.body)
        self.data['rows'][0]['validity'] = {}
        self.save()
        with self.assertRaises(AssertionError): v.verify(self.folder)


if __name__ == '__main__':
    unittest.main()
