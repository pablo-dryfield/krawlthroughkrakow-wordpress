#!/usr/bin/env python3
"""Rebind owned source hashes only; never ship or modify native cache configuration."""
from pathlib import Path
import argparse
import hashlib
import json
import re

ROOT = Path(__file__).resolve().parents[1]
CONTENT = ROOT / 'staging/wp-content'


def build(check=False):
    context = CONTENT / 'mu-plugins/ktk-staging-campaign-cache-context.php'
    before = context.read_bytes()
    after = before
    owned = [
        'plugins/ktk-storefront/includes/class-ktk-storefront.php',
        'plugins/ktk-storefront/includes/class-ktk-storefront-catalog-view.php',
        'plugins/ktk-storefront/includes/class-ktk-storefront-product-view.php',
        'plugins/ktk-storefront/includes/product-view-manifest.php',
    ]
    for name in owned:
        path = CONTENT / name
        if not path.is_file() or path.is_symlink():
            raise RuntimeError('Owned regular source required: ' + name)
        pattern = re.compile(re.escape(("'" + name + "'=>'").encode()) + rb'[a-f0-9]{64}')
        if len(pattern.findall(after)) != 1:
            raise RuntimeError('One exact owned context binding required: ' + name)
        after = pattern.sub(("'" + name + "'=>'" + hashlib.sha256(path.read_bytes()).hexdigest()).encode(), after)
    digest = hashlib.sha256(after).hexdigest().encode()
    producer = CONTENT / 'mu-plugins/ktk-staging-campaign-cache.php'
    producer_before = producer.read_bytes()
    patterns = [
        rb"(hash_file\('sha256',\$helper\)!==')[a-f0-9]{64}",
        rb"(hash_file\('sha256',\$ktk_staging_campaign_context\)===')[a-f0-9]{64}",
    ]
    producer_after = producer_before
    for pattern in patterns:
        if len(re.findall(pattern, producer_after)) != 1:
            raise RuntimeError('One exact producer context binding required')
        producer_after = re.sub(pattern, lambda m: m[1] + digest, producer_after)
    cover = CONTENT / 'mu-plugins/ktk-staging-product-cover-preload.php'
    cover_before = cover.read_bytes()
    pattern = rb"(private const CONTEXT_SHA256 = ')[a-f0-9]{64}"
    if len(re.findall(pattern, cover_before)) != 1:
        raise RuntimeError('One exact cover context binding required')
    cover_after = re.sub(pattern, lambda m: m[1] + digest, cover_before)
    client = json.loads((CONTENT / 'plugins/ktk-storefront/assets/product-client.json').read_bytes())
    entry = client.get('entry')
    if not isinstance(entry, str) or not re.fullmatch(r'storefront-product-[a-f0-9]{16}\.js', entry):
        raise RuntimeError('One canonical product entry required')
    pattern = rb"(private const PRODUCT_ENTRY = ')[a-z0-9.-]+"
    if len(re.findall(pattern, cover_after)) != 1:
        raise RuntimeError('One exact cover product entry binding required')
    cover_after = re.sub(pattern, lambda m: m[1] + entry.encode(), cover_after)
    optimizer = CONTENT / 'mu-plugins/ktk-staging-pub-native-optimizers.php'
    optimizer_before = optimizer.read_bytes()
    pattern = rb"(private const CONTEXT_SHA256 = ')[a-f0-9]{64}"
    if len(re.findall(pattern, optimizer_before)) != 1:
        raise RuntimeError('One exact Pub Crawl optimizer context binding required')
    optimizer_after = re.sub(pattern, lambda m: m[1] + digest, optimizer_before)
    outputs = {context: after, producer: producer_after, cover: cover_after,
               optimizer: optimizer_after}
    changed = [p.relative_to(ROOT).as_posix() for p, body in outputs.items() if p.read_bytes() != body]
    if check and changed:
        raise RuntimeError('Regenerate staging source bindings: ' + ', '.join(changed))
    if not check:
        for path, body in outputs.items():
            path.write_bytes(body)
    return dict(passed=True, check=check, changed=changed, contextSHA256=digest.decode(),
                ownedBindings=len(owned), nativeConfigurationActions=0, hostingActions=0,
                scope='Local source hashes only. Native serving/privacy/expiry/query logic is unchanged; existing guarded runtime-config rebinding is still mandatory before deployment.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    print(json.dumps(build(parser.parse_args().check), indent=2))
