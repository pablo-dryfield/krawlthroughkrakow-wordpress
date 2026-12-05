"""Reproduce the two-glyph variable subset with fontTools 4.66.1; check by default."""
from pathlib import Path
from io import BytesIO
import argparse, hashlib
from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'staging/wp-content/plugins/ktk-storefront/assets'
SOURCE_SHA = '54d9a78b7ff60b689ad9f3017ffac8547b5d871afec733f6c1c3ae36577ee504'
SUBSET_SHA = '53e931d38780aeac2231a1dc384a292dc6da840a7fef6bde54ce388907054eda'


def build():
    source = ASSETS / 'storefront-montserrat-latin-ext.woff2'
    assert hashlib.sha256(source.read_bytes()).hexdigest() == SOURCE_SHA
    options = subset.Options()
    options.flavor = 'woff2'
    options.name_IDs = ['*']
    options.name_legacy = True
    options.name_languages = ['*']
    options.notdef_outline = True
    options.recalc_timestamp = False
    font = TTFont(source, recalcTimestamp=False)
    worker = subset.Subsetter(options=options)
    worker.populate(unicodes=[0x142, 0x2020])
    worker.subset(font)
    font.flavor = 'woff2'
    buffer = BytesIO()
    font.save(buffer)
    result = buffer.getvalue()
    assert hashlib.sha256(result).hexdigest() == SUBSET_SHA, 'Use the recorded fontTools/Brotli versions; do not silently replace the reviewed font'
    return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write', action='store_true', help='Write only the fixed reviewed subset path')
    args = parser.parse_args()
    result = build()
    target = ASSETS / 'storefront-montserrat-polish.woff2'
    if args.write:
        target.write_bytes(result)
    else:
        assert target.read_bytes() == result, 'The recorded subset must reproduce byte-for-byte'
    print(f'Reviewed two-glyph font: {len(result)} bytes, SHA256 {SUBSET_SHA}')
