"""Fetch only the six thumbnails for the already-published YouTube embeds."""
from pathlib import Path
from datetime import datetime, timezone
from hashlib import sha256
import argparse, io, json, requests
from PIL import Image

IDS = ('VFg7cC2sSes', 'bWNNQgq-pEc', 'uyoNnHguaOc', '2rfEGgljN4o', 'SD9oqvIqIKM', 'ru5uyoskbw4')
ROOT = Path(__file__).resolve().parents[1]

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--evidence', required=True, type=Path)
    args = parser.parse_args()
    if args.evidence.exists():
        raise SystemExit('Retain earlier evidence; use a fresh output path')
    folder = ROOT / 'staging/wp-content/mu-plugins/ktk-code-pages-assets/embed-previews'
    folder.mkdir(exist_ok=True)
    rows = []
    for video_id in IDS:
        target = folder / (video_id + '.jpg')
        if target.exists():
            raise SystemExit('Existing thumbnail must be reviewed, not overwritten: ' + video_id)
        url = 'https://i.ytimg.com/vi/' + video_id + '/hqdefault.jpg'
        response = requests.get(url, timeout=(10, 25), allow_redirects=False)
        response.raise_for_status()
        if response.status_code != 200 or not response.headers.get('Content-Type', '').startswith('image/jpeg') or len(response.content) > 250_000:
            raise SystemExit('Unexpected thumbnail response: ' + video_id)
        with Image.open(io.BytesIO(response.content)) as image:
            if image.format != 'JPEG' or image.size != (480, 360):
                raise SystemExit('Expected published480x360 JPEG thumbnail: ' + video_id)
        target.write_bytes(response.content)
        rows.append({'videoID': video_id, 'source': url, 'file': str(target.relative_to(ROOT)), 'bytes': len(response.content), 'sha256': sha256(response.content).hexdigest(), 'width': 480, 'height': 360})
    args.evidence.parent.mkdir(parents=True, exist_ok=True)
    args.evidence.write_text(json.dumps({'checkedAtUTC': datetime.now(timezone.utc).isoformat(), 'browserThirdPartyThumbnailRequests': False, 'images': rows}, indent=2) + '\n', encoding='utf-8')
    print(json.dumps({'downloaded': len(rows), 'totalBytes': sum(r['bytes'] for r in rows)}))

if __name__ == '__main__':
    main()
