"""Request-time option scope, dependency failures and input preservation, offline.

Only seven dependency SHA literals in the fixture copy are rebound. Their exact
inverse is required. The maintained pure query parser is extracted unchanged;
native WP hooks/Options_Data/DelayJS and detector pipeline have separate evidence.
No paid plugin payload or application test bypass is added to the repository.
"""
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
import unittest
from urllib.parse import parse_qsl

ROOT = Path(__file__).resolve().parents[2]
MU = ROOT / 'staging/wp-content/mu-plugins'
SOURCE = MU / 'ktk-staging-pub-native-optimizers.php'
CONTEXT = MU / 'ktk-staging-campaign-cache-context.php'
CARRIER = Path(__file__).with_name('staging-pub-native-optimizers-fixture.php')
sha = lambda body: hashlib.sha256(body).hexdigest()


class StagingPubNativeOptimizersTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory(prefix='ktk-pub-native-options-')
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name) / 'staging'
        self.mu = self.root / 'wp-content/mu-plugins'
        self.mu.mkdir(parents=True)
        self.context = self.mu / CONTEXT.name
        original_context = CONTEXT.read_bytes()
        start = original_context.index(b'function ktk_staging_campaign_cache_query_allowed(')
        end = original_context.index(b'/** Private response reuse only:', start)
        self.parser = original_context[start:end]
        self.context_body = b'<?php\nfunction ktk_staging_campaign_cache_context_ready(){return true;}\n' + self.parser
        self.context.write_bytes(self.context_body)
        original = SOURCE.read_bytes()
        bindings = {sha(original_context): sha(self.context_body)}
        self.dependencies = [self.context]
        self.native_pins = re.findall(rb"'((?:inc|assets)/[^']+)' => '([a-f0-9]{64})'", original)
        self.assertEqual(len(self.native_pins), 6)
        priority_block = original[original.index(b'public static function strip_priority_beacon('):original.index(b'public static function delay_js(')]
        priority_names = {name for name, digest in re.findall(rb"'((?:inc|assets)/[^']+)' => '([a-f0-9]{64})'", priority_block)}
        self.assertEqual(len(priority_names), 3)
        self.priority_dependencies = set()
        for name, digest in self.native_pins:
            path = self.root / 'wp-content/plugins/wp-rocket' / name.decode()
            path.parent.mkdir(parents=True, exist_ok=True)
            body = b'<?php /* inert dependency witness: ' + name + b' */\n'
            path.write_bytes(body)
            bindings[digest.decode()] = sha(body)
            self.dependencies.append(path)
            if name in priority_names: self.priority_dependencies.add(path)
        variant = original
        self.assertEqual(len(bindings), 7)
        for old, new in bindings.items():
            self.assertEqual(variant.count(old.encode()), 1)
            variant = variant.replace(old.encode(), new.encode())
        inverse = variant
        for old, new in bindings.items():
            inverse = inverse.replace(new.encode(), old.encode())
        self.assertEqual(inverse, original)
        self.source = self.mu / SOURCE.name
        self.source.write_bytes(variant)

    def case(self, expected=True, stripExpected=None, **args):
        if stripExpected is None: stripExpected = expected
        run = subprocess.run(['php', str(CARRIER)], input=json.dumps({'root': self.root.as_posix(), **args}).encode(), capture_output=True, timeout=15)
        self.assertEqual(run.returncode, 0, run.stderr.decode(errors='replace')[:1500])
        self.assertEqual(run.stderr, b'')
        result = json.loads(run.stdout)
        self.assertIs(result['scope'], expected)
        self.assertTrue(result['globalsExact'])
        expected_hooks = [
            ['pre_get_rocket_option_delay_js', ['KTK_Staging_Pub_Native_Optimizers', 'delay_js'], 2 ** (8 * __import__('struct').calcsize('P') - 1) - 1],
            ['pre_get_rocket_option_minify_concatenate_js', ['KTK_Staging_Pub_Native_Optimizers', 'concatenate_js'], 2 ** (8 * __import__('struct').calcsize('P') - 1) - 1],
        ]
        expected_hooks += [['rocket_buffer', ['KTK_Staging_Pub_Native_Optimizers', 'strip_priority_beacon'], 18]]
        self.assertEqual(result['hooks'], expected_hooks)
        for row in result['values']:
            self.assertEqual(json.dumps(row['delay']), json.dumps(0 if expected else row['input']))
            self.assertEqual(json.dumps(row['concatenate']), json.dumps(False if expected else row['input']))
            self.assertEqual(json.dumps(row['unrecognisedBuffer']), json.dumps(row['input']))
        self.assertTrue(result['idempotent'])
        if stripExpected:
            self.assertEqual(result['html'].count(result['pair']), 1)
            self.assertEqual(result['afterHTML'], result['html'].replace(result['pair'], ''))
        else: self.assertEqual(result['afterHTML'], result['html'])
        return result

    def query(self, raw, expected=True, **args):
        return self.case(expected, server={'QUERY_STRING': raw, 'REQUEST_URI': '/staging/store2/pub-crawl-28/?' + raw}, get=dict(parse_qsl(raw, keep_blank_values=True)), **args)

    def test_public_get_and_head_change_only_the_two_request_time_options(self):
        for method in ['GET', 'HEAD']:
            with self.subTest(method=method):
                self.case(server={'REQUEST_METHOD': method})

    def test_existing_attribution_syntax_and_utm_only_generation(self):
        for raw in ['ad_id=9876543210123456789', 'utm_source=owned&utm_campaign=Krak%C3%B3w', 'fbclid=owned-click', 'utm_source=&ad_id=owned', 'utm_term=new%20year%27s%20eve', 'utm_term=owned%5Ckeyword', 'utm_source=a&utm_medium=b&utm_campaign=c&utm_id=d&utm_term=e&utm_content=f&gclid=g&gbraid=h&wbraid=i&fbclid=j&ad_id=k']:
            with self.subTest(raw=raw): self.query(raw)

    def test_wordpress_magic_quotes_leave_raw_query_authority_and_globals_exact(self):
        for raw in ['utm_term=new%20year%27s%20eve', 'utm_term=owned%5Ckeyword']:
            values = dict(parse_qsl(raw))
            values = {k: v.replace('\\', '\\\\').replace("'", "\\'") for k, v in values.items()}
            self.case(server={'QUERY_STRING': raw, 'REQUEST_URI': '/staging/store2/pub-crawl-28/?' + raw}, get=values)

    def test_unknown_ambiguous_malformed_or_oversized_queries_keep_original_options(self):
        for raw in ['unknown=owned', 'utm_source=a&utm_source=b', 'utm%5Fsource=x', 'utm_source%5B%5D=x', 'ad_id=', 'ad_id', 'ad_id=%FF', 'utm_source=bad%xy', 'utm_source=%0A', 'utm_source=a b', 'utm_source=a;z', 'utm_term=' + 'x' * 1025, 'utm_term=' + 'x' * 5000, '&'.join(['a='] * 1001)]:
            with self.subTest(raw=raw[:90]): self.query(raw, False)
        self.case(False, get={'ad_id': 'not-reflected'})
        self.case(False, server={'QUERY_STRING': 'ad_id=1'}, get={'ad_id': '1'})

    def test_other_routes_methods_hosts_and_installations_keep_original_options(self):
        contexts = [{'home': 'https://krawlthroughkrakow.com/'}, {'site': 'https://krawlthroughkrakow.com/'}, {'wrongRoot': True}, {'consentEnabled': False}, {'post': {'enquiry': 'not-submitted'}}, {'cookies': {'_ga': 'owned'}}]
        contexts += [{'server': {key: value}} for key, value in [
            ('HTTP_HOST', 'www.krawlthroughkrakow.com'), ('REQUEST_METHOD', 'POST'), ('REQUEST_URI', '/staging/store2/pub-crawl-28'),
            ('REQUEST_URI', '/staging/'), ('REQUEST_URI', '/staging/store2/'), ('REQUEST_URI', '/staging/store2/nye-pub-crawl-32/'), ('REQUEST_URI', '/staging/contact/'), ('REQUEST_URI', '/staging/store2/pub-crawl-28/data.json'), ('REQUEST_URI', '/store2/pub-crawl-28/')]]
        for context in contexts:
            with self.subTest(context=context): self.case(False, **context)

    def test_each_private_header_and_optimizer_flag_preserves_original_option_types(self):
        for key in ['HTTP_COOKIE', 'HTTP_AUTHORIZATION', 'REDIRECT_HTTP_AUTHORIZATION', 'HTTP_X_WP_NONCE', 'PHP_AUTH_USER', 'PHP_AUTH_PW', 'REMOTE_USER', 'HTTP_ORIGIN']:
            with self.subTest(header=key): self.case(False, server={key: 'owned-not-real'})
        for flag in ['DONOTCACHEPAGE', 'DONOTROCKETOPTIMIZE', 'DOING_AJAX', 'REST_REQUEST', 'WP_ADMIN']:
            with self.subTest(flag=flag): self.case(False, flags={flag: True})
        self.case(flags={name: False for name in ['DONOTCACHEPAGE', 'DONOTROCKETOPTIMIZE', 'DOING_AJAX', 'REST_REQUEST', 'WP_ADMIN']})

    def test_each_missing_or_changed_dependency_fails_closed_after_healthy_control(self):
        self.case()
        for path in self.dependencies:
            if path in self.priority_dependencies: continue
            original = path.read_bytes()
            for body in [None, original + b'/* changed */']:
                try:
                    if body is None: path.unlink()
                    else: path.write_bytes(body)
                    with self.subTest(path=path.name, missing=body is None): self.case(False)
                finally: path.write_bytes(original)

    def test_priority_dependency_failures_leave_existing_delay_and_concatenation_exact(self):
        self.case()
        for path in self.priority_dependencies:
            original = path.read_bytes()
            for body in [None, original + b'/* changed */']:
                try:
                    if body is None: path.unlink()
                    else: path.write_bytes(body)
                    with self.subTest(path=path.name, missing=body is None):
                        self.case(True, stripExpected=False)
                finally: path.write_bytes(original)

    def test_false_context_readiness_fails_closed_even_with_matching_hash(self):
        self.case()
        original = self.source.read_bytes()
        body = self.context_body.replace(b'return true;', b'return false;', 1)
        self.context.write_bytes(body)
        self.source.write_bytes(original.replace(sha(self.context_body).encode(), sha(body).encode()))
        self.case(False)

    @unittest.skipIf(os.name == 'nt', 'Windows fixture symlinks unavailable; Linux CI exercises equal-byte dependencies')
    def test_equal_byte_symlinked_dependencies_fail_closed_after_healthy_control(self):
        self.case()
        for path in self.dependencies:
            body = path.read_bytes()
            target = path.with_name(path.name + '.equal-byte-target')
            target.write_bytes(body)
            try:
                path.unlink(); path.symlink_to(target)
                self.assertEqual(sha(path.read_bytes()), sha(body))
                self.case(path in self.priority_dependencies, stripExpected=False)
            finally:
                path.unlink(); path.write_bytes(body)

    def test_canonical_context_pin_and_fixture_parser_have_no_application_bypass(self):
        source = SOURCE.read_bytes()
        self.assertIn(b"CONTEXT_SHA256 = '" + sha(CONTEXT.read_bytes()).encode() + b"'", source)
        self.assertIn(self.parser, self.context_body)
        self.assertNotIn(b'update_option', source)
        self.assertNotIn(b'wp_remote_', source)
        self.assertNotIn(b'file_put_contents', source)
        self.assertNotIn(b'rocket_clean_domain', source)
        self.assertNotIn(b'register_activation_hook', source)

    def test_completed_native_styles_and_owned_resources_remain_byte_exact(self):
        result = self.case()
        self.assertEqual(result['afterHTML'], result['originalWithoutPair'])
        self.case(html=result['originalWithoutPair'], stripExpected=False)
        self.assertIn('wpr-lazy-render-inline-css', result['afterHTML'])
        self.assertIn('ktk-consent-bootstrap', result['afterHTML'])
        self.assertNotIn(b'rocket_lrc_optimization', SOURCE.read_bytes())
        self.assertNotIn(b'pre_get_rocket_option_auto_preload_fonts', SOURCE.read_bytes())

    def test_unrecognised_detector_pairs_are_retained_without_partial_edits(self):
        result = self.case(); before = result['html']
        variants = [
            before.replace('pub-crawl-28', 'another-product'),
            before.replace('abc123def4', 'unrecognised'),
            before.replace('admin-ajax.php', 'other.php'),
            before.replace('"atf":true', '"atf":1'),
            before.replace('"is_mobile":true', '"is_mobile":1'),
            before.replace('"lrc":true', '"unknown":true'),
            before.replace('var rocket_beacon_data = ', 'var rocket_beacon_data = not-json '),
            before.replace('/assets/js/wpr-beacon.js', '/assets/js/other.js'),
            before.replace("wpr-beacon.js' async>", "wpr-beacon.js' async defer>"),
            before.replace('</body>', '<p>Unchanged content</p></body>'),
            before.replace('</body>', result['pair'] + '</body>'),
            before + '</body>',
        ]
        for i, html in enumerate(variants):
            with self.subTest(i=i):
                self.assertNotEqual(html, before)
                self.case(html=html, stripExpected=False)

    def test_nonowned_failed_status_and_oversized_buffers_stay_exact(self):
        before = self.case()['html']
        for status in [302, 404, 500]: self.case(status=status, stripExpected=False)
        for html in [before.replace('id="ktk-storefront-root"', 'id="another-root"'), before.replace('data-ktk-product-hydration="1"', 'data-ktk-product-hydration="0"'), before.replace('</body>', ('x' * 2097153) + '</body>')]:
            self.case(html=html, stripExpected=False)


if __name__ == '__main__': unittest.main()
