"""Compile/verify optional staging transport metadata from exact reviewed binary inputs.

No network, hosting, purge or account capability. Default frontend builds retain
these optional inputs; future JS versions use native static delivery until review.
"""
from pathlib import Path
import argparse,base64,gzip,hashlib,json,subprocess

ROOT=Path(__file__).resolve().parents[1]
PREFIX='staging/wp-content/plugins/ktk-storefront/assets/'
VERSION='9c3686ca8fd6'
ORIGINAL_SHA='9c3686ca8fd6550b165532ea400c7dfb06ceb824edc4d9da498f244298acd9ca'
ANCHOR='/* BEGIN compiled client transport manifest */\n$manifest = [];\n/* END compiled client transport manifest */'
SIDECARS=('storefront-'+VERSION+'.js.br','storefront-'+VERSION+'.js.gz')
sha=lambda b:hashlib.sha256(b).hexdigest()

def checked_file(root,name,limit):
    p=root/name
    if p.is_symlink()or not p.is_file()or p.stat().st_size>limit:raise ValueError('Missing, linked or oversized transport input: '+name)
    return p.read_bytes()

def compile_payload(root=ROOT):
    root=Path(root)
    recipe=json.loads(checked_file(root,'tools/fixtures/storefront-client-transport.json',16384))
    if recipe['schemaVersion']!=1 or recipe['version']!=VERSION or recipe['original']!={'bytes':451936,'sha256':ORIGINAL_SHA}:
        raise ValueError('Exact reviewed original client required')
    original=checked_file(root,PREFIX+'storefront.js',1000000)
    if len(original)!=451936 or sha(original)!=ORIGINAL_SHA:raise ValueError('Original source changed; review a new optional profile')
    binaries={}
    for kind,name in zip(('br','gzip'),SIDECARS):
        b=checked_file(root,PREFIX+name,1000000);entry=recipe['representations'][kind]
        if entry!={'file':name,'bytes':len(b),'sha256':sha(b)}:raise ValueError('Reviewed sidecar changed')
        if kind=='br':
            decoded=subprocess.run(['node','-e',"process.stdout.write(require('node:zlib').brotliDecompressSync(require('node:fs').readFileSync(0),{maxOutputLength:1000000}))"],input=b,capture_output=True,check=True,timeout=15).stdout
        else:decoded=gzip.decompress(b)
        if decoded!=original:raise ValueError('Sidecar does not decode to the exact original client')
        binaries[name]=b
    if recipe['representations']['identity']!={'file':'storefront.js','bytes':451936,'sha256':ORIGINAL_SHA}:
        raise ValueError('Closed identity representation required')
    if type(recipe['modifiedAt'])is not int or recipe['modifiedAt']!=1796500786:raise ValueError('Reviewed original timestamp required')
    template=checked_file(root,'tools/storefront-transport-template.php',32768).decode('utf-8')
    if template.count(ANCHOR)!=1:raise ValueError('One uncompiled manifest marker required')
    manifest={'version':1,'modifiedAt':recipe['modifiedAt'],'original':recipe['original'],'representations':recipe['representations']}
    encoded=base64.b64encode(json.dumps(manifest,separators=(',',':')).encode()).decode()
    compiled="/* BEGIN compiled client transport manifest */\n$manifest=json_decode(base64_decode('"+encoded+"',true),true,16,JSON_THROW_ON_ERROR);\n/* END compiled client transport manifest */"
    php=template.replace(ANCHOR,compiled).encode()
    if subprocess.run(['php','-l'],input=php,capture_output=True,timeout=10).returncode:raise ValueError('Transport PHP syntax')
    ht=checked_file(root,'tools/storefront-transport.htaccess',8192)
    return {**binaries,'storefront-precompressed.php':php,'.htaccess':ht}

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    action=parser.add_mutually_exclusive_group(required=True)
    action.add_argument('--verify',action='store_true');action.add_argument('--write',action='store_true')
    args=parser.parse_args();payload=compile_payload()
    assets=ROOT/PREFIX
    for name,b in payload.items():
        p=assets/name
        if p.is_symlink():raise ValueError('Output symlink refused')
        if args.verify:
            if not p.is_file()or p.read_bytes()!=b:raise ValueError('Compiled transport differs: '+name)
        elif p.exists()and p.read_bytes()!=b:
            raise ValueError('Existing transport differs; explicit review required before replacement: '+name)
    if args.write:
        for name,b in payload.items():
            p=assets/name
            if not p.exists():p.write_bytes(b)
    print(json.dumps({'passed':True,'files':{n:{'bytes':len(b),'sha256':sha(b)}for n,b in payload.items()},'scope':'Local source-only exact binary decoding and deterministic metadata verification. No source overwrite, hosting, cache, account or production action.'}))

if __name__=='__main__':main()
