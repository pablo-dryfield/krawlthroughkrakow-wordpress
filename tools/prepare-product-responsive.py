"""Install reviewed photo derivatives from a private preparation directory; no network."""
from pathlib import Path
import argparse,hashlib,json,re,subprocess

ROOT=Path(__file__).resolve().parents[1]
PLUGIN=ROOT/'staging/wp-content/plugins/ktk-storefront'
sha=lambda b:hashlib.sha256(b).hexdigest()

def prepare(directory):
    recipe=json.loads((ROOT/'tools/fixtures/product-responsive-32.json').read_bytes())
    assert recipe['schemaVersion']==1 and recipe['productId']==32 and len(recipe['images'])==14
    sizes=json.loads((PLUGIN/'includes/product-image-sizes.json').read_bytes())['sizes']
    manifest={'schemaVersion':1,'productId':32,'sizes':sizes,'images':{},'files':{}}
    copies={}
    for url,image in recipe['images'].items():
        assert url.startswith('https://media.krawlthroughkrakow.com/products/32/')
        item={'width':image['width'],'height':image['height']}
        for source,target in [('originalVariants','variants'),('avifVariants','avif')]:
            variants=image['variants'][source]
            assert variants and [v['width']for v in variants]==sorted(set(v['width']for v in variants))
            item[target]=[]
            for v in variants:
                assert re.fullmatch(r'product-images/nye-32-\d{2}-\d+-[a-f0-9]{12}\.(avif|webp|jpg)',v['path'])
                raw=(directory/Path(v['path']).name).read_bytes()
                assert len(raw)==v['bytes'] and sha(raw)==v['sha256']
                assert v['width']<=image['width'] and (v['encodingMode']=='lossless' or v['PSNRdB']>=recipe['qualityFloorRGBPSNRdB'])
                if source=='originalVariants':assert v['width']<image['width'] and v['bytes']<image['originalBytes']
                copies[v['path']]=raw
                manifest['files'][v['path']]={'bytes':len(raw),'sha256':sha(raw)}
                item[target].append({'path':v['path'],'width':v['width']})
        item['avifStage']=image['variants']['avifVariants'][-1]['bytes']<image['originalBytes']
        assert image['variants']['avifVariants'][-1]['width']==image['width']
        manifest['images'][url]=item
    raw=(json.dumps(manifest,ensure_ascii=False,separators=(',',':'))+'\n').encode()
    template=(ROOT/'tools/product-responsive-template.php').read_text(encoding='utf-8')
    assert template.count('__MANIFEST_SHA256__')==1
    helper=template.replace('__MANIFEST_SHA256__',sha(raw)).encode()
    subprocess.run(['php','-l'],input=helper,capture_output=True,check=True)
    outputs={PLUGIN/'includes/product-responsive-32.json':raw,PLUGIN/'includes/class-ktk-storefront-product-responsive.php':helper}
    for name,value in copies.items():
        for parent in ['assets','frontend/public']:outputs[PLUGIN/parent/name]=value
    # Validate the whole set before copying. Existing reviewed bytes are never overwritten.
    for file,value in outputs.items():
        assert not file.is_symlink()
        if file.exists():assert file.read_bytes()==value,('Existing output differs',file)
    for file,value in outputs.items():
        if not file.exists():
            file.parent.mkdir(parents=True,exist_ok=True)
            with file.open('xb')as handle:handle.write(value)
        assert file.read_bytes()==value
    print(json.dumps({'passed':True,'images':len(manifest['images']),'assets':len(copies),'assetBytes':sum(map(len,copies.values())),'manifestBytes':len(raw),'manifestSHA256':sha(raw),'helperSHA256':sha(helper),'stageAVIF':sum(i['avifStage']for i in manifest['images'].values()),'scope':'Local preparation only; no hosting, account or production change'}))

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('directory',type=Path);prepare(parser.parse_args().directory.resolve(strict=True))
