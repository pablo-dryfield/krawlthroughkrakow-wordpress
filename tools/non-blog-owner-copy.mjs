import {readFile} from 'node:fs/promises';

// Final, local owner wording overrides. Earlier technical/editorial recipes keep
// their source witnesses; these exact text-node edits preserve their DOM.
export async function loadNonBlogOwnerCopy() {
  const data=JSON.parse(await readFile(new URL('./non-blog-owner-copy.json',import.meta.url),'utf8'));
  const manifest=JSON.parse(await readFile(new URL('../docs/code-pages/full-migration/manifest.json',import.meta.url),'utf8'));
  const scope=manifest.routes.filter(r=>r.kind!=='blog post'&&r.key!=='blog'&&!r.key.startsWith('archive-'));
  if(data.schemaVersion!==1||!/^\d{4}-\d{2}-\d{2}$/.test(data.reviewedOn||'')||data.pages?.length!==20||scope.length!==20)throw Error('Complete P01-P20 owner-copy scope required');
  const seen=new Set();
  for(const row of data.pages){
    if(!scope.some(r=>r.key===row.key&&r.route===row.route)||seen.has(row.key)||!Array.isArray(row.changes))throw Error('Unique non-blog owner-copy route required');
    seen.add(row.key);
    const texts=new Set();
    for(const change of row.changes){
      if(typeof change.before!=='string'||!change.before||typeof change.after!=='string'||change.before===change.after||!Number.isSafeInteger(change.count)||change.count<1||texts.has(change.before))throw Error('Exact unique owner text and occurrence count required');
      texts.add(change.before);
    }
  }
  return data.pages;
}

export function reviseNonBlogOwnerCopy({key,revision}) {
  if(!revision||!revision.changes.length)return [];
  if(revision.key!==key||key==='blog'||/^(?:post-|archive-)/.test(key))throw Error('Non-blog owner-copy identity required');
  const mains=document.querySelectorAll('#main-content');
  if(mains.length!==1)throw Error('One owner-copy main required');
  const walker=document.createTreeWalker(mains[0],NodeFilter.SHOW_TEXT),nodes=[];
  let node;
  while(node=walker.nextNode())if(!node.parentElement.closest('form,script,style,noscript'))nodes.push(node);
  const plans=[];
  for(const change of revision.changes){
    const matches=nodes.filter(n=>n.data===change.before);
    if(matches.length!==change.count)throw Error('Owner-copy source text/count changed: '+key+' '+JSON.stringify(change.before));
    for(const target of matches)plans.push({target,after:change.after});
  }
  // Validate every source node before making any edit. Text-only writes retain
  // links, semantic markup, media, accessibility attributes and form controls.
  for(const plan of plans)plan.target.data=plan.after;
  return plans.map(()=>({type:'owner-non-blog-visible-copy'}));
}
