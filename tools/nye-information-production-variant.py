"""Offline NYE font-only specialization; all existing production bytes stay exact."""
from pathlib import Path
import hashlib,json
ROOT=Path(__file__).resolve().parents[1]
sha=lambda b:hashlib.sha256(b).hexdigest()
BEGIN='const KTK_NYE_INFORMATION_FONT_MANIFEST_SHA256 = '
END='const KTK_HOW_TO_JOIN_FONT_MANIFEST_SHA256 = '
DISPATCH="    if (is_array($page) && ($page['key'] ?? '') === 'new-years-eve' && function_exists('ktk_pages_nye_information_font_stylesheet')) { return ktk_pages_nye_information_font_stylesheet($page); }"
INLINE_BEFORE="str_replace('__KTK_PAGE_ASSETS__', esc_url($asset_base), $bundle['font_css'])"
INLINE_AFTER="str_replace('__KTK_PAGE_ASSETS__', esc_url($asset_base), ktk_pages_nye_information_inline_font_css($page, $bundle['font_css']))"

def once(value,before,after):
    if value.count(before)!=1:raise ValueError('One exact NYE font specialization anchor required')
    return value.replace(before,after,1)

def variant(live_root,live_runtime_sha256):
    assets=ROOT/'staging/wp-content/mu-plugins/ktk-code-pages-assets'
    descriptor=json.loads((ROOT/'tools/nye-information-font-sources.json').read_bytes())
    stage=json.loads((assets/'nye-information-fonts.json').read_bytes())
    if stage['sources']!=descriptor['staging']['sources'] or stage['home']!=descriptor['staging']['home'] or stage['key']!='new-years-eve' or stage['route']!='/new-years-eve/':
        raise ValueError('Complete reviewed staging manifest required')
    if live_runtime_sha256!=descriptor['production']['sources']['runtime.js']:
        raise ValueError('Preserve the independently witnessed production form/tracking runtime')
    manifest=dict(stage,home=descriptor['production']['home'],sources=descriptor['production']['sources'])
    raw_manifest=(json.dumps(manifest,indent=2)+'\n').encode()
    root=live_root.decode('utf-8');stage_root=(assets.parent/'ktk-code-pages.php').read_text(encoding='utf-8')
    if BEGIN in root or DISPATCH in root or END not in root or 'ktk_pages_how_to_join_navigation_body' not in root:
        raise ValueError('Current production How to Join root without the new NYE pilot required')
    if stage_root.count(BEGIN)!=1 or stage_root.count(END)!=1 or stage_root.count(DISPATCH)!=1:
        raise ValueError('Complete reviewed NYE font helpers required')
    block=stage_root[stage_root.index(BEGIN):stage_root.index(END)]
    block=once(block,sha((assets/'nye-information-fonts.json').read_bytes()),sha(raw_manifest))
    edits=[(END,block+END),('function ktk_pages_font_resilience_stylesheet($page) {','function ktk_pages_font_resilience_stylesheet($page) {\n'+DISPATCH),(INLINE_BEFORE,INLINE_AFTER)]
    for before,after in edits:root=once(root,before,after)
    inverse=root
    for before,after in reversed(edits):inverse=once(inverse,after,before)
    if inverse.encode()!=live_root:raise ValueError('Complete production root inverse differs')
    return{'mu-plugins/ktk-code-pages.php':root.encode(),'mu-plugins/ktk-code-pages-assets/nye-information-fonts.json':raw_manifest}
