"""Offline production variant of the source-reviewed homepage delivery bundle.

Preserves all live form, consent, tracking and original fallback dependencies.
Only the existing optional loader and its source-derived delivery files change.
"""
from __future__ import annotations
import argparse, hashlib, json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
STAGING = 'https://krawlthroughkrakow.com/staging/'
PRODUCTION = 'https://krawlthroughkrakow.com/'
ASSETS = 'mu-plugins/ktk-homepage-assets/'
LOADER = 'mu-plugins/ktk-homepage-shortcode.php'
sha = lambda raw: hashlib.sha256(raw).hexdigest()


def known_files(state):
    result = {'mu-plugins/' + n: h for n, h in state['ownedContentFiles'].items()}
    result.update({('mu-plugins/' + n[3:] if n.startswith('mu/') else 'plugins/ktk-storefront/' + n[11:]): h for n, h in state['protectedFiles'].items()})
    return result


def prepare(snapshot, live, destination):
    state = snapshot['after']
    if state['identity']['home'] != PRODUCTION or state['identity']['siteurl'] != PRODUCTION:
        raise ValueError('Production identity required')
    source = ROOT / 'staging/wp-content'
    known = known_files(state)
    bundle = json.loads((source / (ASSETS + 'performance-manifest.json')).read_bytes())
    motion = {'ktk-homepage-assets/hero-motion.' + suffix for suffix in ('php', 'js', 'css')}
    if len(bundle['inputs']) != 27 or not motion.issubset(bundle['inputs']) or len(bundle['members']) != 5:
        raise ValueError('Reviewed complete homepage dependency sets required')
    original_manifest = (source / (ASSETS + 'performance-manifest.json')).read_bytes()
    loader = (source / LOADER).read_bytes()
    activation = b"if ( is_file( __DIR__ . '/ktk-homepage-assets/performance-delivery.php' ) ) {\n    try { require_once __DIR__ . '/ktk-homepage-assets/performance-delivery.php'; } catch ( Throwable $error ) { /* Keep the original loader. */ }\n}\n"
    if loader.count(activation) != 1:
        raise ValueError('One existing optional loader required')
    original_loader = (live / LOADER).read_bytes()
    if sha(original_loader) != known.get(LOADER) or loader.replace(activation, b'') != original_loader:
        raise ValueError('Only the reviewed optional loader may differ from live production')
    output = {LOADER: loader}
    for name in bundle['inputs']:
        owned = 'mu-plugins/' + name
        raw = (live / owned).read_bytes()
        if sha(raw) != known.get(owned):
            raise ValueError('Fresh live dependency differs: ' + owned)
        raw = output.get(owned, raw)
        bundle['inputs'][name] = {'bytes': len(raw), 'sha256': sha(raw)}
    # Inline consent CSS must still represent the exact current production sheet.
    css = 'mu-plugins/ktk-consent-assets/consent.css'
    if (live / css).read_bytes() != (source / css).read_bytes():
        raise ValueError('Review changed production consent stylesheet before preparing')
    for name, binding in bundle['members'].items():
        owned = ASSETS + name
        raw = (source / owned).read_bytes()
        if len(raw) != binding['bytes'] or sha(raw) != binding['sha256']:
            raise ValueError('Reviewed minified source differs: ' + owned)
        output[owned] = raw
    bundle['scope'] = 'Production homepage CSS/script delivery; live consent, attribution, forms and complete original fallbacks retained.'
    manifest = (json.dumps(bundle, ensure_ascii=False, separators=(',', ':')) + '\n').encode()
    helper = (source / (ASSETS + 'performance-delivery.php')).read_bytes()
    old_binding = sha(original_manifest).encode()
    if helper.count(old_binding) != 1 or helper.count(STAGING.encode()) != 3 or helper.count(b"$_GET, '/staging/'") != 1:
        raise ValueError('Exact helper identity and manifest guards required')
    helper = helper.replace(old_binding, sha(manifest).encode()).replace(STAGING.encode(), PRODUCTION.encode()).replace(b"$_GET, '/staging/'", b"$_GET, '/'")
    output[ASSETS + 'performance-manifest.json'] = manifest
    output[ASSETS + 'performance-delivery.php'] = helper
    targets = {name: {'before': known.get(name), 'after': sha(raw), 'bytes': len(raw)} for name, raw in output.items() if known.get(name) != sha(raw)}
    if len(targets) != 8:
        raise ValueError('Only the eight reviewed homepage files may change')
    destination.mkdir(parents=True, exist_ok=False)
    for name, raw in output.items():
        target = destination / name
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(raw)
    result = {'scope': bundle['scope'], 'targets': targets, 'deletions': [], 'liveDependencies': bundle['inputs'], 'networkRequests': 0}
    (destination / 'manifest.json').write_text(json.dumps(result, indent=2), encoding='utf-8')
    return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--snapshot', type=Path, required=True)
    parser.add_argument('--live-sources', type=Path, required=True)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    result = prepare(json.loads(args.snapshot.read_bytes()), args.live_sources, args.output)
    print(json.dumps({'prepared': len(result['targets']), 'deletions': 0, 'networkRequests': 0}))
