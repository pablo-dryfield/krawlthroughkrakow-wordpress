"""Offline production variants for the reviewed storefront. No hosting or network.

Requires a freshly verified production hash snapshot and the four current live
tracking scripts. Preserves their unrelated form/content/consent implementation.
"""
from __future__ import annotations
import argparse, hashlib, json, re, subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
STAGING = 'https://krawlthroughkrakow.com/staging/'
PRODUCTION = 'https://krawlthroughkrakow.com/'
TRACKING = ['mu-plugins/ktk-site-integrations-assets/site.js', 'mu-plugins/ktk-code-pages-assets/runtime.js', 'mu-plugins/ktk-homepage-assets/parity.js', 'mu-plugins/ktk-homepage-assets/site.js']
NYE_GUARD = 'mu-plugins/ktk-code-pages-assets/nye-inline-styles.php'
sha = lambda value: hashlib.sha256(value).hexdigest()

def rebase_public_style(value):
    if isinstance(value, str):
        return value.replace(STAGING, PRODUCTION).replace('//krawlthroughkrakow.com/staging/', '//krawlthroughkrakow.com/')
    if isinstance(value, list): return [rebase_public_style(item) for item in value]
    if isinstance(value, dict): return {key: rebase_public_style(item) for key,item in value.items()}
    return value

def php_data(path):
    return subprocess.check_output(['php', '-r', "define('ABSPATH',getcwd());echo json_encode(require $argv[1],JSON_UNESCAPED_SLASHES|JSON_UNESCAPED_UNICODE);", str(path)])

def data_template(data):
    encoded = json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('\\', '\\\\').replace("'", "\\'")
    return ("<?php\n/** Generated production style bindings; original CSS rules retained. */\nif (!defined('ABSPATH')) { exit; }\nreturn json_decode('" + encoded + "', true, 512, JSON_THROW_ON_ERROR);\n").encode('utf-8')

def tracking_variant(raw):
    text = raw.decode('utf-8')
    if 'const incomingValue = ' in text:
        if 'params.getAll(key)' not in text: raise ValueError('Unknown existing tracking reader')
        return raw
    match = re.search(r'(?m)^([ ]*)const keys = \[[^\n]+;', text)
    if not match or text.count('query.get(key)') != 3: raise ValueError('Exact existing tracking block required')
    indent = match[1]
    helper = '\n' + indent + '// Google appends the suffix after the original URL: last usable value wins.\n' + indent + "const incomingValue = (params, key) => params.getAll(key).map(value => value.trim()).filter(value => value && !/[{}]/.test(value)).at(-1) || '';"
    candidate = text[:match.end()] + helper + text[match.end():]
    candidate = candidate.replace('query.get(key)', 'incomingValue(query, key)')
    if candidate.replace('incomingValue(query, key)', 'query.get(key)').replace(helper, '') != text: raise ValueError('Tracking inverse failed')
    return candidate.encode('utf-8')

def environment_variant(name, raw):
    if not name.endswith(('.js', '.php')): return raw
    text = raw.decode('utf-8')
    if name.endswith('/class-ktk-storefront.php'):
        # This test stream remains staging-only. Never enable it in production.
        start = text.index('\tpublic static function staging_ga4_purchase_config() {')
        end = text.index('\n\t}', start) + len('\n\t}')
        ga4 = text[start:end]
        text = text[:start] + '__RETAIN_STAGING_GA4__' + text[end:]
        text = text.replace(STAGING, PRODUCTION).replace('#^/staging/store(?:/', '#^/store(?:/')
        return text.replace('__RETAIN_STAGING_GA4__', ga4).encode('utf-8')
    if name.endswith('/assets/storefront.js'):
        # Only exact canonical environment literals change, never event/config IDs.
        return text.replace(STAGING, PRODUCTION).replace('/staging/store2', '/store2').replace('ktk_consent_staging_', 'ktk_consent_production_').encode('utf-8')
    if name.endswith('/class-ktk-storefront-catalog-view.php'):
        client = (ROOT / 'staging/wp-content/plugins/ktk-storefront/assets/storefront.js').read_bytes()
        production_client = environment_variant('plugins/ktk-storefront/assets/storefront.js', client)
        # URL specialization changes the byte count as well as the digest.
        # Retain exact guards; never make a differently sized client eligible.
        array_guard = "'/assets/storefront.js' => array( " + str(len(client)) + ", '" + sha(client) + "' )"
        size_guard = 'filesize( $client ) !== ' + str(len(client))
        if text.count(array_guard) != 2 or text.count(size_guard) != 1:
            raise ValueError('Three exact reviewed product client-size guards required')
        text = text.replace(array_guard, array_guard.replace(str(len(client)), str(len(production_client)), 1))
        text = text.replace(size_guard, 'filesize( $client ) !== ' + str(len(production_client)))
        return text.replace(STAGING, PRODUCTION).replace('/staging/store2', '/store2').encode('utf-8')
    if name.endswith(('/class-ktk-storefront-product-avif.php', '/class-ktk-storefront-catalog-avif.php', '/class-ktk-storefront-product-responsive.php')) or name == 'mu-plugins/ktk-product-api-cache.php':
        return text.replace(STAGING, PRODUCTION).replace('/staging/store2', '/store2').encode('utf-8')
    return raw

def prepare(snapshot, live_sources, destination):
    state = snapshot['after']
    if state['identity']['home'] != PRODUCTION or state['identity']['siteurl'] != PRODUCTION: raise ValueError('Verified production identity required')
    known = {'mu-plugins/' + n: h for n,h in state['ownedContentFiles'].items()}
    known.update({('mu-plugins/' + n[3:] if n.startswith('mu/') else 'plugins/ktk-storefront/' + n[11:]): h for n,h in state['protectedFiles'].items()})
    source = {}
    plugin = ROOT / 'staging/wp-content/plugins/ktk-storefront'
    for path in sorted(plugin.rglob('*')):
        relative = path.relative_to(plugin).as_posix()
        if relative.startswith('frontend/') or not path.is_file(): continue
        if path.is_symlink(): raise ValueError('No source symlinks')
        source['plugins/ktk-storefront/' + relative] = path.read_bytes()
    source['mu-plugins/ktk-product-api-cache.php'] = (ROOT / 'staging/wp-content/mu-plugins/ktk-product-api-cache.php').read_bytes()
    output = {name: environment_variant(name, raw) for name,raw in source.items()}
    # Bind the consent font-only reuse to the existing production dependencies.
    main = 'plugins/ktk-storefront/includes/class-ktk-storefront.php'
    text = output[main].decode('utf-8')
    for name in ['ktk-consent.php', 'ktk-consent-assets/notice.html', 'ktk-consent-assets/consent.css', 'ktk-homepage-assets/montserrat-variable-latin.woff2']:
        original = (ROOT / 'staging/wp-content/mu-plugins' / name).read_bytes()
        actual = known['mu-plugins/' + name]
        if sha(original) != actual:
            text = text.replace(sha(original), actual)
            if name == 'ktk-consent-assets/consent.css':
                text = text.replace('consent.css?v=' + sha(original)[:12], 'consent.css?v=' + actual[:12])
    output[main] = text.encode('utf-8')
    # Rebind data-only style templates, including their canonical JSON digest.
    # The unpruned source guard translates only the two exact owned URL roots.
    styles_name = 'plugins/ktk-storefront/includes/catalog-initial-styles-template.php'
    manifest_name = 'plugins/ktk-storefront/includes/catalog-view-manifest.php'
    styles = json.loads(php_data(plugin/'includes/catalog-initial-styles-template.php'))
    production_styles = rebase_public_style(styles)
    inputs = json.loads((ROOT/'tools/catalog-style-inputs.json').read_text(encoding='utf-8'))
    for row in production_styles['styles']:
        original = inputs['styles'][row['id']]['css']
        if sha(original.encode()) != row['beforeSHA256']: raise ValueError('Original style input guard differs')
        row['beforeSHA256'] = sha(rebase_public_style(original).encode())
    output[styles_name] = data_template(production_styles)
    style_path = destination/styles_name; style_path.parent.mkdir(parents=True, exist_ok=True); style_path.write_bytes(output[styles_name])
    manifest_data = json.loads(php_data(plugin/'includes/catalog-view-manifest.php'))
    manifest_data['initialStyles'].update(bytes=len(output[styles_name]), sha256=sha(output[styles_name]), dataSHA256=sha(php_data(style_path)))
    output[manifest_name] = data_template(manifest_data)
    # Rebind exact dependency hashes after production environment specialization.
    changes = {sha(source[name]): sha(raw) for name,raw in output.items() if name in source and raw != source[name]}
    for _pass in range(8):
        changed = False
        for name,raw in list(output.items()):
            if not name.endswith('.php'): continue
            candidate = raw
            for before,after in changes.items(): candidate = candidate.replace(before.encode(), after.encode())
            if candidate != raw:
                output[name] = candidate; changed = True
                changes[sha(raw)] = sha(candidate)
        if not changed: break
    else: raise ValueError('Dependency hash graph did not settle')
    for name in TRACKING:
        raw = (live_sources / name).read_bytes()
        if sha(raw) != known.get(name): raise ValueError('Live source does not match verified snapshot: ' + name)
        output[name] = tracking_variant(raw)
    # Preserve the live NYE style/font payload; rebind only its runtime guard.
    guard = (live_sources / NYE_GUARD).read_bytes()
    if sha(guard) != known.get(NYE_GUARD): raise ValueError('Live NYE guard differs from snapshot')
    runtime = 'mu-plugins/ktk-code-pages-assets/runtime.js'
    old_hash = sha((live_sources / runtime).read_bytes()).encode()
    if guard.count(old_hash) != 1: raise ValueError('Exact NYE runtime guard required')
    output[NYE_GUARD] = guard.replace(old_hash, sha(output[runtime]).encode())
    # No existing production file is deleted. Retain all earlier image/font variants.
    targets = {name: {'before': known.get(name), 'after': sha(raw), 'bytes': len(raw)} for name,raw in output.items() if known.get(name) != sha(raw)}
    destination.mkdir(parents=True, exist_ok=True)
    for name in output:
        path = destination / name; path.parent.mkdir(parents=True, exist_ok=True); path.write_bytes(output[name])
    manifest = {'scope': 'Reviewed storefront SEO/speed and attribution only', 'productionIdentity': PRODUCTION, 'targets': targets, 'deletions': [], 'testGa4Retained': True, 'preservedLiveTrackingScripts': TRACKING, 'sourceFiles': {name: sha(raw) for name,raw in source.items()}}
    (destination / 'manifest.json').write_text(json.dumps(manifest, indent=2), encoding='utf-8')
    return manifest

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--snapshot', type=Path, required=True)
    parser.add_argument('--live-sources', type=Path, required=True)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    result = prepare(json.loads(args.snapshot.read_text(encoding='utf-8')), args.live_sources, args.output)
    print(json.dumps({'prepared': len(result['targets']), 'deletions': 0, 'networkRequests': 0, 'testGa4Retained': True}))
