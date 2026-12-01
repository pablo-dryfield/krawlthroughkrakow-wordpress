"""Offline, pinned Montserrat 9 variable subsets; retain all five existing scripts."""
from pathlib import Path
import hashlib, json
from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'tools/font-sources/montserrat'
ASSETS = ROOT / 'staging/wp-content/mu-plugins/ktk-homepage-assets'


def build():
    import fontTools, brotli
    assert (fontTools.__version__, brotli.__version__) == ('4.66.1', '1.2.0'), 'Use the reviewed FontTools and Brotli versions'
    manifest = json.loads((SOURCE / 'source.json').read_text())
    font = SOURCE / 'Montserrat-wght.ttf'
    assert hashlib.sha256(font.read_bytes()).hexdigest() == manifest['sha256']
    assert hashlib.sha256((SOURCE / 'OFL.txt').read_bytes()).hexdigest() == manifest['licenseSha256']
    output = {}
    for label, item in manifest['subsets'].items():
        reference = TTFont(ASSETS / item['reference'])
        expected = set(reference.getBestCmap())
        face = TTFont(font, recalcTimestamp=False)
        assert face['head'].fontRevision == reference['head'].fontRevision == 9.0
        assert expected <= set(face.getBestCmap()), 'Preserve every existing subset character'
        options = subset.Options()
        options.flavor = 'woff2'
        options.recalc_timestamp = False
        # Match the features present in the existing Google Fonts subsets.
        options.layout_features = sorted({record.FeatureTag for tag in ('GSUB', 'GPOS')
                                          for record in reference[tag].table.FeatureList.FeatureRecord})
        sub = subset.Subsetter(options=options)
        sub.populate(unicodes=expected)
        sub.subset(face)
        face.flavor = 'woff2'
        destination = ASSETS / ('montserrat-variable-' + label + '.woff2')
        face.save(destination)
        result = TTFont(destination)
        assert set(result.getBestCmap()) == expected
        assert [(a.axisTag, a.minValue, a.maxValue) for a in result['fvar'].axes] == [('wght', 100, 900)]
        output[label] = {'bytes': destination.stat().st_size, 'characters': len(expected), 'sha256': hashlib.sha256(destination.read_bytes()).hexdigest()}
    # Distribute the license with the web fonts, as well as their pinned build source.
    # A later, narrow face handles the Polish characters used in current copy.
    # The complete Latin-ext file remains available for every other character.
    extra = manifest['supplementalSubset']
    reference = TTFont(ASSETS / 'montserrat-variable-latin-ext.woff2')
    expected = set(extra['codepoints'])
    assert expected <= set(reference.getBestCmap())
    face = TTFont(font, recalcTimestamp=False)
    options = subset.Options()
    options.flavor = 'woff2'
    options.recalc_timestamp = False
    options.layout_features = sorted({record.FeatureTag for tag in ('GSUB', 'GPOS')
                                      for record in reference[tag].table.FeatureList.FeatureRecord})
    sub = subset.Subsetter(options=options)
    sub.populate(unicodes=expected)
    sub.subset(face)
    face.flavor = 'woff2'
    destination = ASSETS / ('montserrat-variable-' + extra['label'] + '.woff2')
    face.save(destination)
    assert set(TTFont(destination).getBestCmap()) == expected
    digest = hashlib.sha256(destination.read_bytes()).hexdigest()
    assert digest == manifest['outputs'][destination.name]
    output[extra['label']] = {'bytes': destination.stat().st_size, 'characters': len(expected), 'sha256': digest}
    (ASSETS / 'montserrat-OFL.txt').write_bytes((SOURCE / 'OFL.txt').read_bytes())
    print(json.dumps(output))


if __name__ == '__main__':
    build()
