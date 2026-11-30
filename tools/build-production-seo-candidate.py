"""Compile reviewed website files while preserving all seven existing production forms.

No hosting connection, credentials, application write or deployment. The two
environment-specific HTML/data outputs per form retain the production form root
and definition verbatim; all surrounding reviewed content remains exact.
"""
from __future__ import annotations
import argparse, hashlib, json, re, subprocess
from pathlib import Path

KEYS = ('contact','pub-crawl-jobs','student-trips-poland','krakow-hen-do','krakow-stag-do','stagshens','post-welcome-to-alcohol')
FORM = re.compile(r'<form\b[^>]*>[\s\S]*?</form\s*>', re.I)
PREFIX = "<?php\n/** Generated code-owned page data; edit capture/generator, not this file. */\nif (!defined('ABSPATH')) { exit; }\nreturn json_decode("

def sha(value): return hashlib.sha256(value).hexdigest()

def definition(value):
    text=value.decode('utf-8')
    if not text.startswith(PREFIX) or not text.endswith(', true);\n'): raise ValueError('Generated JSON-only page definition required')
    literal=text[len(PREFIX):-len(', true);\n')]
    if len(literal)<2 or literal[0]!="'" or literal[-1]!="'": raise ValueError('Exact PHP string required')
    content=literal[1:-1]
    if re.search(r"(?<!\\)'",content): raise ValueError('Unexpected PHP code')
    return json.loads(re.sub(r"\\([\\'])",lambda m:m[1],content))

def encode_definition(data):
    value=json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('\\','\\\\').replace("'","\\'")
    return (PREFIX+"'"+value+"', true);\n").encode('utf-8')

def production_svg_dispatcher(value):
    before=b'~^/staging/wp-content/mu-plugins/ktk-homepage-assets/hero-statue-(regular|seasonal)[.]svg$~D'
    after=b'~^/wp-content/mu-plugins/ktk-homepage-assets/hero-statue-(regular|seasonal)[.]svg$~D'
    if value.count(before)!=1 or after in value:raise ValueError('One exact staging SVG route guard required')
    result=value.replace(before,after)
    if result.replace(after,before)!=value:raise ValueError('SVG environment substitution inverse failed')
    return result

def preserve_production_form_runtime(candidate,original):
    marker=b"  document.querySelectorAll('form[data-ktk-form]').forEach("
    def region(value):
        if value.count(marker)!=1:raise ValueError('One exact form initializer required')
        start=value.index(marker);end=re.search(rb'^\}\)\(\);\s*$',value[start:],re.M)
        if not end:raise ValueError('Exact main runtime closure required')
        stop=start+end.start();block=value[start:stop]
        if not block.endswith(b'  });\n'):raise ValueError('Form initializer must be the final main-runtime operation')
        return start,stop,block
    begin,end,new=region(candidate);_,_,old=region(original);result=candidate[:begin]+old+candidate[end:]
    if result[:begin]+new+result[begin+len(old):]!=candidate:raise ValueError('Form runtime inverse failed')
    return result

def preserve_form(candidate, original, new_definition, old_definition, key):
    if key not in KEYS: raise ValueError('Exact seven registered form keys only')
    fresh=definition(new_definition);prior=definition(old_definition)
    if fresh.get('key')!=key or prior.get('key')!=key or fresh.get('route')!=prior.get('route') or fresh.get('post_id')!=prior.get('post_id'): raise ValueError('Production page identity changed')
    new=candidate.decode('utf-8');old=original.decode('utf-8');new_forms=list(FORM.finditer(new));old_forms=list(FORM.finditer(old))
    if len(new_forms)!=1 or len(old_forms)!=1 or len(re.findall(r'<form\b',new,re.I))!=1 or len(re.findall(r'<form\b',old,re.I))!=1 or len(re.findall(r'</form\s*>',new,re.I))!=1 or len(re.findall(r'</form\s*>',old,re.I))!=1: raise ValueError('Exactly one complete non-nested form required')
    proposed=new_forms[0];saved=old_forms[0].group();body=new[:proposed.start()]+saved+new[proposed.end():]
    if body[:proposed.start()]+proposed.group()+body[proposed.start()+len(saved):]!=new: raise ValueError('Form replacement inverse failed')
    fresh['forms']=prior['forms'];result=encode_definition(fresh)
    inverse=definition(result);inverse['forms']=definition(new_definition)['forms']
    if inverse!=definition(new_definition): raise ValueError('Unrelated definition mutation')
    return body.encode('utf-8'),result

def main():
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--production-capture',type=Path,required=True);parser.add_argument('--read-proof',type=Path,required=True);parser.add_argument('--output',type=Path,required=True);args=parser.parse_args()
    root=Path(__file__).resolve().parents[1];local=root/'staging/wp-content/mu-plugins';proof=json.loads(args.read_proof.read_text(encoding='utf-8'));initial=json.loads((args.read_proof.parent/'production-files-readonly.json').read_text(encoding='utf-8'));proof.update(initial)
    if subprocess.check_output(['git','-C',str(root),'status','--porcelain','--','staging']).strip(): raise ValueError('Clean committed application inputs required')
    destination=args.output.resolve()
    if destination.exists(): raise ValueError('Fresh candidate directory required; preserve prior evidence')
    names=subprocess.check_output(['git','-C',str(root),'ls-files','staging/wp-content/mu-plugins'],text=True).splitlines();payload={}
    for relative in names:
        name=relative.removeprefix('staging/wp-content/mu-plugins/')
        if name in ('ktk-code-pages.php','ktk-homepage-shortcode.php','ktk-homepage-shortcode-content.php') or name.startswith(('ktk-code-pages-assets/','ktk-homepage-assets/')):
            path=(local/name).resolve()
            if not path.is_relative_to(local.resolve()) or path.is_symlink(): raise ValueError('Owned regular local file required')
            payload[name]={'source':str(path),'sha256':sha(path.read_bytes()),'variant':False}
    overrides={};proof_inputs={}
    def captured(name):
        path=args.production_capture/name;data=path.read_bytes()
        if proof.get(name,{}).get('sha256')!=sha(data): raise ValueError('Read-back production input differs: '+name)
        proof_inputs[name]=sha(data);return data
    for key in KEYS:
        body='ktk-code-pages-assets/content/'+key+'.html';page='ktk-code-pages-assets/pages/'+key+'.php'
        revised=preserve_form((local/body).read_bytes(),captured(body),(local/page).read_bytes(),captured(page),key)
        for name,value in zip((body,page),revised): overrides[name]=value
    # Keep the existing production handler byte for byte. It keeps both the
    # current Divi mail transport and the existing CF7 API; no OmniLodge switch.
    handler='ktk-code-pages-assets/forms.php';overrides[handler]=captured(handler)
    runtime='ktk-code-pages-assets/runtime.js';overrides[runtime]=preserve_production_form_runtime((local/runtime).read_bytes(),captured(runtime))
    svg='ktk-homepage-assets/svg-delivery.php';overrides[svg]=production_svg_dispatcher((local/svg).read_bytes())
    destination.mkdir(parents=True)
    for name,value in overrides.items():
        output=destination/'variants'/name;output.parent.mkdir(parents=True,exist_ok=True);output.write_bytes(value);payload[name]={'source':str(output),'sha256':sha(value),'variant':True}
    report={'schemaVersion':1,'applicationCommit':subprocess.check_output(['git','-C',str(root),'rev-parse','HEAD'],text=True).strip(),'sourceMuPluginFiles':len(names),'payload':payload,'productionInputs':proof_inputs,'preservedFormKeys':list(KEYS),'variantFiles':len(overrides),'productionSvgRouteVariant':True,'productionWrites':0,'databaseWrites':0,'realMessages':0,'boundary':'Website content/home assets only; seven production form roots, definitions and transport retained; SVG dispatcher accepts the production asset route. No storefront, account, global integration or consent configuration promotion.'}
    (destination/'manifest.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8');print(json.dumps({k:v for k,v in report.items()if k not in ('payload','productionInputs')}|{'payloadFiles':len(payload)}))

if __name__=='__main__':main()
