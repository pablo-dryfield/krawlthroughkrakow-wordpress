"""Offline How to Join-only production variant. Preserve the live form runtime and all unrelated root bytes."""
from pathlib import Path
import hashlib,json
ROOT=Path(__file__).resolve().parents[1]
STAGING='https://krawlthroughkrakow.com/staging/'
PRODUCTION='https://krawlthroughkrakow.com/'
sha=lambda b:hashlib.sha256(b).hexdigest()

def once(value,before,after):
    if value.count(before)!=1:raise ValueError('Exact reviewed anchor required: '+before[:80])
    return value.replace(before,after,1)

def variant(live_root,live_runtime):
    assets=ROOT/'staging/wp-content/mu-plugins/ktk-code-pages-assets'
    stage_root=(assets.parent/'ktk-code-pages.php').read_text(encoding='utf-8')
    stage_runtime=(assets/'runtime.js').read_bytes()
    def navigation(raw):
        text=raw.decode('utf-8');start='/* BEGIN owner progressive navigation */';end='/* END owner progressive navigation */'
        if text.count(start)!=1 or text.count(end)!=1:raise ValueError('One complete original navigation required')
        return text.split(start)[1].split(end)[0]
    if navigation(stage_runtime)!=navigation(live_runtime):raise ValueError('Preserve exact current production navigation and forms')
    text=live_root.decode('utf-8')
    if 'ktk_pages_how_to_join_navigation_body' in text or 'KTK_HOW_TO_JOIN_FONT_MANIFEST_SHA256' in text:raise ValueError('Fresh unmodified live production root required')
    font_begin='const KTK_HOW_TO_JOIN_FONT_MANIFEST_SHA256 = '
    font_end='function ktk_pages_font_preload_html('
    font=stage_root[stage_root.index(font_begin):stage_root.index(font_end)]
    manifest=json.loads((assets/'how-to-join-fonts.json').read_bytes()); manifest['home']=PRODUCTION
    manifest['sources']['runtime.js']=sha(live_runtime)
    raw_manifest=(json.dumps(manifest,indent=2)+'\n').encode()
    font=once(font,sha((assets/'how-to-join-fonts.json').read_bytes()),sha(raw_manifest))
    nav_begin='/** How to Join only: run the unchanged owner navigation after its complete header. */'
    nav_end='/** Slow first visits keep their visible fallback instead of moving text on font arrival. */'
    nav=stage_root[stage_root.index(nav_begin):stage_root.index(nav_end)]
    nav=nav.replace(STAGING,PRODUCTION).replace('/staging/about-us/how-to-join','/about-us/how-to-join')
    nav=once(nav,sha(stage_runtime),sha(live_runtime))
    edits=[(font_end,font+font_end),(nav_end,nav+nav_end),
      ("ktk_pages_asset('font-resilience.css')","ktk_pages_asset(ktk_pages_font_resilience_stylesheet($page))"),
      ("echo ktk_pages_nye_bootstrap_body(ktk_pages_nojs_navigation_body(ktk_pages_static_body(), home_url('/')), $page);", "echo ktk_pages_how_to_join_navigation_body(ktk_pages_nye_bootstrap_body(ktk_pages_nojs_navigation_body(ktk_pages_static_body(), home_url('/')), $page), $page);")]
    for a,b in edits:text=once(text,a,b)
    inverse=text
    for a,b in reversed(edits):inverse=once(inverse,b,a)
    if inverse.encode()!=live_root:raise ValueError('Full production root inverse differs')
    return {'mu-plugins/ktk-code-pages.php':text.encode(),'mu-plugins/ktk-code-pages-assets/how-to-join-fonts.json':raw_manifest,'mu-plugins/ktk-code-pages-assets/'+manifest['stylesheet']['file']:(assets/manifest['stylesheet']['file']).read_bytes()}
