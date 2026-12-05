"""Deterministic optional AVIF photos from exact reviewed Pub Crawl sources; no network."""
from pathlib import Path
import argparse,hashlib,io,json,subprocess
import PIL
from PIL import Image,features

ROOT=Path(__file__).resolve().parents[1]
PLUGIN=ROOT/'staging/wp-content/plugins/ktk-storefront'
sha=lambda b:hashlib.sha256(b).hexdigest()

def build(originals):
    if PIL.__version__!='12.3.0' or features.version('avif')!='1.4.2':
        raise ValueError('Reviewed Pillow12.3.0/libavif1.4.2 required; review toolchain changes')
    ledger=json.loads((ROOT/'tools/fixtures/product-image-sizes.json').read_text(encoding='utf-8'))
    runtime=json.loads((PLUGIN/'includes/product-image-sizes.json').read_text(encoding='utf-8'))
    if ledger['productId']!=28 or len(ledger['images'])!=8:raise ValueError('Original eight-photo ledger required')
    manifest={'schemaVersion':1,'productId':28,'sizes':runtime['sizes'],'images':{}}
    recipe={'schemaVersion':1,'productId':28,'pillow':PIL.__version__,'libavif':features.version('avif'),'encoding':{'quality':75,'speed':6,'subsampling':'4:4:4','max_threads':1},'scope':'First six reviewed JPEG photos only. Same dimensions/pixels supplied to encoder; original JPEG/WebP paths and all fallback candidates remain. Existing WebP photos7/8 are unchanged.','images':{}}
    output={};hashes={}
    for index,(url,image)in enumerate(ledger['images'].items(),1):
        if index>6:continue
        if not url.endswith('.jpg'):raise ValueError('Only the reviewed six JPEG sources')
        original=originals/url.rsplit('/',1)[1]
        sources=[(PLUGIN/'assets'/v['path'],v)for v in image['variants']]+[(original,{**image,'path':url})]
        current={'width':image['width'],'height':image['height'],'variants':[]};records=[]
        for path,description in sources:
            raw=path.read_bytes()
            if len(raw)!=description['bytes'] or sha(raw)!=description['sha256']:raise ValueError('Exact reviewed source bytes required: '+str(path))
            decoded=Image.open(io.BytesIO(raw)).convert('RGB')
            if decoded.size!=(description['width'],description['height']):raise ValueError('Original dimensions differ')
            buffer=io.BytesIO();decoded.save(buffer,'AVIF',**recipe['encoding']);candidate=buffer.getvalue()
            if len(candidate)>=len(raw):raise ValueError('Every candidate must be smaller at the same dimension')
            name=f"product-images/pub-crawl-{index:02d}-{decoded.width}-{sha(candidate)[:12]}.avif"
            output[name]=candidate;hashes[name]=sha(candidate)
            current['variants'].append({'path':name,'width':decoded.width})
            records.append({'path':name,'width':decoded.width,'height':decoded.height,'bytes':len(candidate),'sha256':sha(candidate),'sourcePath':description['path'],'sourceBytes':len(raw),'sourceSHA256':description['sha256']})
        manifest['images'][url]=current;recipe['images'][url]={'width':image['width'],'height':image['height'],'variants':records}
    if len(output)!=24:raise ValueError('Complete24-photo-size AVIF cohort required')
    manifest_bytes=(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n').encode()
    template=(ROOT/'tools/product-avif-template.php').read_text(encoding='utf-8')
    if template.count('__MANIFEST_SHA256__')!=1 or template.count('__FILES__')!=1:raise ValueError('Exact generated helper markers')
    php_map='array(\n'+''.join("            '"+name+"' => '"+value+"',\n"for name,value in sorted(hashes.items()))+'        )'
    helper=template.replace('__MANIFEST_SHA256__',sha(manifest_bytes)).replace('__FILES__',php_map).encode()
    checked=subprocess.run(['php','-l'],input=helper,capture_output=True)
    if checked.returncode:raise ValueError(checked.stdout.decode()+checked.stderr.decode())
    return output,manifest_bytes,(json.dumps(recipe,ensure_ascii=False,indent=2)+'\n').encode(),helper

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--originals',type=Path,required=True);args=parser.parse_args()
    images,manifest,recipe,helper=build(args.originals.resolve())
    outputs={PLUGIN/'includes/product-avif-images.json':manifest,ROOT/'tools/fixtures/product-avif-images.json':recipe,PLUGIN/'includes/class-ktk-storefront-product-avif.php':helper}
    for name,value in images.items():
        for folder in [PLUGIN/'assets',PLUGIN/'frontend/public']:outputs[folder/name]=value
    # Verify a second complete encode before any output; no unchanged source is overwritten.
    second=build(args.originals.resolve())
    if (images,manifest,recipe,helper)!=second:raise ValueError('Non-deterministic encoder output')
    for path,raw in outputs.items():
        path.parent.mkdir(parents=True,exist_ok=True)
        if path.exists() and path.read_bytes()!=raw:raise ValueError('Existing candidate differs; review before changing: '+str(path))
    for path,raw in outputs.items():
        if not path.exists():path.write_bytes(raw)
    print(json.dumps({'passed':True,'images':len(images),'outputPaths':len(outputs),'manifestSHA256':sha(manifest),'helperSHA256':sha(helper),'sourceOriginals':str(args.originals.resolve()),'scope':'Local source generation only; no hosting, purge or route acceptance'}))
