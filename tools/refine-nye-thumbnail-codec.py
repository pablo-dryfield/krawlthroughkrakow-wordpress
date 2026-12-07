"""Reproduce reviewed NYE160/240/480px AVIF choices; retain all native original assets."""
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
INTERMEDIATE = {
    'tools/fixtures/product-responsive-32.json': '863ac97a0c9b6d9acc75cff1d61d87e79d307f629a69fe131af852fab50eb45f',
    'tools/fixtures/nye-thumbnail-codec-source-inverse-20261207.json': 'ea23ad49536ef61a0c77ca0b17f271d5077ba6b81ff075dbf42f1ec3d5013e4d',
    'includes/product-responsive-32.json': '7c891bc6a62bb0d5b24870d72382c616771a88a99b1a6cce9d0343ec8fd2d86c',
    'includes/class-ktk-storefront-product-responsive.php': 'fb782a46a64c2759e70ec4cff3ed59b74b757708e7ee5f9d3700bd9b213cadb7',
    'includes/class-ktk-storefront-public-content.php': '248fc0f6d14e05115c888277046e169f3f8a8a49325498c742c47bde7a09a644',
    'includes/class-ktk-storefront-catalog-view.php': 'da75cf0aa653da1655177537e964d7486baf3d26358f528044b68ba1143121ed',
}
CHOICES_SHA256 = '39742cce24a0ff99f90f859e6a24cdb7e1335649c64bbd89b74dc5f5f90c53ba'


def psnr(reference, decoded):
    mse = sum(ImageStat.Stat(ImageChops.difference(reference, decoded)).sum2) / (reference.width * reference.height * 3)
    return 99.0 if mse == 0 else 10 * math.log10(65025 / mse)


def restored_binding(path, old, new, count, digest, intermediate):
    body = path.read_bytes()
    for binding in [new, intermediate]:
        if old != binding and body.count(binding.encode()) == count:
            body = body.replace(binding.encode(), old.encode())
            break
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
    choices_raw = (ROOT / 'tools/fixtures/nye-small-image-codec-choices-20261207.json').read_bytes()
    if sha(choices_raw) != CHOICES_SHA256:
        raise ValueError('Reviewed complete family choices differ')
    policy = json.loads(choices_raw)
    choices = {(v['index'], v['width']): v for v in policy['choices']}
    if len(choices) != 42 or set(choices) != {(i, w) for i in range(1, 15) for w in [160, 240, 480]}:
        raise ValueError('Exact14-photo/three-size choices required')
    intermediate_raw = (ROOT / 'tools/fixtures/nye-responsive-manifest-after-240-20261207.json').read_bytes()
    if sha(intermediate_raw) != INTERMEDIATE['includes/product-responsive-32.json']:
        raise ValueError('Complete intermediate manifest differs')
    intermediate_manifest = json.loads(intermediate_raw)
    original_files = set(manifest['files'])
    intermediate_only = {k: v for k, v in intermediate_manifest['files'].items() if k not in original_files}
    if len(intermediate_only) != 13:
        raise ValueError('Exact13 unpublished intermediate choices required')
    images, changes = {}, []
    for index, (url, item) in enumerate(recipe['images'].items(), 1):
        source = sources[item['originalSHA256']]
        raw = source.read_bytes()
        if len(raw) != item['originalBytes']:
            raise ValueError('Original photo size differs')
        full = Image.open(BytesIO(raw))
        for width in [160, 240, 480]:
            choice = choices[index, width]
            old = next(v for v in item['variants']['avifVariants'] if v['width'] == width)
            if choice['beforePath'] != old['path'] or choice['beforeSHA256'] != old['sha256']:
                raise ValueError('One exact original responsive candidate required')
            old_raw = (PLUGIN / 'assets' / old['path']).read_bytes()
            old_image = Image.open(BytesIO(old_raw))
            reference = ImageOps.exif_transpose(full).convert('RGB').resize((old['width'], old['height']), Image.Resampling.LANCZOS)
            before_score = psnr(reference, old_image.convert('RGB'))
            if sha(old_raw) != old['sha256'] or abs(before_score - old['PSNRdB']) > 0.00006:
                raise ValueError('Original-reference/baseline quality differs')
            quality, expected = choice['quality'], choice['sha256']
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
            if (sha(body) != expected or len(body) != choice['bytes'] or decoded.size != old_image.size
                    or score < before_score or len(body) >= len(old_raw)
                    or any(decoded.info.get(key) != old_image.info.get(key) for key in ['icc_profile', 'exif'])):
                raise ValueError('Reviewed smaller/no-lower-quality/profile choice differs')
            name = f'product-images/nye-32-{index:02d}-{width}-{sha(body)[:12]}.avif'
            replacement = dict(old, path=name, bytes=len(body), sha256=sha(body), quality=quality,
                               PSNRdB=round(score, 4), speed=2, subsampling='4:4:4')
            at = item['variants']['avifVariants'].index(old)
            item['variants']['avifVariants'][at] = replacement
            target = manifest['images'][url]['avif']
            matches = [v for v in target if v['width'] == width]
            if matches != [{'path': old['path'], 'width': width}]:
                raise ValueError('One exact original responsive candidate required')
            target[target.index(matches[0])] = {'path': name, 'width': width}
            manifest['files'][name] = {'bytes': len(body), 'sha256': sha(body)}
            images[name] = body
            changes.append({'index': index, 'originalSHA256': item['originalSHA256'], 'before': old,
                            'after': replacement, 'beforeRGBPSNR': before_score, 'afterRGBPSNR': score,
                            'encoding': encoding})
    if len(images) != 42 or len(manifest['files']) != 170:
        raise ValueError('Forty-two additions/all128 native dependencies required')
    retired = {k: v for k, v in intermediate_only.items() if k not in images}
    if len(retired) != 5:
        raise ValueError('Only five superseded unpublished intermediate candidates may retire')
    recipe['thumbnailEffort'] = {'version': 2, 'pillow': PIL.__version__, 'libavif': features.version('avif'),
        'choicesSHA256': CHOICES_SHA256,
        'policy': 'Forty-two smaller160/240/480px AVIF choices from exact original resizes. No lower RGB PSNR against the native-before encodes, unchanged dimensions/ICC/remaining EXIF; all128 native/original assets and all larger variants retained. Shared stage/thumbnail srcsets both use the same checked replacements. Five superseded unpublished240px files remain in the verified Git/private archive; no hosting deletion. Timing/browser/native acceptance is separate.',
        'retiredUnpublishedFiles': retired, 'replacements': changes}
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
        sha(helper), 1, BEFORE['includes/class-ktk-storefront-public-content.php'],
        INTERMEDIATE['includes/class-ktk-storefront-product-responsive.php'])
    public_after = public_before.replace(BEFORE['includes/class-ktk-storefront-product-responsive.php'].encode(), sha(helper).encode())
    catalog_path = PLUGIN / 'includes/class-ktk-storefront-catalog-view.php'
    catalog_before = restored_binding(catalog_path, BEFORE['includes/class-ktk-storefront-public-content.php'],
        sha(public_after), 2, BEFORE['includes/class-ktk-storefront-catalog-view.php'],
        INTERMEDIATE['includes/class-ktk-storefront-public-content.php'])
    catalog_after = catalog_before.replace(BEFORE['includes/class-ktk-storefront-public-content.php'].encode(), sha(public_after).encode())
    intermediate_inverse_raw = (ROOT / 'tools/fixtures/nye-thumbnail-codec-source-inverse-after-240-20261207.json').read_bytes()
    if sha(intermediate_inverse_raw) != INTERMEDIATE['tools/fixtures/nye-thumbnail-codec-source-inverse-20261207.json']:
        raise ValueError('Complete intermediate source inverse differs')
    inverse = {'version': 2, 'intermediate': json.loads(intermediate_inverse_raw), 'helperBeforeSHA256': BEFORE['includes/class-ktk-storefront-product-responsive.php'],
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
            if not args.update_reviewed or sha(path.read_bytes()) not in {BEFORE.get(key), INTERMEDIATE.get(key)}:
                raise ValueError('Unreviewed existing output differs: ' + str(path))
    if not args.check:
        for path, body in outputs.items():
            path.parent.mkdir(parents=True, exist_ok=True)
            if not path.exists() or path.read_bytes() != body:
                path.write_bytes(body)
    print(json.dumps({'passed': True, 'check': args.check, 'newImages': 42, 'largerVariantsUnchanged': True,
        'all128PreviousAssetsRetained': True, 'outputs': len(outputs), 'sourceInverse': inverse,
        'dependentGeneration': 'node tools/build-product-view.mjs',
        'scope': 'Local deterministic source candidate only. No hosting, purge, account, production, timing or route acceptance.'}))
