"""Independently recompute the twelve public-route lab rows. Offline, no mutations/network."""
from pathlib import Path
import argparse, hashlib, json, math, re, statistics
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]


def verify(folder):
    load = lambda path: json.loads(path.read_text(encoding='utf-8'))
    sha = lambda data: hashlib.sha256(data).hexdigest()
    data = load(folder / 'CURRENT-LABS.json')
    assert data['complete'] and data['executionPassed'] and not data['errors'] and not data['sourceDirty']
    assert re.fullmatch('[a-f0-9]{40}', data['sourceCommit'])
    assert data['versions'] == {'lighthouse': '13.6.0', 'puppeteer-core': '25.19.0'}
    inventory = load(ROOT / 'docs/seo/site-speed-seo-2026-12-04/progress.json')
    paths = {urlsplit(r['baselineHTML']['finalURL']).path for r in inventory['routes'] if r['baselineHTML']['status'] == 200}
    assert data['path'] in paths and data['environment'] in ['staging', 'production']
    home = 'https://krawlthroughkrakow.com/' + ('staging/' if data['environment'] == 'staging' else '')
    seen, reports, checks = set(), [], 0
    assert len(data['rows']) == 12
    for row in data['rows']:
        assert row['route'] in ['home', 'page'] and row['device'] in ['mobile', 'desktop'] and row['run'] in [1, 2, 3]
        key = f"{data['environment']}-{row['route']}-{row['device']}-{row['run']}"
        assert key == row['key'] and key not in seen
        seen.add(key)
        target = home + (data['path'].lstrip('/') if row['route'] == 'page' else '')
        assert row['target'] == target and row['forwardedWrites'] == 0 and row['googleSDKPresent']
        assert not row['runtimeErrors'] and not row['unknownDependencies'] and not row.get('assetFailures', [])
        assert set(row['validity']) == {'nativeDocument', 'visibleCompleteContent', 'googleSDK', 'expectedInstalledEntry', 'requiredDependencies', 'aboveFoldImages', 'noRuntimeError', 'noForwardedWrites', 'allWorkerTrafficFiltered', 'requiredWorkerDependencies'} and all(row['validity'].values())
        prefix = folder / 'labs' / key
        raw = Path(str(prefix) + '.json').read_bytes()
        lhr = json.loads(raw)
        doc = Path(str(prefix) + '-document.html').read_bytes()
        requests = load(Path(str(prefix) + '-requests.json'))
        assert requests and all(r['method'] in ['GET', 'HEAD'] for r in requests if r['outcome'].startswith('allowed'))
        assert lhr['lighthouseVersion'] == '13.6.0' and lhr['finalUrl'] == target and not lhr.get('runtimeError')
        assert sha(doc) == row['documentSHA256'] and b'id="ktk-consent-bootstrap"' in doc
        sdk = [r for r in lhr['audits']['network-requests']['details']['items'] if r.get('resourceType') == 'Script' and
               ((urlsplit(r['url']).netloc == 'krawlthroughkrakow.com' and urlsplit(r['url']).path == '/9z78/') or
                (urlsplit(r['url']).netloc == 'www.googletagmanager.com' and urlsplit(r['url']).path == '/gtag/js'))]
        assert sum(r['statusCode'] == 200 and r['resourceSize'] > 100000 for r in sdk) == 1
        bodies = row.get('sdkBodyProofs', [])
        assert any(r['status'] == 200 and r['bytes'] > 100000 and re.fullmatch('[a-f0-9]{64}', r['sha256']) for r in bodies)
        worker = row['workerNetwork']
        assert not worker['errors']
        for request in worker['requests']:
            assert not request['continued'] or (request['method'] in ['GET', 'HEAD'] and request['outcome'].startswith('allowed'))
            assert request['method'] != 'GET' or request['outcome'] != 'blocked-unknown'
        if data['environment'] == 'staging' and row['route'] == 'page' and b'id="ktk-storefront-product-bootstrap"' in doc:
            manifest_name = 'nye-product-client.json' if data['path'] == '/store2/nye-pub-crawl-32/' else 'product-client.json'
            client = load(ROOT / 'staging/wp-content/plugins/ktk-storefront/assets' / manifest_name)
            assert client['version'] == 1 and ('/' + client['entry'] + '"').encode() in doc
            proofs = row['entryBodyProofs']
            def name(proof):
                if proof.get('file'):
                    return proof['file']
                # Earlier native observers bound one exact entry URL in source
                # and recorded its body digest/size rather than repeating its name.
                candidates = [key for key, value in client['files'].items() if value['sha256'] == proof['sha256'] and value['bytes'] == proof['bytes']]
                assert len(candidates) == 1
                return candidates[0]
            assert any(name(proof) == client['entry'] for proof in proofs)
            for proof in proofs:
                expected = client['files'].get(name(proof))
                assert expected and proof['status'] == 200 and proof['sha256'] == expected['sha256'] and proof['bytes'] == expected['bytes']
        a = lhr['audits']
        actual = {'score': lhr['categories']['performance']['score'] * 100,
                  'LCP': a['largest-contentful-paint']['numericValue'], 'FCP': a['first-contentful-paint']['numericValue'],
                  'TBT': a['total-blocking-time']['numericValue'], 'CLS': a['cumulative-layout-shift']['numericValue'],
                  'bytes': a['total-byte-weight']['numericValue'], 'benchmark': lhr['environment']['benchmarkIndex']}
        for key2, value in actual.items():
            assert math.isfinite(value) and math.isclose(value, row[key2], abs_tol=1e-8)
            checks += 1
        reports.append({'key': key, 'rawSHA256': sha(raw), 'documentSHA256': sha(doc), 'cache': row['cache']})
    medians, relative, extremes = {}, [], {}
    for device in ['mobile', 'desktop']:
        for route in ['home', 'page']:
            rows = [r for r in data['rows'] if r['device'] == device and r['route'] == route]
            key = device + '-' + route
            medians[key] = {k: statistics.median(r[k] for r in rows) for k in ['score', 'LCP', 'FCP', 'TBT', 'CLS', 'bytes', 'benchmark']}
            extremes[key] = {k: {'min': min(r[k] for r in rows), 'max': max(r[k] for r in rows)} for k in ['score', 'LCP', 'TBT', 'CLS']}
            for k, v in medians[key].items():
                assert math.isclose(v, data['assessment']['medians'][key][k], abs_tol=1e-8)
                checks += 1
        h, p = medians[device + '-home'], medians[device + '-page']
        values = {'LCP': p['LCP'] <= h['LCP'] + max(200, h['LCP'] * .1), 'TBT': p['TBT'] <= h['TBT'] + 50,
                  'CLS': p['CLS'] <= .1, 'score': p['score'] >= h['score'] - 3}
        relative.extend({'device': device, 'metric': k, 'pass': v} for k, v in values.items())
    p = medians['mobile-page']
    absolute = {'LCP': p['LCP'] <= 2500, 'TBT': p['TBT'] <= 200, 'CLS': p['CLS'] <= .1, 'score': p['score'] >= 95}
    assert relative == data['assessment']['checks'] and absolute == data['assessment']['absoluteMobileAims']
    assert data['assessment']['passed'] == all(r['pass'] for r in relative)
    return {'verified': True, 'sourceCommit': data['sourceCommit'], 'environment': data['environment'], 'path': data['path'],
            'rawRows': 12, 'rawMetricAndMedianChecks': checks, 'medians': medians, 'relativeChecks': relative,
            'absoluteMobileAims': absolute, 'sampleExtremes': extremes, 'allDocumentsHIT': all(r['cache'] == 'HIT' for r in reports),
            'zeroForwardedWrites': True, 'workerNetworkFiltered': True, 'sourceBoundOptionalProductModules': True, 'completeGoogleSDKBodyObserved': True, 'existingGoogleSDKLoadedAndInitialized': True, 'rawReports': reports,
            'scope': 'Independent offline raw-report, complete SDK body, optional product-module source digest and page/worker request-log audit. All samples, cold cache and timing failures remain. Not route/field/ranking/conversion or universal-score certification.'}


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('folder', type=Path)
    p.add_argument('--output', type=Path, required=True)
    a = p.parse_args()
    assert not a.output.exists(), 'New independent output required; never overwrite prior evidence'
    result = verify(a.folder)
    a.output.write_text(json.dumps(result, indent=2) + '\n', encoding='utf-8')
    print(json.dumps({k: v for k, v in result.items() if k not in ['rawReports', 'sampleExtremes', 'relativeChecks']}))
