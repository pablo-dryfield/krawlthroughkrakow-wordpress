"""Reproduce the homepage critical glyph file; retain the complete font fallback."""
from io import BytesIO
from pathlib import Path
import argparse
import hashlib
import json

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'staging/wp-content/mu-plugins/ktk-homepage-assets'
SOURCE_SHA = '492ad8fed6d9b9c10e8e2f4c0f669c4930e807082594460a05ded9662eeecc2d'
OUTPUT_SHA = '2418ec749d4daad086e067ce6335cfaacc29ef1be461d9a22592417d93e795c5'
OUTPUT = ASSETS / 'homepage-icons-critical-2418ec749d4d.woff2'
POINTS = [51, 52, 53, 69, 77, 78, 97, 57426, 57491, 57492, 57498, 57507, 57560, 58890]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write', action='store_true')
    args = parser.parse_args()
    import fontTools
    import brotli
    from fontTools import subset
    from fontTools.ttLib import TTFont
    from fontTools.pens.recordingPen import RecordingPen
    if (fontTools.__version__, brotli.__version__) != ('4.66.1', '1.2.0'):
        raise ValueError('Use reviewed FontTools 4.66.1 and Brotli 1.2.0')
    source = (ASSETS / 'etmodules-full.woff2').read_bytes()
    if hashlib.sha256(source).hexdigest() != SOURCE_SHA:
        raise ValueError('Review changed complete icon font')
    # Recalculating the legacy glyph bounds shifts several original outlines.
    # Preserve the source bounds and side bearings instead.
    font = TTFont(BytesIO(source), recalcTimestamp=False, recalcBBoxes=False)
    options = subset.Options()
    options.recalc_timestamp = False
    options.canonical_order = True
    options.name_IDs = ['*']
    options.name_legacy = True
    options.name_languages = ['*']
    selected = subset.Subsetter(options=options)
    selected.populate(unicodes=POINTS)
    selected.subset(font)
    font.flavor = 'woff2'
    buffer = BytesIO()
    font.save(buffer)
    candidate = buffer.getvalue()
    original = TTFont(BytesIO(source), recalcTimestamp=False, recalcBBoxes=False)
    decoded = TTFont(BytesIO(candidate), recalcTimestamp=False, recalcBBoxes=False)
    if len(original.getBestCmap()) != 409 or set(decoded.getBestCmap()) != set(POINTS):
        raise ValueError('Original or critical character coverage changed')
    for cp in POINTS:
        old, new = original.getBestCmap()[cp], decoded.getBestCmap()[cp]
        a, b = RecordingPen(), RecordingPen()
        original.getGlyphSet()[old].draw(a)
        decoded.getGlyphSet()[new].draw(b)
        if a.value != b.value or original['hmtx'][old] != decoded['hmtx'][new]:
            raise ValueError('Icon outline or advance changed: ' + hex(cp))
        if original['glyf'][old].program.getBytecode() != decoded['glyf'][new].program.getBytecode():
            raise ValueError('Icon hinting changed: ' + hex(cp))
    for tag, fields in {'head': ['unitsPerEm'], 'hhea': ['ascent', 'descent', 'lineGap'],
                        'OS/2': ['sTypoAscender', 'sTypoDescender', 'sTypoLineGap', 'usWinAscent', 'usWinDescent']}.items():
        if any(getattr(original[tag], key) != getattr(decoded[tag], key) for key in fields):
            raise ValueError('Icon vertical metrics changed: ' + tag)
    if len(candidate) != 1736 or hashlib.sha256(candidate).hexdigest() != OUTPUT_SHA:
        raise ValueError('Review changed critical encoding')
    if args.write:
        OUTPUT.write_bytes(candidate)
    elif OUTPUT.read_bytes() != candidate:
        raise ValueError('Committed critical font differs from reproducible output')
    print(json.dumps({'sourceSha256': SOURCE_SHA, 'sha256': OUTPUT_SHA, 'bytes': len(candidate),
                      'originalCoverage': 409, 'criticalCoverage': len(POINTS),
                      'outlinesAdvancesHintsAndMetricsExact': True, 'written': args.write}))


if __name__ == '__main__':
    main()
