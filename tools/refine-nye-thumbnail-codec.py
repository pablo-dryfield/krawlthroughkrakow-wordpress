"""Reproduce reviewed NYE240px AVIF choices; retain every original and older asset."""
from pathlib import Path
from io import BytesIO
import argparse, hashlib, json, math, subprocess
import PIL
from PIL import Image, ImageChops, ImageOps, ImageStat, features

ROOT = Path(__file__).resolve().parents[1]
PLUGIN = ROOT / 'staging/wp-content/plugins/ktk-storefront'
sha = lambda value: hashlib.sha256(value).hexdigest()
BEFORE = {
    'tools/fixtures/product-responsive-32.json': '13ec334835d64b3441879beff2fe01b49bb6d0710a4ac7e926c53823365c8a1e',
    'includes/product-responsive-32.json': 'dafd14529c7795e83ff69cca9097b1a7e9a4fb8e81e01b0f5e191d1ce8f64a22',
    'includes/class-ktk-storefront-product-responsive.php': 'f73a3775593bedbf53fefd24053ad169d7c9209d2bfc98f724c891c5542d26d0',
    'includes/class-ktk-storefront-public-content.php': 'dd92b79e9ef3008546b5ad1ac057bf55d03486fdcbe7d049f92589a6b0cff2f6',
    'includes/class-ktk-storefront-catalog-view.php': '1e50c4ebe2d23a6aeefa3b5b0116808d5d8932b89c36f998a4c59b597f8c6ce4',
}
CHOICES = {
    1: (75, '80b8fa7af41da1dd0fe4d5f7b3485064e3b75d5dc769d299d0f52ca83ab52a85'),
    2: (80, 'ed1843f09d37a5e531a8b15f611aa3a25eb450c2a4cceca8b01e111d31e7bf63'),
    3: (75, 'a9ca73a3cd2edd7542a2c0e0409f605c12a17cfbd6481d8aa502625cc3b76d9b'),
    4: (75, '836a748d459af964cf24ac5127f612b8fdfcbdb282394115a9086253ec6c7e58'),
    5: (70, 'b74957f5562e0846b033f2df2ac5f2e3e00c1e0763d2a6285bae68dd5745b5a9'),
    6: (70, '2c25516b58f6fdf4c419f5b2ca2fcdf29bf03a6af3756012a7f7838993afb6b0'),
    7: (75, '761972311e827289819a4969cc9652fdc4dc64fcce5d5eba765eb3bccd52faef'),
    8: (75, '4fcbe58b7e77a7411fff6d4767eb0821c481a00e8c92302a1886cfd0b921dee5'),
    9: (70, 'b207cabbf14196b0f9e68b56c0d4e96cdb0c6e9c8c8b05715486ab8eb7c0e928'),
    10: (75, 'b6ade526f4049a8a266e914c8ee353fa6f5c672a0f753f308f54fa07a0f42e55'),
    11: (70, '491b6dd96b9f98ac4ecba86c981b8b8f6e3f4f8f57dd8a874171599c9ed294ab'),
    12: (70, '0a1dafd29170a5f64e69371dda278c819ca807ac9b4a0bef475996321b9e325b'),
    13: (70, 'ea873b90b9e93d3685b51375aed2587da9b5a041a2675cea9fef2f5bc2b4dfd6'),
}


def psnr(reference, decoded):
    mse = sum(ImageStat.Stat(ImageChops.difference(reference, decoded)).sum2) / (reference.width * reference.height * 3)
    return 99.0 if mse == 0 else 10 * math.log10(65025 / mse)


def restored_binding(path, old, new, count, digest):
    body = path.read_bytes()
    if old != new and body.count(new.encode()) == count:
        body = body.replace(new.encode(), old.encode())
    if sha(body) != digest or body.count(old.encode()) != count:
        raise ValueError('The complete preceding source differs: ' + path.name)
    return body


def build(originals):
    if (PIL.__version__, features.version('avif')) != ('12.3.0', '1.4.2'):
        raise ValueError('Reviewed Pillow12.3.0/libavif1.4.2 required')
    recipe_raw = (ROOT / 'tools/fixtures/nye-responsive-recipe-before-codec-20261207.json').read_bytes()
    manifest_raw = (ROOT / 'tools/fixtures/nye-responsive-manifest-before-codec-20261207.json').read_bytes()
    if sha(recipe_raw) != BEFORE['tools/fixtures/product-responsive-32.json'] or sha(manifest_raw) != BEFORE['includes/product-responsive-32.json']:
        raise ValueError('Immutable complete before recipes differ')
    recipe, manifest = json.loads(recipe_raw), json.loads(manifest_raw)
    if recipe['productId'] != 32 or len(recipe['images']) != 14 or len(manifest['files']) != 128:
        raise ValueError('Exact NYE14-photo/128-asset cohort required')
    if (json.dumps(manifest, ensure_ascii=False, separators=(',', ':')) + '\n').encode() != manifest_raw:
        raise ValueError('Exact original manifest serialization required')
    # Validate all original assets before producing any candidate or output.
    for name, metadata in manifest['files'].items():
        asset, public = PLUGIN / 'assets' / name, PLUGIN / 'frontend/public' / name
        if asset.is_symlink() or public.is_symlink():
            raise ValueError('Original asset links are not accepted')
        body = asset.read_bytes()
        if sha(body) != metadata['sha256'] or len(body) != metadata['bytes'] or body != public.read_bytes():
            raise ValueError('An original asset differs: ' + name)
    sources = {}
    for path in originals.iterdir():
        if path.is_file() and path.suffix.lower() in {'.jpg', '.jpeg', '.png', '.webp'}:
            if path.is_symlink():
                raise ValueError('Original source links are not accepted')
            sources[sha(path.read_bytes())] = path
    images, changes = {}, []
    for index, (url, item) in enumerate(recipe['images'].items(), 1):
        if index not in CHOICES:
            continue  # The entire14th photo record remains byte-equivalent data.
        source = sources[item['originalSHA256']]
        raw = source.read_bytes()
        if len(raw) != item['originalBytes']:
            raise ValueError('Original photo size differs')
        full = Image.open(BytesIO(raw))
        old = next(v for v in item['variants']['avifVariants'] if v['width'] == 240)
        old_raw = (PLUGIN / 'assets' / old['path']).read_bytes()
        old_image = Image.open(BytesIO(old_raw))
        reference = ImageOps.exif_transpose(full).convert('RGB').resize((old['width'], old['height']), Image.Resampling.LANCZOS)
        before_score = psnr(reference, old_image.convert('RGB'))
        if sha(old_raw) != old['sha256'] or abs(before_score - old['PSNRdB']) > 0.00006:
            raise ValueError('Original-reference/baseline quality differs')
        quality, expected = CHOICES[index]
        encoding = {'quality': quality, 'speed': 2, 'subsampling': '4:4:4', 'max_threads': 1}
        options = dict(encoding)
        for key in ['icc_profile', 'exif']:
            if old_image.info.get(key):
                options[key] = old_image.info[key]
        out = BytesIO()
        reference.save(out, 'AVIF', **options)
        body = out.getvalue()
        decoded = Image.open(BytesIO(body))
        score = psnr(reference, decoded.convert('RGB'))
        if (sha(body) != expected or decoded.size != old_image.size or score < before_score
                or len(body) >= len(old_raw)
                or any(decoded.info.get(key) != old_image.info.get(key) for key in ['icc_profile', 'exif'])):
            raise ValueError('Reviewed smaller/no-lower-quality/profile choice differs')
        name = f'product-images/nye-32-{index:02d}-240-{sha(body)[:12]}.avif'
        replacement = dict(old, path=name, bytes=len(body), sha256=sha(body), quality=quality,
                           PSNRdB=round(score, 4), speed=2, subsampling='4:4:4')
        at = item['variants']['avifVariants'].index(old)
        item['variants']['avifVariants'][at] = replacement
        target = manifest['images'][url]['avif']
        matches = [v for v in target if v['width'] == 240]
        if matches != [{'path': old['path'], 'width': 240}]:
            raise ValueError('One exact original240px candidate required')
        target[target.index(matches[0])] = {'path': name, 'width': 240}
        # Keep all128 previous files in the atomic dependency set as well.
        manifest['files'][name] = {'bytes': len(body), 'sha256': sha(body)}
        images[name] = body
        changes.append({'index': index, 'originalSHA256': item['originalSHA256'], 'before': old,
                        'after': replacement, 'beforeRGBPSNR': before_score, 'afterRGBPSNR': score,
                        'encoding': encoding})
    if len(images) != 13 or len(manifest['files']) != 141:
        raise ValueError('Thirteen additions/all128 retained dependencies required')
    recipe['thumbnailEffort'] = {'version': 1, 'pillow': PIL.__version__, 'libavif': features.version('avif'),
        'policy': 'Thirteen smaller240px AVIF choices from exact original resizes. No lower RGB PSNR, unchanged dimensions/ICC/remaining EXIF; photo14 and every original/old physical asset retained. The shared srcset can select240px for stage too; all larger sizes are exact. Timing/browser/native acceptance is separate.',
        'replacements': changes}
    new_manifest = (json.dumps(manifest, ensure_ascii=False, separators=(',', ':')) + '\n').encode()
    new_recipe = (json.dumps(recipe, ensure_ascii=False, indent=2) + '\n').encode()
    template = (ROOT / 'tools/product-responsive-template.php').read_text(encoding='utf-8')
    if template.count('__MANIFEST_SHA256__') != 1:
        raise ValueError('One exact template binding required')
    if sha(template.replace('__MANIFEST_SHA256__', BEFORE['includes/product-responsive-32.json']).encode()) != BEFORE['includes/class-ktk-storefront-product-responsive.php']:
        raise ValueError('Whole preceding responsive helper differs')
    helper = template.replace('__MANIFEST_SHA256__', sha(new_manifest)).encode()
    subprocess.run(['php', '-l'], input=helper, capture_output=True, check=True)
    public_path = PLUGIN / 'includes/class-ktk-storefront-public-content.php'
    public_before = restored_binding(public_path, BEFORE['includes/class-ktk-storefront-product-responsive.php'],
        sha(helper), 1, BEFORE['includes/class-ktk-storefront-public-content.php'])
    public_after = public_before.replace(BEFORE['includes/class-ktk-storefront-product-responsive.php'].encode(), sha(helper).encode())
    catalog_path = PLUGIN / 'includes/class-ktk-storefront-catalog-view.php'
    catalog_before = restored_binding(catalog_path, BEFORE['includes/class-ktk-storefront-public-content.php'],
        sha(public_after), 2, BEFORE['includes/class-ktk-storefront-catalog-view.php'])
    catalog_after = catalog_before.replace(BEFORE['includes/class-ktk-storefront-public-content.php'].encode(), sha(public_after).encode())
    inverse = {'version': 1, 'helperBeforeSHA256': BEFORE['includes/class-ktk-storefront-product-responsive.php'],
        'helperAfterSHA256': sha(helper), 'publicBeforeSHA256': sha(public_before), 'publicAfterSHA256': sha(public_after),
        'catalogBeforeSHA256': sha(catalog_before), 'catalogAfterSHA256': sha(catalog_after),
        'publicBindingOccurrences': 1, 'catalogBindingOccurrences': 2,
        'scope': 'Only one helper SHA in the whole public resolver and two resolver SHAs in the whole catalogue renderer. Exact older source hashes retained; no business/rendering logic change.'}
    inverse_raw = (json.dumps(inverse, indent=2) + '\n').encode()
    outputs = {ROOT / 'tools/fixtures/product-responsive-32.json': new_recipe,
        PLUGIN / 'includes/product-responsive-32.json': new_manifest,
        PLUGIN / 'includes/class-ktk-storefront-product-responsive.php': helper,
        public_path: public_after, catalog_path: catalog_after,
        ROOT / 'tools/fixtures/nye-thumbnail-codec-source-inverse-20261207.json': inverse_raw}
    for name, body in images.items():
        for folder in ['assets', 'frontend/public']:
            outputs[PLUGIN / folder / name] = body
    return outputs, inverse


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--originals', type=Path, required=True)
    parser.add_argument('--update-reviewed', action='store_true')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    if args.check and args.update_reviewed:
        parser.error('Choose read-only --check or explicit --update-reviewed')
    outputs, inverse = build(args.originals.resolve(strict=True))
    second, second_inverse = build(args.originals.resolve(strict=True))
    if outputs != second or inverse != second_inverse:
        raise ValueError('Non-deterministic reviewed output')
    # Check every existing output before writing any file; unknown changes stop.
    for path, body in outputs.items():
        if path.is_symlink():
            raise ValueError('Output links are not accepted')
        if args.check:
            if not path.is_file() or path.read_bytes() != body:
                raise ValueError('Regenerate reviewed NYE output: ' + str(path))
        elif path.exists() and path.read_bytes() != body:
            key = path.relative_to(ROOT).as_posix().removeprefix('staging/wp-content/plugins/ktk-storefront/')
            if not args.update_reviewed or key not in BEFORE or sha(path.read_bytes()) != BEFORE[key]:
                raise ValueError('Unreviewed existing output differs: ' + str(path))
    if not args.check:
        for path, body in outputs.items():
            path.parent.mkdir(parents=True, exist_ok=True)
            if not path.exists() or path.read_bytes() != body:
                path.write_bytes(body)
    print(json.dumps({'passed': True, 'check': args.check, 'newImages': 13, 'unchangedPhoto': 14,
        'all128PreviousAssetsRetained': True, 'outputs': len(outputs), 'sourceInverse': inverse,
        'dependentGeneration': 'node tools/build-product-view.mjs',
        'scope': 'Local deterministic source candidate only. No hosting, purge, account, production, timing or route acceptance.'}))
