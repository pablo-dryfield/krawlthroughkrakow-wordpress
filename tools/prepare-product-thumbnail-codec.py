"""Reproduce reviewed smaller thumbnails while preserving every old fallback."""
from pathlib import Path
from io import BytesIO
import argparse
import hashlib
import json
import math
import subprocess
import PIL
from PIL import Image, ImageChops, ImageStat, features

ROOT = Path(__file__).resolve().parents[1]
PLUGIN = ROOT / 'staging/wp-content/plugins/ktk-storefront'
sha = lambda body: hashlib.sha256(body).hexdigest()
PREVIOUS = {
    'includes/product-thumbnail-images.json': '268710531587d796eec7c756957180324649bc5cff54e52db289bee97a4af706',
    'includes/class-ktk-storefront-product-thumbnails.php': 'c312523c0ada0ae20a9d23a947e4dc5fcc2b7f34d5b4836e668d6c6db7916653',
    'tools/fixtures/product-thumbnail-images.json': '1d8a4eae48bc835376dfc7893f551792e3f41873fb06ab6cc60ab0081be7b469',
}
REVIEWED_INTERMEDIATE = {
    'includes/product-thumbnail-images.json': '9c99c5e0d21a3de8cded1f4e60cbe2dd9211bcab83c53efd01a50c9540cf4e2f',
    'includes/class-ktk-storefront-product-thumbnails.php': 'ead96fa7551ff1ce56973a4489160c23b9a80e2e4b106d26050798b47ce894d1',
    'tools/fixtures/product-thumbnail-images.json': 'e49e0c011cb744fffbf7b2e80495b2877256b41022a6e87f176a82bfd0928bed',
}


def psnr(reference, decoded):
    mse = sum(ImageStat.Stat(ImageChops.difference(reference, decoded)).sum2) / (reference.width * reference.height * 3)
    return 99.0 if mse == 0 else 10 * math.log10(255 * 255 / mse)


def build(originals):
    if (PIL.__version__, features.version('avif'), features.version('webp')) != ('12.3.0', '1.4.2', '1.6.0'):
        raise ValueError('Reviewed Pillow/libavif/libwebp toolchain required')
    baseline_file = ROOT / 'tools/fixtures/product-thumbnail-before-20261207.json'
    baseline_raw = baseline_file.read_bytes()
    if sha(baseline_raw) != PREVIOUS['tools/fixtures/product-thumbnail-images.json']:
        raise ValueError('Complete immutable baseline recipe differs')
    baseline = json.loads(baseline_raw)
    recipe = json.loads(baseline_raw)
    original_recipe_raw = (ROOT / 'tools/fixtures/product-image-sizes.json').read_bytes()
    if sha(original_recipe_raw) != '969c99932861c04cc47682d8afe7496325a9da4bfa8b3ff06caa508b419d9830':
        raise ValueError('The complete accepted larger-image recipe differs')
    original_recipe = json.loads(original_recipe_raw)
    # These are immutable accepted assets. The historical generator compared
    # them with the earlier large AVIF candidates; the main photo has since
    # received a smaller encode. Reproduction here verifies the actual old
    # bytes and recorded hashes, independently of those newer large hints.
    legacy_images = {}
    manifest = {'schemaVersion': 1, 'productId': 28, 'images': {}}
    for index, (url, image) in enumerate(baseline['images'].items(), 1):
        for variant in image['variants']:
            body = (PLUGIN / 'assets' / variant['path']).read_bytes()
            if sha(body) != variant['sha256'] or len(body) != variant['bytes']:
                raise ValueError('Immutable accepted thumbnail differs')
            legacy_images[variant['path']] = body
        manifest['images'][url] = {'type': 'image/avif' if index <= 6 else 'image/webp',
                                   'variants': [{'path': v['path'], 'width': v['width']} for v in image['variants']]}
    old_manifest = (json.dumps(manifest, ensure_ascii=False, indent=2) + '\n').encode()
    if sha(old_manifest) != PREVIOUS['includes/product-thumbnail-images.json']:
        raise ValueError('Complete earlier page manifest differs')
    recipe['scope'] = ('Smaller same-dimension thumbnails from exact originals. Every original/large candidate remains. '
                       'Photos7/8 retain their exact prior WebP thumbnail fallbacks and gain optional bounded AVIF sources. '
                       'Selected AVIF encodes have no lower whole-image RGB PSNR against the original Lanczos resize. '
                       'Visual/browser/native timing acceptance remains separate.')
    images = {}
    for index, (url, old_image) in enumerate(baseline['images'].items(), 1):
        source = (originals / url.rsplit('/', 1)[1]).read_bytes()
        if sha(source) != old_image['sourceSHA256'] or len(source) != old_image['sourceBytes']:
            raise ValueError('Original photo bytes differ')
        full = Image.open(BytesIO(source))
        if full.size != (old_image['width'], old_image['height']) or full.getexif().get(274, 1) != 1:
            raise ValueError('Original dimensions/orientation differ')
        profile = full.info.get('icc_profile')
        if (len(profile) if profile else 0) != old_image['sourceICCBytes'] or (sha(profile) if profile else None) != old_image['sourceICCSHA256']:
            raise ValueError('Original colour profile differs')
        variants, records = [], []
        encodings = {}
        for old in old_image['variants']:
            width, height = old['width'], old['height']
            reference = full.convert('RGB').resize((width, height), Image.Resampling.LANCZOS)
            old_raw = legacy_images[old['path']]
            old_decoded = Image.open(BytesIO(old_raw))
            if old_decoded.size != reference.size or old_decoded.info.get('icc_profile') != profile:
                raise ValueError('Existing dimensions/profile differ')
            quality = 70
            if index == 7:
                quality = {160: 60, 240: 60, 480: 70}[width]
            elif index == 8:
                quality = {160: 70, 240: 70, 480: 75}[width]
            encoding = {'quality': quality, 'speed': 2, 'subsampling': '4:4:4', 'max_threads': 1}
            options = {**encoding, **({'icc_profile': profile} if profile else {})}
            output = BytesIO()
            reference.save(output, 'AVIF', **options)
            body = output.getvalue()
            decoded = Image.open(BytesIO(body))
            old_psnr = psnr(reference, old_decoded.convert('RGB'))
            score = psnr(reference, decoded.convert('RGB'))
            if (decoded.size != reference.size or decoded.info.get('icc_profile') != profile
                    or score < old_psnr or len(body) >= len(old_raw)):
                raise ValueError('Every candidate must be smaller, no lower PSNR and preserve dimensions/profile')
            name = f'product-images/pub-crawl-{index:02d}-thumb-{width}-{sha(body)[:12]}.avif'
            images[name] = body
            variants.append({'path': name, 'width': width})
            records.append({**old, 'path': name, 'bytes': len(body), 'sha256': sha(body),
                            'previousThumbnailPath': old['path'], 'previousThumbnailBytes': len(old_raw),
                            'previousThumbnailSHA256': sha(old_raw), 'previousThumbnailPSNR': old_psnr,
                            'PSNR': score, 'encoding': encoding})
            encodings[str(width)] = encoding
            if index > 6:
                images[old['path']] = old_raw
        if index <= 6:
            manifest['images'][url]['variants'] = variants
            recipe['images'][url]['variants'] = records
            recipe['images'][url]['encoding'] = encodings['160']
        else:
            # The browser also selects the existing 360px WebP on desktop.
            # Omitting that width from the optional AVIF source forced a
            # larger 480px selection even when each same-size encode improved.
            old = next(v for v in original_recipe['images'][url]['variants'] if v['width'] == 360)
            old_raw = (PLUGIN / 'assets' / old['path']).read_bytes()
            if sha(old_raw) != old['sha256'] or len(old_raw) != old['bytes']:
                raise ValueError('The exact previously selected360px fallback differs')
            reference = full.convert('RGB').resize((old['width'], old['height']), Image.Resampling.LANCZOS)
            old_decoded = Image.open(BytesIO(old_raw))
            if old_decoded.size != reference.size or old_decoded.info.get('icc_profile') != profile:
                raise ValueError('The selected360px dimensions/profile differ')
            encoding = {'quality': 60 if index == 7 else 70, 'speed': 2, 'subsampling': '4:4:4', 'max_threads': 1}
            output = BytesIO()
            reference.save(output, 'AVIF', **encoding, **({'icc_profile': profile} if profile else {}))
            body = output.getvalue()
            decoded = Image.open(BytesIO(body))
            old_psnr, score = psnr(reference, old_decoded.convert('RGB')), psnr(reference, decoded.convert('RGB'))
            if (decoded.size != reference.size or decoded.info.get('icc_profile') != profile
                    or score < old_psnr or len(body) >= len(old_raw)):
                raise ValueError('The selected360px replacement must also be smaller and no lower PSNR')
            name = f'product-images/pub-crawl-{index:02d}-thumb-360-{sha(body)[:12]}.avif'
            images[name] = body
            variants.append({'path': name, 'width': 360})
            variants.sort(key=lambda v: v['width'])
            records.append({**old, 'path': name, 'bytes': len(body), 'sha256': sha(body),
                            'previousThumbnailPath': old['path'], 'previousThumbnailBytes': len(old_raw),
                            'previousThumbnailSHA256': sha(old_raw), 'previousThumbnailPSNR': old_psnr,
                            'PSNR': score, 'encoding': encoding})
            records.sort(key=lambda v: v['width'])
            encodings['360'] = encoding
            manifest['images'][url]['avifVariants'] = variants
            recipe['images'][url]['avifVariants'] = records
            recipe['images'][url]['avifEncodingByWidth'] = encodings
    manifest_bytes = (json.dumps(manifest, ensure_ascii=False, indent=2) + '\n').encode()
    recipe_bytes = (json.dumps(recipe, ensure_ascii=False, indent=2) + '\n').encode()
    dependencies = {'includes/product-thumbnail-images.json': sha(manifest_bytes),
                    'includes/product-image-sizes.json': sha((PLUGIN / 'includes/product-image-sizes.json').read_bytes())}
    dependencies.update({'assets/' + name: sha(body) for name, body in images.items()})
    template = (ROOT / 'tools/product-thumbnail-template.php').read_text(encoding='utf-8')
    if template.count('__FILES__') != 1 or len(images) != 32:
        raise ValueError('Complete26new candidates and6exact WebP fallbacks required')
    php_map = 'array(\n' + ''.join("            '" + name + "' => '" + digest + "',\n"
                                  for name, digest in sorted(dependencies.items())) + '        )'
    helper = template.replace('__FILES__', php_map).encode()
    subprocess.run(['php', '-l'], input=helper, capture_output=True, check=True)
    return images, manifest_bytes, recipe_bytes, helper


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--originals', type=Path, required=True)
    parser.add_argument('--update-reviewed-thumbnails', action='store_true')
    args = parser.parse_args()
    result = build(args.originals.resolve())
    if result != build(args.originals.resolve()):
        raise ValueError('Non-deterministic thumbnail encoder')
    images, manifest, recipe, helper = result
    outputs = {PLUGIN / 'includes/product-thumbnail-images.json': manifest,
               ROOT / 'tools/fixtures/product-thumbnail-images.json': recipe,
               PLUGIN / 'includes/class-ktk-storefront-product-thumbnails.php': helper}
    for name, body in images.items():
        for folder in [PLUGIN / 'assets', PLUGIN / 'frontend/public']:
            outputs[folder / name] = body
    root_path = PLUGIN / 'includes/class-ktk-storefront.php'
    root_before = root_path.read_bytes()
    old_helper = sha((PLUGIN / 'includes/class-ktk-storefront-product-thumbnails.php').read_bytes())
    anchor = ("|| hash_file( 'sha256', $file ) !== '" + old_helper + "' ) { return null; }").encode()
    if root_before.count(anchor) != 1:
        raise ValueError('One exact current thumbnail helper binding required')
    root_after = root_before.replace(anchor, anchor.replace(old_helper.encode(), sha(helper).encode()))
    outputs[root_path] = root_after
    # Validate all existing paths before writing any file. The explicit local
    # update permits only the three pinned preceding generated metadata files.
    for path, body in outputs.items():
        if not path.exists() or path.read_bytes() == body or path == root_path:
            continue
        key = str(path.relative_to(ROOT)).replace('\\', '/')
        key = key.removeprefix('staging/wp-content/plugins/ktk-storefront/')
        if (not args.update_reviewed_thumbnails or key not in PREVIOUS
                or sha(path.read_bytes()) not in {PREVIOUS[key], REVIEWED_INTERMEDIATE[key]}):
            raise ValueError('Unreviewed existing output differs: ' + str(path))
    for path, body in outputs.items():
        path.parent.mkdir(parents=True, exist_ok=True)
        if not path.exists() or path.read_bytes() != body:
            path.write_bytes(body)
    print(json.dumps({'passed': True, 'newCandidates': 26, 'unchangedWebPFallbacks': 6,
                      'manifestSHA256': sha(manifest), 'helperSHA256': sha(helper),
                      'scope': 'Local deterministic source generation only; no hosting, purge or route acceptance'}))
