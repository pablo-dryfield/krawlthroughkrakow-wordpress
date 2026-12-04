"""Reproduce reviewed NYE derivatives with Pillow12.3.0; preserve original photos."""
from pathlib import Path
from io import BytesIO
from PIL import Image
import hashlib,json
root=Path(__file__).resolve().parents[1];base=root/'staging/wp-content/mu-plugins/ktk-code-pages-assets'
manifest=json.loads((root/'tools/nye-performance-images.json').read_text(encoding='utf-8'));sha=lambda raw:hashlib.sha256(raw).hexdigest()
def store(record,raw):
 assert sha(raw)==record['sha256']and len(raw)==record['bytes'],'Encoder differs; review before changing a registered artifact'
 target=base/record['file'];assert not target.exists()or target.read_bytes()==raw,'Preserve an unexpected artifact'
 if not target.exists():target.write_bytes(raw)
for record in manifest['files']:
 original=(base/record['source']).read_bytes();assert sha(original)==record['sourceSHA256']
 with Image.open(BytesIO(original))as image:
  image=image.convert('RGB')
  if record.get('resample'):
   assert record['resample']=='LANCZOS'and image.size==(record['sourceWidth'],record['sourceHeight'])and record['width']<image.width
   assert record['height']==round(image.height*record['width']/image.width)
   image=image.resize((record['width'],record['height']),Image.Resampling.LANCZOS)
  assert image.size==(record['width'],record['height']);out=BytesIO()
  image.save(out,format='AVIF',quality=55,speed=6)if record['file'].endswith('.avif')else image.save(out,format='WEBP',quality=82,method=6)
  store(record,out.getvalue())
original=(base/'media/c3ba6f2526c9-edited-header.jpg').read_bytes();assert sha(original)==manifest['backgroundSourceSHA256']
with Image.open(BytesIO(original))as image:
 image=image.convert('RGB')
 for record in manifest['background']:
  photo=image.resize((record['width'],record['height']),Image.Resampling.LANCZOS)if record['width']!=1916 else image
  out=BytesIO();photo.save(out,format='AVIF',quality=45,speed=6)if record['file'].endswith('.avif')else photo.save(out,format='WEBP',quality=75,method=6)
  store(record,out.getvalue())
 for record in manifest['phoneCrop']:
  photo=image.resize(tuple(record['sourceScaled']),Image.Resampling.LANCZOS).crop(tuple(record['crop']));assert photo.size==(824,686)and record['maxViewport']==480
  out=BytesIO();photo.save(out,format='AVIF',quality=45,speed=6)if record['file'].endswith('.avif')else photo.save(out,format='WEBP',quality=75,method=6)
  store(record,out.getvalue())
print(f"Reproduced{len(manifest['files'])+len(manifest['background'])+len(manifest['phoneCrop'])} reviewed NYE derivatives; all original images retained.")
