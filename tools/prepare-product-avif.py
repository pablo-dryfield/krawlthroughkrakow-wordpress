"""Deterministic optional AVIF photos from exact reviewed Pub Crawl sources; no network."""
from pathlib import Path
import argparse,hashlib,io,json,subprocess
import PIL
from PIL import Image,features

ROOT=Path(__file__).resolve().parents[1]
PLUGIN=ROOT/'staging/wp-content/plugins/ktk-storefront'
sha=lambda b:hashlib.sha256(b).hexdigest()
REVIEWED_PREVIOUS_METADATA={
    'staging/wp-content/plugins/ktk-storefront/includes/product-avif-images.json':'b4790f4201fc232145577b1aa3655a5bf0fa287470a422f3c426941b9fc9d860',
    'staging/wp-content/plugins/ktk-storefront/includes/class-ktk-storefront-product-avif.php':'0bea81198c58640f04ab0509ffa015be19e3ce7ebbcccf64059270f9667bc6e5',
    'tools/fixtures/product-avif-images.json':'5601046792a695a9705b852f406005ae3f3bee62c9b04942f0fdfc63de55421c',
}

def build(originals):
    if PIL.__version__!='12.3.0' or features.version('avif')!='1.4.2':
        raise ValueError('Reviewed Pillow12.3.0/libavif1.4.2 required; review toolchain changes')
    ledger=json.loads((ROOT/'tools/fixtures/product-image-sizes.json').read_text(encoding='utf-8'))
    runtime=json.loads((PLUGIN/'includes/product-image-sizes.json').read_text(encoding='utf-8'))
    if ledger['productId']!=28 or len(ledger['images'])!=8:raise ValueError('Original eight-photo ledger required')
    manifest={'schemaVersion':1,'productId':28,'sizes':runtime['sizes'],'images':{}}
    recipe={'schemaVersion':1,'productId':28,'pillow':PIL.__version__,'libavif':features.version('avif'),'encoding':{'quality':75,'speed':6,'subsampling':'4:4:4','max_threads':1},'scope':'First six reviewed JPEG photos only. Same dimensions/pixels supplied to encoder; original JPEG/WebP paths and all fallback candidates remain. Existing WebP photos7/8 are unchanged.','images':{}}
    recipe['firstPhotoEncoding']={'source':'Exact original full-size JPEG resized directly with Lanczos, avoiding an intermediate JPEG encode','qualityByWidth':{'360':50,'720':55,'1080':62,'1440':62},'speed':2,'scope':'Same photo, framing and dimensions; original JPEG and prior AVIF files remain. Slower encoder preset retains4:4:4; selected deterministic choices have no lower globalRGB PSNR against the exact original resize. Every other photo/thumbnail source stays unchanged. Lossy choices require separate visual/native acceptance.'}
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
            encoding=dict(recipe['encoding']);source_description=description;source_raw=raw
            if index==1:
                source_raw=original.read_bytes()
                if len(source_raw)!=image['bytes'] or sha(source_raw)!=image['sha256']:raise ValueError('Exact full-size first photo required')
                full=Image.open(io.BytesIO(source_raw))
                if full.size!=(image['width'],image['height']) or full.getexif().get(274,1)!=1 or full.info.get('icc_profile'):raise ValueError('Reviewed unprofiled/oriented first photo required')
                decoded=full.convert('RGB')
                if decoded.size!=(description['width'],description['height']):decoded=decoded.resize((description['width'],description['height']),Image.Resampling.LANCZOS)
                encoding['quality']=recipe['firstPhotoEncoding']['qualityByWidth'][str(decoded.width)]
                encoding['speed']=recipe['firstPhotoEncoding']['speed']
                source_description={**image,'path':url}
            buffer=io.BytesIO();decoded.save(buffer,'AVIF',**encoding);candidate=buffer.getvalue()
            if len(candidate)>=len(source_raw):raise ValueError('Every candidate must be smaller at the same dimension')
            if index==1 and len(candidate)>={360:10234,720:28713,1080:68323,1440:95981}[decoded.width]:raise ValueError('First photo must also improve on accepted AVIF bytes')
            name=f"product-images/pub-crawl-{index:02d}-{decoded.width}-{sha(candidate)[:12]}.avif"
            output[name]=candidate;hashes[name]=sha(candidate)
            current['variants'].append({'path':name,'width':decoded.width})
            record={'path':name,'width':decoded.width,'height':decoded.height,'bytes':len(candidate),'sha256':sha(candidate),'sourcePath':source_description['path'],'sourceBytes':len(source_raw),'sourceSHA256':source_description['sha256']}
            if index==1:record.update(encoding=encoding,resizedFromOriginal=True)
            records.append(record)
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
    parser=argparse.ArgumentParser();parser.add_argument('--originals',type=Path,required=True);parser.add_argument('--update-reviewed-first-photo',action='store_true');args=parser.parse_args()
    images,manifest,recipe,helper=build(args.originals.resolve())
    outputs={PLUGIN/'includes/product-avif-images.json':manifest,ROOT/'tools/fixtures/product-avif-images.json':recipe,PLUGIN/'includes/class-ktk-storefront-product-avif.php':helper}
    for name,value in images.items():
        for folder in [PLUGIN/'assets',PLUGIN/'frontend/public']:outputs[folder/name]=value
    # Verify a second complete encode before any output. An explicit one-time
    # exception permits only the three pinned previous metadata files; every
    # original/fallback/other-photo file remains immutable.
    second=build(args.originals.resolve())
    if (images,manifest,recipe,helper)!=second:raise ValueError('Non-deterministic encoder output')
    for path,raw in outputs.items():
        path.parent.mkdir(parents=True,exist_ok=True)
        if path.exists() and path.read_bytes()!=raw:
            relative=path.relative_to(ROOT).as_posix()
            if not args.update_reviewed_first_photo or sha(path.read_bytes())!=REVIEWED_PREVIOUS_METADATA.get(relative):raise ValueError('Existing candidate differs; review before changing: '+str(path))
    for path,raw in outputs.items():
        if not path.exists() or path.read_bytes()!=raw:path.write_bytes(raw)
    print(json.dumps({'passed':True,'images':len(images),'outputPaths':len(outputs),'manifestSHA256':sha(manifest),'helperSHA256':sha(helper),'sourceOriginals':str(args.originals.resolve()),'scope':'Local source generation only; no hosting, purge or route acceptance'}))
