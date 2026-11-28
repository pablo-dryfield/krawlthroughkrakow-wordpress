import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

// This final copy pass runs after the established editorial/technical passes.
// Existing outer readability/layout wrappers remain. Article prose operations
// additionally pin optimized media, functional UI, fragment IDs and destinations.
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
      const rich=change.mode==='article-html';
      if(typeof change.selector!=='string'||selectors.has(change.selector)||typeof change.beforeHTML!=='string')throw Error('Exact unique blog copy target required');
      if(rich){
        if(route.kind!=='blog post'||!/^(?:\.entry-content|\.et_pb_text_\d+ \.et_pb_text_inner)$/.test(change.selector)||typeof change.html!=='string'||change.html.length>2097152||typeof change.expectedText!=='string')throw Error('Exact bounded article copy operation required');
      }else if(change.mode!==undefined&&change.mode!=='text'||typeof change.text!=='string'||!change.text.trim()||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(change.text))throw Error('Exact plain blog copy operation required');
      selectors.add(change.selector);
    }
  }
  return data.pages.map(row=>({...row,version:data.version}));
}

export function reviseProductionBlogCopy({key,revision,sourceReference=false}) {
  if(!revision)return [];
  if(!(key==='blog'||/^archive-[a-z0-9-]+$/.test(key)||/^post-[a-z0-9-]+$/.test(key))||revision.key!==key||revision.version!=='2026-11-28.production-blog-copy-1'||!Array.isArray(revision.changes))throw Error('Production blog copy identity required');
  const main=document.querySelector('#main-content');
  if(!main||document.querySelectorAll('#main-content').length!==1)throw Error('One blog main required');
  const candidate=main.cloneNode(true),plans=[];
  for(const change of revision.changes){
    const matches=candidate.querySelectorAll(change.selector);
    if(matches.length!==1)throw Error('One production-copy target required: '+change.selector);
    const target=matches[0];
    const reference=document.createElement('div');reference.innerHTML=change.beforeHTML;
    const cleanText=n=>(n.textContent||'').replace(/\s+/g,' ').trim();
    // The independent source-text verifier intentionally retains remote media
    // markup. It must still match every pre-copy word before the final wording
    // is compared; the real builder always requires the complete exact HTML.
    const exactBefore=sourceReference&&change.mode==='article-html'?cleanText(target)===cleanText(reference):target.innerHTML===change.beforeHTML;
    if(target.closest('form,nav,details,button,a')||!exactBefore){
      let detail='';if(sourceReference){const actual=cleanText(target),expected=cleanText(reference);let i=0;while(i<Math.max(actual.length,expected.length)&&actual[i]===expected[i])i++;detail=' at '+i+' actual='+JSON.stringify(actual.slice(Math.max(0,i-30),i+100))+' expected='+JSON.stringify(expected.slice(Math.max(0,i-30),i+100));}
      throw Error('Source-bound blog copy target required: '+key+' '+change.selector+detail);
    }
    if(change.mode==='article-html'){
      if(!/^post-[a-z0-9-]+$/.test(key)||target.tagName!=='DIV'||!/^(?:\.entry-content|\.et_pb_text_\d+ \.et_pb_text_inner)$/.test(change.selector)||target.querySelector('form,input,textarea,select,button,script,style'))throw Error('Explicit article prose root without protected controls required');
      const proposed=target.cloneNode(false);proposed.innerHTML=change.html;
      const allowed=new Set(['P','DIV','SPAN','H1','H2','H3','H4','H5','H6','UL','OL','LI','A','STRONG','B','EM','I','U','S','SMALL','SUP','SUB','BR','HR','BLOCKQUOTE','CITE','FIGURE','FIGCAPTION','TABLE','CAPTION','THEAD','TBODY','TFOOT','TR','TH','TD','DL','DT','DD','ABBR','TIME','NAV','DETAILS','SUMMARY','IMG','PICTURE','SOURCE','IFRAME','VIDEO']);
      for(const n of proposed.querySelectorAll('*')){
        if(!allowed.has(n.tagName)||[...n.attributes].some(a=>/^on/i.test(a.name)||a.name==='srcdoc')||n.tagName==='A'&&/^\s*(?:javascript|vbscript|data):/i.test(n.getAttribute('href')||''))throw Error('Inert semantic article markup required');
      }
      const clean=n=>(n.textContent||'').replace(/\s+/g,' ').trim(),facts=root=>({media:[...root.querySelectorAll('img,source,iframe,video')].map(n=>n.outerHTML),mediaLinks:[...root.querySelectorAll('img,iframe,video')].map(n=>[n.closest('a')?.cloneNode(false).outerHTML||null,n.closest('picture')?.outerHTML||null]),functional:[...root.querySelectorAll('[data-ktk-event-link],[data-ktk-embed-fallback],[data-ktk-embed-notice],[data-ktk-embed-alternative]')].map(n=>n.outerHTML).sort(),ids:[...root.querySelectorAll('[id]')].map(n=>n.id),links:[...new Set([...root.querySelectorAll('a[href]')].map(n=>n.getAttribute('href')))].filter(h=>!h.startsWith('#'))});
      const before=facts(target),after=facts(proposed);
      if(clean(proposed)!==change.expectedText||new Set(after.ids).size!==after.ids.length)throw Error('Exact article copy and unique fragments required');
      if(!sourceReference&&(JSON.stringify(before.media)!==JSON.stringify(after.media)||JSON.stringify(before.mediaLinks)!==JSON.stringify(after.mediaLinks)||JSON.stringify(before.functional)!==JSON.stringify(after.functional)||before.ids.some(id=>!after.ids.includes(id))||before.links.some(h=>!after.links.includes(h))))throw Error('Article copy must preserve exact media, functional UI, fragments and improved destinations');
      plans.push({target,before:target.innerHTML,html:proposed.innerHTML});
    }else{
      if(!['P','DIV'].includes(target.tagName)||target.children.length||target.querySelector('input,img,iframe,video,script,style'))throw Error('Plain source-bound blog excerpt required: '+change.selector);
      plans.push({target,before:target.innerHTML,text:change.text});
    }
  }
  // Reject a late mismatch before touching the live build DOM.
  const before=candidate.outerHTML;
  for(const p of plans)if(p.html!==undefined)p.target.innerHTML=p.html;else p.target.textContent=p.text;
  const result=candidate.cloneNode(true);
  for(const p of plans)p.target.innerHTML=p.before;
  if(candidate.outerHTML!==before||before!==main.outerHTML)throw Error('Blog-copy inverse must preserve every other byte');
  main.replaceWith(result);
  return plans.map((p,i)=>({type:'production-visible-blog-copy',selector:revision.changes[i].selector,sourceSha256:revision.productionSha256}));
}

export const productionBlogCopyHash = bytes => createHash('sha256').update(bytes).digest('hex');
