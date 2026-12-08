"""Hermetic query/producer contracts; no hosting, WordPress or native config secrets.

The pure query and foreign-root guards run unchanged. Producer/include filesystem
tests replace only its two helper SHA literals with a tiny isolated helper's SHA.
That makes an equal-byte healthy/symlink comparison possible without vendoring
WP Rocket or adding an application test bypass. Actual native classes/config and
the unchanged complete candidate require the separately retained staging proof.
"""
import copy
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
CONTEXT = MU / 'ktk-staging-campaign-cache-context.php'
PRODUCER = MU / 'ktk-staging-campaign-cache.php'
CARRIER = Path(__file__).with_name('staging-campaign-cache-fixture.php')
sha = lambda raw: hashlib.sha256(raw).hexdigest()


class StagingCampaignCacheTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory(prefix='ktk-campaign-cache-')
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name) / 'staging'
        self.mu = self.root / 'wp-content/mu-plugins'
        self.mu.mkdir(parents=True)
        self.helper = self.mu / CONTEXT.name
        self.producer = self.mu / PRODUCER.name
        # A healthy producer control must pass before any same-byte symlink case.
        self.helper_body = b'<?php\nfunction ktk_staging_campaign_cache_context_ready(){return true;}\nfunction ktk_staging_campaign_cache_request_allowed(...$args){return true;}\n'
        self.helper.write_bytes(self.helper_body)
        original = PRODUCER.read_bytes()
        expected = sha(CONTEXT.read_bytes()).encode()
        self.assertEqual(original.count(expected), 2)
        variant = original.replace(expected, sha(self.helper_body).encode())
        self.assertEqual(variant.replace(sha(self.helper_body).encode(), expected), original)
        self.producer.write_bytes(variant)
        self.buffer = "<?php\n$rocket_cache_ignored_parameters = array('utm_source' => 0);\n$unrelated_fixture = 'preserve exactly';\n"

    def php(self, **args):
        inp = {'root': self.root.as_posix(), **args}
        run = subprocess.run(['php', str(CARRIER)], input=json.dumps(inp).encode(), capture_output=True, timeout=10)
        self.assertEqual(run.returncode, 0, (run.stdout + run.stderr).decode(errors='replace')[:2000])
        value = json.loads(run.stdout)
        self.assertTrue(value['globalsExact'])
        return value

    def request(self, raw='utm_source=google&ad_id=9876543210123456789', **overrides):
        data = dict(mode='query', source=str(CONTEXT), server=dict(HTTP_HOST='krawlthroughkrakow.com', REQUEST_METHOD='GET', REQUEST_URI='/staging/store2/pub-crawl-28/?' + raw, QUERY_STRING=raw), get=dict(parse_qsl(raw, keep_blank_values=True)), cookies={}, post={})
        data.update(overrides)
        return data

    def produced(self, **args):
        return self.php(mode='producer', source=str(self.producer), buffer=args.pop('buffer', self.buffer), **args)

    def fragment(self):
        output = self.produced()['after']
        self.assertTrue(output.startswith(self.buffer))
        return output[len(self.buffer):]

    def include_fragment(self):
        path = self.mu.parent / 'wp-rocket-config/fixture.php'
        path.parent.mkdir(exist_ok=True)
        path.write_text('<?php\n' + self.fragment(), encoding='utf-8', newline='\n')
        return path

    def test_allowed_query_values_and_methods_preserve_original_globals(self):
        count = 0
        for raw in ['ad_id=9876543210123456789', 'utm_source=google&ad_id=1', "utm_term=O%27Reilly+%2B+%25&ad_id=2", 'utm_source=Krak%C3%B3w&ad_id=long-string-id', 'utm_source=&ad_id=1', 'ad_id=' + '9' * 40]:
            for path in ['/staging/store2/pub-crawl-28', '/staging/store2/pub-crawl-28/']:
                for method in ['GET', 'HEAD']:
                    with self.subTest(raw=raw, path=path, method=method):
                        data = self.request(raw)
                        data['server'].update(REQUEST_URI=path + '?' + raw, REQUEST_METHOD=method)
                        facts = self.php(**data)
                        self.assertTrue(facts['pure'])
                        # The CLI root is deliberately foreign to the real source.
                        self.assertFalse(facts['guarded'])
                        count += 1
        self.assertEqual(count, 24)

    def test_ambiguous_malformed_and_oversized_queries_refuse(self):
        raws = ['ad_id=a&ad_id=b', 'utm_source=a&utm_source=b&ad_id=1', 'utm%5Fsource=x&ad_id=1', 'utm_source%5B%5D=x&ad_id=1', 'other=1&ad_id=1', 'ad_id', 'utm_source=a;b&ad_id=1', 'utm_source=a b&ad_id=1', 'utm_source=%0A&ad_id=1', 'utm_source=%GG&ad_id=1', 'utm_source=%FF&ad_id=1', 'utm_source=' + 'a' * 4097 + '&ad_id=1', 'utm_source=' + 'a' * 1025 + '&ad_id=1', 'ad_id=', '', 'utm_source=google']
        for raw in raws:
            with self.subTest(raw=raw[:90]):
                self.assertFalse(self.php(**self.request(raw))['pure'])

    def test_cookie_authorization_origin_and_private_paths_refuse(self):
        for header in ['HTTP_COOKIE', 'HTTP_AUTHORIZATION', 'REDIRECT_HTTP_AUTHORIZATION', 'HTTP_X_WP_NONCE', 'PHP_AUTH_USER', 'PHP_AUTH_PW', 'REMOTE_USER', 'HTTP_ORIGIN']:
            for value in ['owned-fixture', '0']:
                with self.subTest(header=header, value=value):
                    data = self.request(); data['server'][header] = value
                    self.assertFalse(self.php(**data)['pure'])
        for path in ['/store2/pub-crawl-28/', '/staging/store2/nye-pub-crawl-32/', '/staging/store2/cart/', '/staging/store2/checkout/', '/staging/wp-json/ktk-storefront/v1/products/pub-crawl-28', '/staging/store2/pub-crawl-28//', '/staging/store2/%70ub-crawl-28/']:
            data = self.request(); data['server']['REQUEST_URI'] = path + '?' + data['server']['QUERY_STRING']
            self.assertFalse(self.php(**data)['pure'], path)
        for key in ['cookies', 'post']:
            data = self.request(); data[key] = {'fixture': '1'}
            self.assertFalse(self.php(**data)['pure'])

    def test_query_input_types_host_method_and_uri_must_agree(self):
        variants = [dict(get={'utm_source': 'other', 'ad_id': '9876543210123456789'}), dict(get={'utm_source': 'google', 'ad_id': 123}), dict(get={'utm_source': 'google', 'ad_id': ['123']})]
        for overrides in variants:
            self.assertFalse(self.php(**self.request(**overrides))['pure'])
        for key, value in [('HTTP_HOST', 'www.krawlthroughkrakow.com'), ('REQUEST_METHOD', 'POST'), ('REQUEST_METHOD', 'OPTIONS'), ('REQUEST_URI', '/staging/store2/pub-crawl-28/?ad_id=other')]:
            data = self.request(); data['server'][key] = value
            self.assertFalse(self.php(**data)['pure'])

    def test_private_response_requires_filter_api_and_respects_explicit_false_flag(self):
        for api, flags, ready in [(False, {}, False), (True, {}, True), (True, {'DONOTCACHEPAGE': False}, False)]:
            with self.subTest(api=api, flags=flags):
                result = self.php(mode='privacy', source=str(CONTEXT), nativeFilterApi=api, flags=flags)
                self.assertEqual(result['ready'], ready)
                self.assertEqual(result['noCacheFlag'], ready)
                self.assertTrue(result['generationDenied'])
                expected = [['do_rocket_generate_caching_files', 'ktk_staging_saved_campaign_disable_generation', result['maximumPriority']]] if ready else []
                self.assertEqual(result['hooks'], expected)

    def test_generated_fragment_requires_private_response_readiness_before_ignoring_ad_id(self):
        # Exercise the actual generated branch with source-bound helper doubles.
        # Real cookie syntax, native serving/filter API and HTTP headers are
        # covered separately by the retained native/browser acceptance evidence.
        helper = b'''<?php
function ktk_staging_campaign_cache_context_ready(){return true;}
function ktk_staging_campaign_cache_request_allowed(...$args){return $GLOBALS['fixture_input']['publicAllowed'];}
function ktk_staging_saved_campaign_cache_request_allowed(...$args){return $GLOBALS['fixture_input']['savedAllowed'];}
function ktk_staging_saved_campaign_private_response(){$GLOBALS['fixture_private_calls']=($GLOBALS['fixture_private_calls']??0)+1;return $GLOBALS['fixture_input']['privateReady'];}
'''
        self.helper.write_bytes(helper)
        producer = PRODUCER.read_bytes()
        expected = sha(CONTEXT.read_bytes()).encode()
        self.assertEqual(producer.count(expected), 2)
        self.producer.write_bytes(producer.replace(expected, sha(helper).encode()))
        path = self.include_fragment()
        for public, saved, ready, ignored, calls in [
            (True, True, False, True, 0),
            (False, False, True, False, 0),
            (False, True, False, False, 1),
            (False, True, True, True, 1),
        ]:
            with self.subTest(public=public, saved=saved, ready=ready):
                result = self.php(mode='include', source=str(path), publicAllowed=public, savedAllowed=saved, privateReady=ready)
                self.assertEqual(result['keys'], ['utm_source', 'ad_id'] if ignored else ['utm_source'])
                self.assertEqual(result['privateCalls'], calls)

    def test_only_exact_subsite_target_and_known_buffer_format_change(self):
        correct = self.root.as_posix() + '/wp-content/wp-rocket-config/krawlthroughkrakow.com.staging.php'
        targets = [[], [correct, correct], [correct + '.unknown'], [correct, correct + '.unknown'], correct, [correct.replace('.staging.php', '.php')]]
        for files in targets:
            with self.subTest(files=files):
                self.assertEqual(self.produced(files=files)['after'], self.buffer)
        for buffer in [None, ' ' + self.buffer, self.buffer + '?>', self.buffer.replace('$rocket_cache_ignored_parameters = ', '$different = '), self.buffer + '$rocket_cache_ignored_parameters = array();', self.buffer + '/* KTK staging public campaign cache unknown */']:
            with self.subTest(buffer=str(buffer)[:70]):
                self.assertEqual(self.produced(buffer=buffer)['after'], buffer)

    def test_producer_keeps_every_original_byte_and_is_idempotent(self):
        facts = self.produced()
        self.assertTrue(facts['after'].startswith(self.buffer))
        self.assertNotEqual(facts['after'], self.buffer)
        self.assertEqual(facts['after'], facts['repeat'])
        self.assertEqual(facts['after'].count('BEGIN KTK staging public campaign cache v1'), 1)
        self.assertEqual(facts['hooks'], [['rocket_config_file', 'ktk_staging_campaign_cache_config', 10, 2]])

    def test_admin_and_async_regeneration_preserve_fragment(self):
        for flag in ['WP_ADMIN', 'DOING_AJAX', 'REST_REQUEST', 'DONOTCACHEPAGE']:
            with self.subTest(flag=flag):
                facts = self.produced(flags={flag: True})
                self.assertTrue(facts['after'].startswith(self.buffer))
                self.assertNotEqual(facts['after'], self.buffer)
                self.assertEqual(facts['after'], facts['repeat'])

    def test_wrong_site_or_disabled_consent_preserves_native_buffer(self):
        for args in [dict(home='https://krawlthroughkrakow.com/'), dict(site='https://owned.invalid/staging/'), dict(consent=False)]:
            self.assertEqual(self.produced(**args)['after'], self.buffer)

    def test_changed_or_missing_helper_preserves_native_buffer(self):
        self.helper.write_bytes(self.helper_body + b'\n')
        self.assertEqual(self.produced()['after'], self.buffer)
        self.helper.unlink()
        self.assertEqual(self.produced()['after'], self.buffer)

    def test_fragment_includes_healthy_helper_but_missing_hash_change_refuses(self):
        path = self.include_fragment()
        self.assertEqual(self.php(mode='include', source=str(path))['keys'], ['utm_source', 'ad_id'])
        self.helper.write_bytes(self.helper_body + b'\n')
        self.assertEqual(self.php(mode='include', source=str(path))['keys'], ['utm_source'])
        self.helper.unlink()
        self.assertEqual(self.php(mode='include', source=str(path))['keys'], ['utm_source'])

    def test_equal_byte_symlink_helper_is_refused_by_producer_and_fragment(self):
        path = self.include_fragment()
        healthy = self.produced()
        self.assertNotEqual(healthy['after'], self.buffer)
        self.assertEqual(self.php(mode='include', source=str(path))['keys'], ['utm_source', 'ad_id'])
        target = self.mu / 'same-bytes.php'; target.write_bytes(self.helper_body)
        self.helper.unlink()
        try:
            os.symlink(target, self.helper)
        except OSError as error:
            self.skipTest('Host disallows creating symlinks; Linux/native scope required: ' + str(error))
        self.assertTrue(self.helper.is_symlink())
        self.assertEqual(sha(self.helper.read_bytes()), sha(self.helper_body))
        self.assertEqual(self.produced()['after'], self.buffer)
        self.assertEqual(self.php(mode='include', source=str(path))['keys'], ['utm_source'])

    def test_source_pins_bind_current_owned_application_without_shipping_native_config(self):
        source = CONTEXT.read_text(encoding='utf-8')
        pins = dict(re.findall(r"'([^']+)'=>'([0-9a-f]{64})'", source))
        self.assertEqual(len(pins), 11)
        owned = {name: digest for name, digest in pins.items() if name.startswith(('plugins/ktk-storefront/', 'mu-plugins/'))}
        self.assertEqual(len(owned), 6)
        for name, digest in owned.items():
            self.assertEqual(sha((ROOT / 'staging/wp-content' / name).read_bytes()), digest, name)
        self.assertNotIn('wp-rocket-config/krawlthroughkrakow.com.staging.php', pins)
        ready = source.split('function ktk_staging_campaign_cache_context_ready()', 1)[1].split('function ktk_staging_campaign_cache_request_allowed', 1)[0]
        self.assertNotIn('WP_ADMIN', ready)
        self.assertIn("basename($root)!=='staging'", ready)
        self.assertIn('is_link($path)', ready)
        self.assertIn('hash_file', ready)


if __name__ == '__main__':
    unittest.main()
