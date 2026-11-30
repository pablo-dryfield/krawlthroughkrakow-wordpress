"""Render every route and batch of the active blog restoration goal."""
from pathlib import Path
from html import escape
import json
ROOT=Path(__file__).resolve().parents[1]
FOLDER=ROOT/'docs/seo/blog-production-copy-2026-11-28'
ACCEPTED={'staging_verified','staging_verified_unchanged','protected_unchanged_verified','canonical_alias_verified'}
LABELS={'production_baseline_captured':'Pending article reversion','staging_copy_verified_state_pending':'Copy verified; final state check pending','staging_verified':'Restored and staging-verified','staging_verified_unchanged':'Unchanged copy verified','protected_unchanged_verified':'Protected exception verified','canonical_alias_verified':'Approved homepage alias verified'}
def render(data):
 rows=data['pages'];assert len(rows)==data['routeCount']==97 and len({r['key']for r in rows})==97
 count=sum(r['status']in ACCEPTED for r in rows);assert count==data['verifiedStagingPages'] and data['complete']==(count==97)
 batches=data['batches'];assert len(batches)==8 and sum(len(b['pages'])for b in batches)==97
 out=['<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>KTK Blog Copy Restoration Progress</title><style>body{font:16px/1.6 system-ui,sans-serif;margin:0;background:#f5f5f7;color:#171717}main{max-width:1200px;margin:auto;padding:28px}h1,h2{line-height:1.2}a{color:#a50058;text-underline-offset:3px}a:focus-visible,summary:focus-visible{outline:3px solid #111;outline-offset:3px}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;margin:24px 0}.card,details{padding:18px;background:white;border:1px solid #ddd;border-radius:10px}.card strong{display:block;font-size:20px}.card p{margin:.4em 0}details{margin:14px 0}summary{font-weight:700;cursor:pointer}progress{width:100%;height:24px;accent-color:#ff0080}table{width:100%;border-collapse:collapse;margin-top:16px}td,th{padding:12px 8px;text-align:left;border-bottom:1px solid #ddd;vertical-align:top}th{font-weight:700}.scroll{overflow-x:auto}.pending{color:#775000}.verified{color:#146326}.note{font-size:14px;color:#444}@media(max-width:600px){main{padding:18px}td,th{padding:10px 6px}table{min-width:650px}}</style></head><body><main>']
 out.append(f'<h1>KTK blog copy restoration</h1><p><strong>{count}/97 routes verified on staging.</strong> '+('All scoped routes are accounted for.'if data['complete']else'The persistent goal remains active until every scoped route is accounted for and accepted. No whole-blog completion is claimed.')+'</p>')
 installation=('All 95 revised article/listing bodies are installed and verified; the already-matching article and approved homepage alias are also accepted.'if data['complete']else str(data.get('installedStagingPages',0))+' listing routes installed; final acceptance remains pending where recorded below.')
 out.append(f'<progress value="{count}" max="97" aria-label="Routes accepted on staging">{count}/97</progress><p>{installation} Current production-visible wording is the blog-copy authority; the existing canonical alias retains the concluded owner-approved homepage.</p><p>Keep the improved technical layout, semantic hierarchy, SEO metadata/canonicals/schema, destinations, accessibility, performance and media handling. Production/D08, commerce, forms, functional consent, retained data and closed decisions remain protected.</p><p><a href="README.md">Delivery evidence and scope</a> · <a href="INVENTORY.md">Plain-text register</a> · <a href="INVENTORY.json">Machine-readable register</a> · <a href="../ROADMAP.html">SEO roadmap</a></p><p class="note">The eight BR batches below belong to this new blog goal. They are separate from the eight historical completed SEO batches.</p><div class="cards">')
 for b in batches:
  selected=[r for r in rows if r['key']in b['pages']];done=sum(r['status']in ACCEPTED for r in selected)
  out.append(f'<section class="card"><strong><a href="#{b["id"]}">{b["id"]}: {done}/{len(selected)}</a></strong><p>{escape(b["name"])}</p><p class="'+('verified'if done==len(selected)else'pending')+'">'+('Verified on staging'if done==len(selected)else'Pending')+'</p></section>')
 out.append('</div>')
 for b in batches:
  out.append(f'<details open id="{b["id"]}"><summary>{b["id"]} — {escape(b["name"])}</summary><div class="scroll"><table><thead><tr><th scope="col">Page</th><th scope="col">Status</th><th scope="col">Reference</th><th scope="col">Notes</th></tr></thead><tbody>')
  for r in rows:
   if r['key']not in b['pages']:continue
   label=LABELS.get(r['status'],r['status']);note=r.get('notes','')
   out.append(f'<tr><td><a href="{escape(r["stagingURL"],quote=True)}">{escape(r.get("title")or r["route"])}</a><br><small>{escape(r["route"])}</small></td><td class="'+('verified'if r['status']in ACCEPTED else'pending')+f'">{escape(label)}</td><td><a href="{escape(r["productionURL"],quote=True)}">Production</a></td><td>{escape(note)}</td></tr>')
  out.append('</tbody></table></div></details>')
 out.append('<p class="note">Baseline captured28November2026. A captured baseline or locally prepared candidate is not a staging delivery. Historical wording can contain dated claims; restoring it does not establish their current accuracy or a ranking/conversion gain.</p></main></body></html>')
 return '\n'.join(out)+'\n'
def main():
 data=json.loads((FOLDER/'INVENTORY.json').read_text(encoding='utf-8'))
 (FOLDER/'INVENTORY.html').write_text(render(data),encoding='utf-8',newline='\n')
 print(json.dumps({'routes':97,'verifiedStagingPages':data['verifiedStagingPages'],'complete':data['complete']}))
if __name__=='__main__':main()
