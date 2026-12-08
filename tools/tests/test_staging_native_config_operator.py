"""Atomic install/rollback refusal contracts on owned local copies; no hosting."""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import tempfile
import unittest

FIXTURE = Path(__file__).with_name('staging-native-config-operator-fixture.php')
sha = lambda b: hashlib.sha256(b).hexdigest()


class StagingNativeConfigOperatorTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory(prefix='ktk-native-atomic-')
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.target = self.root / 'krawlthroughkrakow.com.staging.php'
        self.temporary = self.root / ('.ktk-native-campaign-' + 'a' * 32 + '.php')
        self.before = b'<?php\n/* isolated original fixture */\n'
        self.after = self.before + b'/* isolated candidate fixture */\n'
        self.target.write_bytes(self.before)

    def run_operator(self, **overrides):
        args = dict(target=self.target.as_posix(), before=sha(self.before), replacement=self.after.decode(), temporary=self.temporary.as_posix())
        args.update(overrides)
        run = subprocess.run(['php', str(FIXTURE)], input=json.dumps(args).encode(), capture_output=True, timeout=10)
        self.assertEqual(run.returncode, 0, (run.stdout + run.stderr).decode(errors='replace')[:1000])
        return json.loads(run.stdout)

    def test_exact_atomic_replace_and_inverse_preserve_original_bytes(self):
        result = self.run_operator()
        self.assertTrue(result['ok'], result)
        self.assertEqual(self.target.read_bytes(), self.after)
        self.assertFalse(self.temporary.exists())
        self.assertEqual(result['calls'], ['before-write', 'before-rename', 'after-rename'])
        inverse = self.run_operator(before=sha(self.after), replacement=self.before.decode())
        self.assertTrue(inverse['ok'], inverse)
        self.assertEqual(self.target.read_bytes(), self.before)
        self.assertFalse(self.temporary.exists())

    def test_wrong_original_hash_refuses_without_file_changes(self):
        self.assertFalse(self.run_operator(before='0' * 64)['ok'])
        self.assertEqual(self.target.read_bytes(), self.before)
        self.assertFalse(self.temporary.exists())

    def test_existing_temporary_is_retained_and_refused(self):
        self.temporary.write_bytes(b'pre-existing owned fixture')
        self.assertFalse(self.run_operator()['ok'])
        self.assertEqual(self.temporary.read_bytes(), b'pre-existing owned fixture')
        self.assertEqual(self.target.read_bytes(), self.before)

    def test_foreign_target_basename_and_directory_refuse(self):
        other = self.root / 'other.php'; other.write_bytes(self.before)
        self.assertFalse(self.run_operator(target=other.as_posix())['ok'])
        self.assertFalse(self.run_operator(temporary=(self.root.parent / self.temporary.name).as_posix())['ok'])
        self.assertEqual(other.read_bytes(), self.before)
        self.assertEqual(self.target.read_bytes(), self.before)

    def test_empty_oversized_and_noop_replacements_refuse(self):
        for replacement in ['', 'a' * 65537, self.before.decode()]:
            with self.subTest(length=len(replacement)):
                self.assertFalse(self.run_operator(replacement=replacement)['ok'])
                self.assertEqual(self.target.read_bytes(), self.before)
                self.assertFalse(self.temporary.exists())

    def test_wrong_actor_refuses(self):
        self.assertFalse(self.run_operator(actor=2147483647)['ok'])
        self.assertEqual(self.target.read_bytes(), self.before)

    def test_guard_refusals_before_commit_preserve_target_and_clean_own_temp(self):
        for phase in ['before-write', 'before-rename']:
            with self.subTest(phase=phase):
                self.assertFalse(self.run_operator(fault=phase)['ok'])
                self.assertEqual(self.target.read_bytes(), self.before)
                self.assertFalse(self.temporary.exists())

    def test_external_edit_is_retained_instead_of_overwritten(self):
        result = self.run_operator(fault='external-replacement')
        self.assertFalse(result['ok'])
        self.assertEqual(self.target.read_bytes(), b'external fixture edit')
        self.assertFalse(self.temporary.exists())

    def test_refusal_after_commit_requires_inspection_and_does_not_restore_stale_data(self):
        result = self.run_operator(fault='after-rename')
        self.assertFalse(result['ok'])
        self.assertEqual(self.target.read_bytes(), self.after)
        self.assertFalse(self.temporary.exists())

    def test_linked_source_is_refused_when_platform_permits_fixture(self):
        other = self.root / 'same-bytes.php'; other.write_bytes(self.before)
        self.target.unlink()
        try:
            os.symlink(other, self.target)
        except OSError as error:
            self.skipTest('Host disallows creating symlinks; native/Linux scope required: ' + str(error))
        self.assertFalse(self.run_operator()['ok'])
        self.assertEqual(other.read_bytes(), self.before)
        self.assertTrue(self.target.is_symlink())


if __name__ == '__main__':
    unittest.main()
