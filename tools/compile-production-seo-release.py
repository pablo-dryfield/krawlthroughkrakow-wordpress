"""Offline exact-cohort helper compiler. It cannot connect, upload or deploy."""
from __future__ import annotations
import base64,hashlib,json,re,time
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
MODULES={'FULL_STATE':'production-protected-state-core.php','FINGERPRINT':'production-protected-fingerprint.php','ENGINE':'code-pages-update-engine.php','RELEASE_GUARDS':'production-seo-release-guards.php','HOME_FILES':'production-homepage-files.php'}
APPLICATION='43c141270d538f1f98d1c6195809ec7edfb3e134'
sha=lambda b:hashlib.sha256(b).hexdigest()

def owned(name,home=False):
    pattern=r'^(?:ktk-homepage-shortcode\.php|ktk-homepage-assets/[A-Za-z0-9._/-]+)$'if home else r'^(?:ktk-code-pages\.php|ktk-code-pages-assets/[A-Za-z0-9._/-]+)$'
    return isinstance(name,str)and re.fullmatch(pattern,name)is not None and not set(name.split('/'))&{'','.','..'}

def validate(packet):
    if set(packet)!={'plan','home','homeProtectedSha256','clock','maintenance','reviewedSource','variants','reviewedHomeSource','homeVariants','modules'}:raise ValueError('Exact production packet schema required')
    plan=packet['plan']
    if set(plan)!={'transactionId','applicationCommit','protectedStateSha256','expected','prior'}or plan['applicationCommit']!=APPLICATION or not re.fullmatch('[a-f0-9]{32}',plan['transactionId']):raise ValueError('Exact frozen application and transaction identity required')
    if len(plan['expected'])!=2141 or len(plan['prior'])!=1916 or len(packet['home'])!=18 or len(packet['variants'])!=16:raise ValueError('Exact reviewed 2141/1916/18/16 production cohort required')
    keys=('contact','pub-crawl-jobs','student-trips-poland','krakow-hen-do','krakow-stag-do','stagshens','post-welcome-to-alcohol')
    variants={'ktk-code-pages-assets/'+folder+'/'+key+extension for folder,extension in [('content','.html'),('pages','.php')]for key in keys}|{'ktk-code-pages-assets/forms.php','ktk-code-pages-assets/runtime.js'}
    if set(packet['variants'])!=variants:raise ValueError('Only the seven exact form-preserving page variants are admitted')
    for name in ['ktk-code-pages.php','ktk-code-pages-assets/registry.php','ktk-code-pages-assets/runtime.css','ktk-code-pages-assets/runtime.js']:
        if name not in plan['expected']or name not in plan['prior']:raise ValueError('Complete already active renderer/runtime required')
    hashes=[plan['protectedStateSha256'],packet['homeProtectedSha256']]
    for name,value in plan['expected'].items():
        if not owned(name):raise ValueError('Unowned production content')
        hashes.append(value)
    for name,value in plan['prior'].items():
        if name!='ktk-code-pages-production.php'and(name not in plan['expected']or not owned(name)):raise ValueError('Unknown prior content')
        hashes.append(value)
    if plan['prior'].get('ktk-code-pages-production.php')!='b8a99198a1d910ea2c7266bf5ad1cafc9bc89844f0313b0aeb80a1e1c520d833':raise ValueError('Existing production activation must remain exact')
    for name,pair in packet['home'].items():
        if not owned(name,True)or set(pair)!={'before','after'}or pair['before']==pair['after']:raise ValueError('Changed reviewed homepage files only')
        hashes.extend([h for h in pair.values()if h is not None])
    if set(packet['reviewedSource'])!=set(plan['expected']):raise ValueError('Complete reviewed staging content map required')
    hashes.extend(packet['reviewedSource'].values())
    if set(packet['reviewedHomeSource'])!=set(packet['home'])or set(packet['homeVariants'])!={'ktk-homepage-assets/svg-delivery.php'}:raise ValueError('Complete reviewed homepage map and one SVG route variant required')
    hashes.extend(packet['reviewedHomeSource'].values())
    for name,value in packet['homeVariants'].items():
        if name not in packet['home']or sha(base64.b64decode(value,validate=True))!=packet['home'][name]['after']:raise ValueError('Production SVG variant checksum differs')
    for name,value in packet['variants'].items():
        if name not in plan['expected']or name not in ('ktk-code-pages-assets/forms.php','ktk-code-pages-assets/runtime.js')and not re.fullmatch(r'ktk-code-pages-assets/(?:pages|content)/[a-z0-9-]+\.(?:html|php)',name):raise ValueError('Exact form-preserving variants only')
        if sha(base64.b64decode(value,validate=True))!=plan['expected'][name]:raise ValueError('Production variant checksum differs')
    if any(not isinstance(h,str)or not re.fullmatch('[a-f0-9]{64}',h)for h in hashes):raise ValueError('Exact SHA256 inventories required')
    if not re.fullmatch('[0-9]{10}',packet['clock'])or set(packet['maintenance'])!={'ecwid_check_api_cache','ecwid_regular_cache_check'}:raise ValueError('Verified automatic clock binding required')
    expected={name:sha((ROOT/'tools'/name).read_bytes())for name in [*MODULES.values(),'production-seo-release-template.php']}
    if packet['modules']!=expected:raise ValueError('Reviewed operator source changed')
    return packet

def compile_helper(packet,token,basename,expires,now=None):
    validate(packet);now=int(time.time())if now is None else now
    if not isinstance(token,str)or not re.fullmatch('[A-Za-z0-9_-]{43}',token)or not re.fullmatch(r'ktk-production-transaction-update-[a-f0-9]{32}\.php',basename)or type(expires)is not int or not now<expires<=now+7200:raise ValueError('Fresh bounded helper authentication required')
    text=(ROOT/'tools/production-seo-release-template.php').read_text(encoding='utf-8')
    for marker,name in MODULES.items():
        source=(ROOT/'tools'/name).read_text(encoding='utf-8');assert source.startswith('<?php\n');anchor='/* __KTK_'+marker+'__ */'
        if text.count(anchor)!=1:raise ValueError('Exact module insertion required')
        text=text.replace(anchor,source.removeprefix('<?php\n'))
    raw=json.dumps(packet,separators=(',',':'),ensure_ascii=True).encode()
    substitutions={'__KTK_EXPIRES__':str(expires),'__KTK_TOKEN_SHA__':sha(token.encode()),'__KTK_HELPER__':basename,'__KTK_PACKET__':base64.b64encode(raw).decode(),'__KTK_PACKET_SHA__':sha(raw),'__KTK_TRANSACTION__':packet['plan']['transactionId']}
    for marker,value in substitutions.items():
        if marker not in text:raise ValueError('Missing compiled binding')
        text=text.replace(marker,value)
    if re.search('__KTK_[A-Z_]+__',text):raise ValueError('Unfilled production binding')
    return text.encode('utf-8')
