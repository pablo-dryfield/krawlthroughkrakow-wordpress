from pathlib import Path
from contextlib import contextmanager
import copy
import hashlib
import http.client
import json
import os
import shutil
import socket
import subprocess
import tempfile
import time
import unittest
from urllib.parse import parse_qsl, quote

ROOT = Path(__file__).resolve().parents[2]
FIXTURE = Path('tools/tests/storefront-saved-browser-fixture.php')
PLUGIN = Path('staging/wp-content/plugins/ktk-storefront/includes')
PHP = os.environ.get('PHP_BINARY', 'php')
ENTRY = json.loads((ROOT / 'staging/wp-content/plugins/ktk-storefront/assets/product-client.json').read_bytes())['entry']
CHOICE = 'ktk_consent_staging_choice_v1'
DECISION = 'ktk_consent_staging_v1'


def cookie_context(cookies=None, raw=None):
    cookies = {CHOICE: '1', DECISION: '{"owned":"fixture"}'} if cookies is None else cookies
    raw = '; '.join(k + '=' + quote(v, safe='') for k, v in cookies.items()) if raw is None else raw
    return dict(cookies=cookies, server=dict(HTTP_COOKIE=raw))


def execute(context=None, root=ROOT):
    proc = subprocess.run([PHP, str(root / FIXTURE)], input=json.dumps(context or {}), capture_output=True, text=True, cwd=root)
    if proc.returncode or proc.stderr:
        raise AssertionError((proc.returncode, proc.stderr, proc.stdout[:300]))
    return json.loads(proc.stdout)


def tracked(context, raw):
    result = copy.deepcopy(context)
    result['server'].update(QUERY_STRING=raw, REQUEST_URI='/staging/store2/pub-crawl-28/?' + raw)
    result['get'] = dict(parse_qsl(raw, keep_blank_values=True))
    return result


@contextmanager
def isolated_fixture():
    holder = tempfile.TemporaryDirectory(prefix='ktk-saved-browser-test-')
    root = Path(holder.name).resolve()
    assert root.parent == Path(tempfile.gettempdir()).resolve() and root.name.startswith('ktk-saved-browser-test-')
    try:
        names = [FIXTURE, Path('tools/tests/storefront-public-stubs.php')]
        names += [PLUGIN / name for name in ['class-ktk-storefront.php', 'class-ktk-storefront-public-content.php', 'class-ktk-storefront-catalog-view.php', 'class-ktk-storefront-product-view.php', 'class-ktk-storefront-saved-browser-context.php']]
        names += [Path('staging/wp-content/mu-plugins/ktk-staging-campaign-cache-context.php')]
        for name in names:
            target = root / name
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(ROOT / name, target)
        yield root
    finally:
        assert root.parent == Path(tempfile.gettempdir()).resolve() and root.name.startswith('ktk-saved-browser-test-')
        holder.cleanup()


class SavedBrowserContextTests(unittest.TestCase):
    def test_returning_choices_keep_exact_fresh_public_hydration_and_globals(self):
        clean = execute()
        self.assertTrue(clean['rendered'])
        groups = [
            {CHOICE: '1', DECISION: '{"purposes":{"1":true,"3":false,"4":false,"5":false}}'},
            {CHOICE: '1', DECISION: '{"owned":"analytics"}', '_ga': 'GA1.1.123.456', '_ga_58KDXF12R8': 'GS2.1.s123$o1'},
            {CHOICE: '1', DECISION: '{"owned":"marketing"}', '_gcl_au': '1.1.123.456', '_fbp': 'fb.1.123.456'},
            {'_iub_cs-s4338574': '{"owned":"legacy"}', '_iub_cs-s4338574-uspr': '{"s":false,"sh":false,"adv":false}'},
            {'_ga_83YXQK49KB': 'GS2.1.s123$o1', '_gcl_aw': 'GCL.123.owned', '_gcl_dc': 'GCL.123.owned', '_gcl_gs': 'owned', '_fbc': 'fb.1.123.owned'},
        ]
        for cookies in groups:
            for raw in ['', 'utm_source=google&utm_medium=cpc&gclid=owned-fixture', 'utm_term=pub+crawl&ad_id=9876543210123456789', 'fbclid=owned-fixture']:
                with self.subTest(cookies=tuple(cookies), raw=raw):
                    result = execute(tracked(cookie_context(cookies), raw) if raw else cookie_context(cookies))
                    self.assertTrue(result['eligible'] and result['rendered'] and result['globalsExact'])
                    self.assertEqual(result['result'], clean['result'])
                    self.assertEqual(result['asset'], ENTRY)
                    self.assertFalse(result['cacheAllowed'])
                    self.assertEqual(result['requests'], [])

    def test_recognized_cookie_contents_never_grant_consent_or_enter_html(self):
        for value in ['not-a-consent-record', '{"v":999,"policy":0,"purposes":{"5":true}}', 'owned unicode Łódź and a + plus', 'owned \\ backslash " quotes']:
            with self.subTest(value=value):
                result = execute(cookie_context({DECISION: value}))
                self.assertTrue(result['eligible'] and result['rendered'] and result['globalsExact'])
                self.assertNotIn(value, result['result']['html'])
                self.assertNotIn(value, result['result']['bootstrap'])
                self.assertFalse(result['cacheAllowed'])

    def test_unknown_ambiguous_malformed_or_private_cookies_retain_fallback(self):
        cases = [
            cookie_context({CHOICE: '1', 'wordpress_logged_in_owned': 'owned'}),
            cookie_context({CHOICE: '1', 'PHPSESSID': 'owned'}),
            cookie_context({CHOICE: '1', 'cf_clearance': 'owned'}),
            cookie_context({CHOICE: '1', 'other_unknown': 'owned'}),
            cookie_context({'_ga_OWNED': 'owned'}),
            cookie_context({'_gcl_account': 'owned'}),
            cookie_context({CHOICE: '1'}, CHOICE + '=1; ' + CHOICE + '=1'),
            cookie_context({CHOICE: '1'}, CHOICE + '=1;'),
            cookie_context({CHOICE: '1'}, CHOICE + '[]=1'),
            cookie_context({CHOICE: '1'}, CHOICE + '=1\r\n'),
            cookie_context({CHOICE: '1'}, CHOICE + '=%00'),
            cookie_context({CHOICE: '1'}, CHOICE + '=%FF'),
            cookie_context({CHOICE: '1'}, CHOICE + '=%Q0'),
            cookie_context({CHOICE: '1'}, CHOICE + '=different'),
            dict(cookies={CHOICE: ['1']}, server=dict(HTTP_COOKIE=CHOICE + '=1')),
            dict(cookies={CHOICE: '1'}, server=dict(HTTP_COOKIE='')),
            dict(cookies={}, server=dict(HTTP_COOKIE=CHOICE + '=1')),
            cookie_context({CHOICE: 'a' * 4097}),
        ]
        for case in cases:
            with self.subTest(case=case):
                result = execute(case)
                self.assertFalse(result['eligible'] or result['rendered'] or result['cacheAllowed'])
                self.assertTrue(result['globalsExact'])
                self.assertEqual(result['requests'], [])

    def test_unknown_duplicate_encoded_or_control_queries_stay_private(self):
        for raw in ['x=1', 'ad_id=1&ad_id=2', '%61d_id=1', 'ad_id[]=1', 'utm_term=%00', 'utm_term=%FF', 'utm_term=%Q0', 'ad_id=1;utm_source=x', 'utm_term=' + 'a' * 1025]:
            with self.subTest(raw=raw):
                result = execute(tracked(cookie_context(), raw))
                self.assertFalse(result['eligible'] or result['rendered'] or result['cacheAllowed'])
                self.assertTrue(result['globalsExact'])
        result = execute({**cookie_context(), 'get': {'ad_id': '1'}})
        self.assertFalse(result['eligible'] or result['rendered'])

    def test_production_auth_admin_other_routes_and_methods_keep_fallback(self):
        cases = [dict(home='https://krawlthroughkrakow.com/'), dict(site='https://krawlthroughkrakow.com/'),
                 dict(pluginURL='https://krawlthroughkrakow.com/wp-content/plugins/ktk-storefront/'),
                 dict(admin=True), dict(logged=True), dict(consentEnabled=False), dict(bundleReady=False),
                 dict(post={'owned': 'fixture'}), dict(query={'ktk_storefront_path': 'nye-pub-crawl-32'})]
        cases += [dict(flags={key: True}) for key in ['REST_REQUEST', 'DOING_AJAX', 'WP_ADMIN']]
        for key in ['HTTP_AUTHORIZATION', 'REDIRECT_HTTP_AUTHORIZATION', 'HTTP_X_WP_NONCE', 'PHP_AUTH_USER', 'PHP_AUTH_PW', 'REMOTE_USER', 'HTTP_ORIGIN']:
            cases.append(dict(server={key: 'owned-fixture'}))
        cases += [dict(server={'HTTP_HOST': 'krawlthroughkrakow.com:443'}), dict(server={'REQUEST_METHOD': 'POST'}),
                  dict(server={'REQUEST_URI': '/staging/store2/checkout/'}), dict(server={'REQUEST_URI': '/staging/store2/pub-crawl-28/?'})]
        for changes in cases:
            with self.subTest(changes=changes):
                case = cookie_context()
                case['server'].update(changes.pop('server', {}))
                case.update(changes)
                result = execute(case)
                self.assertFalse(result['eligible'] or result['rendered'])
                self.assertTrue(result['globalsExact'])
                self.assertEqual(result['requests'], [])

    def test_get_head_and_attribution_are_public_but_never_native_cache_eligible(self):
        for method in ['GET', 'HEAD']:
            for raw in ['', 'ad_id=9876543210123456789', 'utm_source=owned&gclid=owned']:
                case = tracked(cookie_context(), raw) if raw else cookie_context()
                case['server']['REQUEST_METHOD'] = method
                result = execute(case)
                self.assertTrue(result['eligible'] and result['rendered'] and result['globalsExact'])
                self.assertFalse(result['cacheAllowed'])
        self.assertFalse(execute()['eligible'])

    def test_actual_template_caller_explicitly_disables_caching_for_returning_responses(self):
        for raw in ['', 'ad_id=9876543210123456789']:
            case = tracked(cookie_context(), raw) if raw else cookie_context()
            case['exerciseTemplate'] = True
            result = execute(case)
            self.assertTrue(result['rendered'] and result['noCacheFlag'] and result['globalsExact'])
            self.assertEqual(result['noCacheCalls'], 1)
            self.assertFalse(result['cacheAllowed'])
            self.assertEqual(result['requests'], [])
        fresh = execute({'exerciseTemplate': True})
        self.assertFalse(fresh['noCacheFlag'])

    def test_missing_changed_or_foreign_helper_cannot_execute(self):
        for mode in ['missing', 'changed']:
            with self.subTest(mode=mode), isolated_fixture() as root:
                helper = root / PLUGIN / 'class-ktk-storefront-saved-browser-context.php'
                if mode == 'missing': helper.unlink()
                else: helper.write_text("<?php throw new RuntimeException('Unreviewed helper executed');", encoding='utf-8')
                result = execute(cookie_context(), root)
                self.assertFalse(result['eligible'] or result['rendered'])
                self.assertTrue(result['globalsExact'])
        result = execute({**cookie_context(), 'foreignClass': True})
        self.assertFalse(result['eligible'] or result['rendered'])

    def test_missing_optional_catalog_method_keeps_callers_on_original_fallback(self):
        with isolated_fixture() as root:
            path = root / PLUGIN / 'class-ktk-storefront-catalog-view.php'
            raw = path.read_bytes()
            name = b'public static function product_saved_browser_request_eligible()'
            self.assertEqual(raw.count(name), 1)
            path.write_bytes(raw.replace(name, b'public static function unavailable_saved_browser_request_eligible()', 1))
            context = tracked(cookie_context(), 'unknown=1')
            context['exerciseHooks'] = True
            result = execute(context, root)
            self.assertFalse(result['eligible'] or result['rendered'])
            self.assertTrue(result['globalsExact'] and result['hooksExact'])
            self.assertEqual(result['requests'], [])

    @unittest.skipIf(os.name == 'nt', 'Native Windows fixture symlinks unavailable; Linux CI exercises the equal-byte linked helper')
    def test_equal_byte_linked_helper_does_not_confer_presentation_eligibility(self):
        with isolated_fixture() as root:
            helper = root / PLUGIN / 'class-ktk-storefront-saved-browser-context.php'
            helper.unlink()
            helper.symlink_to(ROOT / PLUGIN / helper.name)
            result = execute(cookie_context(), root)
            self.assertFalse(result['eligible'] or result['rendered'])
            self.assertTrue(result['globalsExact'])

    def test_native_source_bindings_are_canonical_without_config_changes(self):
        proc = subprocess.run(['python', 'tools/build-staging-campaign-bindings.py', '--check'], cwd=ROOT, capture_output=True, text=True)
        self.assertEqual(proc.returncode, 0, proc.stderr)
        data = json.loads(proc.stdout)
        self.assertEqual(data['nativeConfigurationActions'], 0)
        self.assertEqual(data['changed'], [])

    def test_real_php_http_cookie_decoding_matches_original_request_globals(self):
        with socket.socket() as sock:
            sock.bind(('127.0.0.1', 0)); port = sock.getsockname()[1]
        with tempfile.TemporaryFile() as logs:
            proc = subprocess.Popen([PHP, '-S', '127.0.0.1:' + str(port), str(ROOT / FIXTURE)], cwd=ROOT,
                                    stdout=subprocess.DEVNULL, stderr=logs, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
            try:
                deadline = time.monotonic() + 10
                while True:
                    try:
                        with socket.create_connection(('127.0.0.1', port), timeout=.2): break
                    except OSError:
                        if proc.poll() is not None or time.monotonic() > deadline: self.fail('Owned PHP loopback server did not start')
                        time.sleep(.025)
                for values in [{CHOICE: '1', DECISION: '{"owned":"fixture"}'}, {'_ga': 'owned+literal-plus'},
                               {'_ga': 'owned space'}, {DECISION: 'owned Łódź and \\ "quotes"'}, {'_fbp': 'fb.1.123.456'}]:
                    with self.subTest(values=values):
                        raw = '; '.join(k + '=' + quote(v, safe='') for k, v in values.items())
                        conn = http.client.HTTPConnection('127.0.0.1', port, timeout=10)
                        try:
                            conn.request('GET', '/staging/store2/pub-crawl-28/?ad_id=9876543210123456789', headers={'Host': 'krawlthroughkrakow.com', 'Cookie': raw})
                            response = conn.getresponse(); result = json.loads(response.read()); self.assertEqual(response.status, 200)
                        finally: conn.close()
                        digest = hashlib.sha256(json.dumps(values, sort_keys=True, ensure_ascii=False, separators=(',', ':')).encode()).hexdigest()
                        self.assertEqual(result['cookieDigest'], digest)
                        self.assertTrue(result['eligible'] and result['rendered'] and result['globalsExact'] and result['noCacheFlag'])
                        self.assertFalse(result['cacheAllowed'])
                        self.assertEqual(result['requests'], [])
            finally:
                proc.terminate()
                try: proc.wait(timeout=5)
                except subprocess.TimeoutExpired: proc.kill(); proc.wait(timeout=5)


if __name__ == '__main__':
    unittest.main()
