"""Exercise public-evidence exceptions with the actual pinned secret scanner."""
from pathlib import Path
import argparse
import hashlib
import json
import re
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
SURFACES = 'docs/seo/non-blog-production-staging-comparison-2026-11-29/evidence-summary.json'
ACCEPTANCE = 'docs/seo/blog-production-copy-2026-11-28/STAGING-LISTINGS-ACCEPTANCE.json'


def scan(executable, config, directory, output):
    result = subprocess.run(
        [str(executable), 'dir', str(directory), '--config', str(config),
         '--redact', '--no-banner', '--report-format', 'json',
         '--report-path', str(output)],
        capture_output=True, timeout=30,
    )
    findings = json.loads(output.read_text(encoding='utf-8'))
    assert result.returncode == (1 if findings else 0), 'Scanner must finish normally'
    assert all(row['Secret'] == 'REDACTED' for row in findings), 'Redacted controls required'
    return len(findings)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--gitleaks', type=Path, required=True)
    parser.add_argument('--output', type=Path)
    args = parser.parse_args()
    executable = args.gitleaks.resolve()
    assert executable.is_file(), 'Use the installed checksum-verified scanner'
    if args.output:
        assert not args.output.exists(), 'Preserve earlier verification evidence'

    public = json.loads((ROOT / SURFACES).read_text(encoding='utf-8'))
    # Read the existing public identifiers/checksum; no credential is created.
    def leaves(value):
        if isinstance(value, dict):
            yield value
            for child in value.values():
                yield from leaves(child)
        elif isinstance(value, list):
            for child in value:
                yield from leaves(child)
    identifier = next(row['key'] for row in leaves(public)
                      if isinstance(row.get('key'), str)
                      and re.fullmatch(r'surface-[a-f0-9]{12}', row['key']))
    record = json.loads((ROOT / ACCEPTANCE).read_text(encoding='utf-8'))
    checksum = record['officialSourceProfile']['functions']['ecwid_check_api_cache']
    assert re.fullmatch(r'[a-f0-9]{64}', checksum)
    changed = ('1' if checksum[0] != '1' else '0') + checksum[1:]
    cases = {
        'allowed': {
            SURFACES: {'items': [{'key': identifier}]},
            ACCEPTANCE: {'profile': {'functions': {'ecwid_check_api_cache': checksum}}},
        },
        'negative': {
            SURFACES: {'items': [{'key': checksum}]},
            ACCEPTANCE: {'profile': {'functions': {'ecwid_check_api_cache': changed}}},
            'docs/seo/unreviewed/route.json': {'items': [{'key': identifier}]},
            'docs/seo/unreviewed/function.json': {'ecwid_check_api_cache': checksum},
        },
    }
    report = {'passed': False, 'configSHA256': hashlib.sha256(
        (ROOT / '.gitleaks.toml').read_bytes()).hexdigest(), 'cases': []}
    with tempfile.TemporaryDirectory(prefix='ktk-secret-scan-controls-') as temporary:
        directory = Path(temporary).resolve()
        assert directory.parent == Path(tempfile.gettempdir()).resolve()
        assert directory.name.startswith('ktk-secret-scan-controls-')
        baseline = directory / 'default.toml'
        baseline.write_text('[extend]\nuseDefault = true\n', encoding='utf-8')
        for label, files in cases.items():
            fixture = directory / label
            fixture.mkdir()
            for name, value in files.items():
                target = fixture / name
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_text(json.dumps(value, indent=2) + '\n', encoding='utf-8')
            default_count = scan(executable, baseline, fixture,
                                 directory / (label + '-default.json'))
            configured_count = scan(executable, ROOT / '.gitleaks.toml', fixture,
                                    directory / (label + '-configured.json'))
            assert default_count == len(files), 'Every control must first be detectable'
            assert configured_count == (0 if label == 'allowed' else len(files)), \
                'Exceptions must retain other values in the same file and all other files'
            report['cases'].append({'case': label, 'defaultFindings': default_count,
                                    'configuredFindings': configured_count})
    report['passed'] = True
    if args.output:
        args.output.write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')
    print(json.dumps(report))


if __name__ == '__main__':
    main()
