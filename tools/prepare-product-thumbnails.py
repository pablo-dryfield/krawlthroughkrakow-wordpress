"""Reproduce optional small Pub Crawl thumbnails from reviewed originals; no network."""
from pathlib import Path
from io import BytesIO
import argparse,hashlib,json,subprocess
import PIL
from PIL import Image,features

ROOT=Path(__file__).resolve().parents[1]
PLUGIN=ROOT/'staging/wp-content/plugins/ktk-storefront'
sha=lambda b:hashlib.sha256(b).hexdigest()

def build(originals):
    if (PIL.__version__,features.version('avif'),features.version('webp'))!=('12.3.0','1.4.2','1.6.0'):
        raise ValueError('Reviewed Pillow12.3.0/libavif1.4.2/libwebp1.6.0 required')
    ledger=json.loads((ROOT/'tools/fixtures/product-image-sizes.json').read_text(encoding='utf-8'))
    modern=json.loads((ROOT/'tools/fixtures/product-avif-images.json').read_text(encoding='utf-8'))
    if ledger['productId']!=28 or len(ledger['images'])!=8:raise ValueError('Original eight-photo ledger required')
    manifest={'schemaVersion':1,'productId':28,'images':{}}
    recipe={'schemaVersion':1,'productId':28,'pillow':PIL.__version__,'libavif':features.version('avif'),'libwebp':features.version('webp'),'widths':[160,240,480],'scope':'Optional thumbnail candidates only. Exact original photos, unchanged crops/large candidates/fallbacks; browser and native acceptance remain separate.','images':{}}
    images={}
    for index,(url,entry)in enumerate(ledger['images'].items(),1):
        raw=(originals/url.rsplit('/',1)[1]).read_bytes()
        if len(raw)!=entry['bytes'] or sha(raw)!=entry['sha256']:raise ValueError('Original bytes differ')
        decoded=Image.open(BytesIO(raw))
        if decoded.size!=(entry['width'],entry['height']) or decoded.getexif().get(274,1)!=1:raise ValueError('Original dimensions/orientation require review')
        profile=decoded.info.get('icc_profile')
        if profile and (index<=6 or len(profile)!=456 or sha(profile)!='12afb4d9953adee0607d347daee5b78b18d6b3cab2d572b88970703f5edb37bc'):
            raise ValueError('Unreviewed colour profile; preserve or normalize explicitly before generation')
        decoded=decoded.convert('RGB')
        mime='image/avif'if index<=6 else'image/webp';extension='avif'if index<=6 else'webp';format='AVIF'if index<=6 else'WEBP'
        encoding={'quality':75,'speed':6,'subsampling':'4:4:4','max_threads':1}if index<=6 else{'quality':90,'method':6,'exact':True}
        variants=[];records=[]
        previous=modern['images'][url]['variants']if index<=6 else entry['variants']
        for width in recipe['widths']:
            height=round(width*decoded.height/decoded.width);small=decoded.resize((width,height),Image.Resampling.LANCZOS)
            options={**encoding}
            if profile:options['icc_profile']=profile
            out=BytesIO();small.save(out,format,**options);body=out.getvalue();witness=Image.open(BytesIO(body))
            larger=next(v for v in previous if v['width']>width)
            if witness.size!=(width,height)or len(body)>=larger['bytes']or witness.info.get('icc_profile')!=profile:raise ValueError('Exact smaller thumbnail/profile required')
            path=f'product-images/pub-crawl-{index:02d}-thumb-{width}-{sha(body)[:12]}.{extension}'
            images[path]=body;variants.append({'path':path,'width':width});records.append({'path':path,'width':width,'height':height,'bytes':len(body),'sha256':sha(body),'previousCandidateWidth':larger['width'],'previousCandidateBytes':larger['bytes']})
        manifest['images'][url]={'type':mime,'variants':variants}
        recipe['images'][url]={'width':decoded.width,'height':decoded.height,'sourceBytes':len(raw),'sourceSHA256':sha(raw),'sourceICCBytes':len(profile) if profile else 0,'sourceICCSHA256':sha(profile) if profile else None,'profilePolicy':'Exact original sRGB profile retained verbatim' if profile else 'Unprofiled original remains unprofiled','encoding':encoding,'variants':records}
    manifest_bytes=(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n').encode()
    dependencies={'includes/product-thumbnail-images.json':sha(manifest_bytes),'includes/product-image-sizes.json':sha((PLUGIN/'includes/product-image-sizes.json').read_bytes())}
    dependencies.update({'assets/'+name:sha(body)for name,body in images.items()})
    template=(ROOT/'tools/product-thumbnail-template.php').read_text(encoding='utf-8')
    if template.count('__FILES__')!=1:raise ValueError('One generated helper marker required')
    php_map='array(\n'+''.join("            '"+name+"' => '"+digest+"',\n"for name,digest in sorted(dependencies.items()))+'        )'
    helper=template.replace('__FILES__',php_map).encode()
    if subprocess.run(['php','-l'],input=helper,capture_output=True).returncode:raise ValueError('Generated helper syntax')
    return images,manifest_bytes,(json.dumps(recipe,ensure_ascii=False,indent=2)+'\n').encode(),helper

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--originals',type=Path,required=True);args=parser.parse_args()
    result=build(args.originals.resolve())
    if result!=build(args.originals.resolve()):raise ValueError('Non-deterministic thumbnail encoder')
    images,manifest,recipe,helper=result
    outputs={PLUGIN/'includes/product-thumbnail-images.json':manifest,ROOT/'tools/fixtures/product-thumbnail-images.json':recipe,PLUGIN/'includes/class-ktk-storefront-product-thumbnails.php':helper}
    for name,body in images.items():
        for folder in [PLUGIN/'assets',PLUGIN/'frontend/public']:outputs[folder/name]=body
    for path,body in outputs.items():
        if path.exists()and path.read_bytes()!=body:raise ValueError('Existing candidate differs; review before changing: '+str(path))
    for path,body in outputs.items():
        if not path.exists():path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(body)
    print(json.dumps({'passed':True,'images':len(images),'outputPaths':len(outputs),'manifestSHA256':sha(manifest),'helperSHA256':sha(helper),'scope':'Local reproducible source generation only; no hosting, purge or route acceptance'}))
