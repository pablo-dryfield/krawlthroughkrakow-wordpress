import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

// This final copy pass runs after the established editorial/technical passes.
// Readability wrappers and every attribute/link/media node remain in place.
export async function loadProductionBlogCopy() {
  const data=JSON.parse(await readFile(new URL('./blog-production-copy.json',import.meta.url),'utf8'));
  const manifest=JSON.parse(await readFile(new URL('../docs/code-pages/full-migration/manifest.json',import.meta.url),'utf8'));
  if(data.schemaVersion!==1||data.version!=='2026-11-28.production-blog-copy-1'||data.capturedOn!=='2026-11-28'||!Array.isArray(data.pages))throw Error('Captured production blog copy required');
  const seen=new Set();
  for(const row of data.pages){
    const route=manifest.routes.find(r=>r.key===row.key);
    if(!route||route.route!==row.route||!(row.key==='blog'||row.key.startsWith('archive-')||route.kind==='blog post')||seen.has(row.key)||!Array.isArray(row.changes)||!Array.isArray(row.checks)||!/^[a-f0-9]{64}$/.test(row.productionSha256)||!/^[a-f0-9]{64}$/.test(row.beforeSha256))throw Error('Explicit unique blog route and source required');
    seen.add(row.key);
    const selectors=new Set();
    for(const change of row.changes){
      if(typeof change.selector!=='string'||selectors.has(change.selector)||typeof change.beforeHTML!=='string'||typeof change.text!=='string'||!change.text.trim()||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(change.text))throw Error('Exact plain-text copy operation required');
      selectors.add(change.selector);
    }
  }
  return data.pages.map(row=>({...row,version:data.version}));
}

export function reviseProductionBlogCopy({key,revision}) {
  if(!revision)return [];
  if(!(key==='blog'||/^archive-[a-z0-9-]+$/.test(key)||/^post-[a-z0-9-]+$/.test(key))||revision.key!==key||revision.version!=='2026-11-28.production-blog-copy-1'||!Array.isArray(revision.changes))throw Error('Production blog copy identity required');
  const main=document.querySelector('#main-content');
  if(!main||document.querySelectorAll('#main-content').length!==1)throw Error('One blog main required');
  const candidate=main.cloneNode(true),plans=[];
  for(const change of revision.changes){
    const matches=candidate.querySelectorAll(change.selector);
    if(matches.length!==1)throw Error('One production-copy target required: '+change.selector);
    const target=matches[0];
    if(!['P','DIV'].includes(target.tagName)||target.children.length||target.closest('form,nav,details,button,a')||target.querySelector('input,img,iframe,video,script,style')||target.innerHTML!==change.beforeHTML)throw Error('Plain source-bound blog excerpt required: '+change.selector);
    plans.push({target,before:target.innerHTML,text:change.text});
  }
  // Reject a late mismatch before touching the live build DOM.
  const before=candidate.outerHTML;
  for(const p of plans)p.target.textContent=p.text;
  const result=candidate.cloneNode(true);
  for(const p of plans)p.target.innerHTML=p.before;
  if(candidate.outerHTML!==before||before!==main.outerHTML)throw Error('Blog-copy inverse must preserve every other byte');
  main.replaceWith(result);
  return plans.map((p,i)=>({type:'production-visible-blog-copy',selector:revision.changes[i].selector,sourceSha256:revision.productionSha256}));
}

export const productionBlogCopyHash = bytes => createHash('sha256').update(bytes).digest('hex');
