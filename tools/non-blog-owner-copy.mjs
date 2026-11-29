import {readFile,writeFile} from 'node:fs/promises';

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
    const selectors=new Set();
    for(const edit of row.content||[]){
      const allowed=row.key==='about-us'?['.et_pb_text_4 h3','.et_pb_text_5 .et_pb_text_inner','.et_pb_text_12 .et_pb_text_inner > p:nth-of-type(2)','[data-ktk-operator-details]']:row.key==='how-to-join'?['.et_pb_text_1 .et_pb_text_inner','.et_pb_blurb_2 .et_pb_module_header > span','.et_pb_cta_0 .et_pb_promo_description > [data-ktk-offer-copy]']:row.key==='contact'?['[data-ktk-operator-details]']:[];
      if(!allowed.includes(edit.selector)||selectors.has(edit.selector)||!['html','remove'].includes(edit.mode)||typeof edit.beforeHTML!=='string'||edit.mode==='html'&&typeof edit.html!=='string'||edit.mode==='remove'&&edit.selector!=='[data-ktk-operator-details]')throw Error('Explicit owner prose target required');
      selectors.add(edit.selector);
    }
  }
  return data.pages;
}

export function reviseNonBlogOwnerCopy({key,revision}) {
  if(!revision||!revision.changes.length&&!revision.content?.length)return [];
  if(revision.key!==key||key==='blog'||/^(?:post-|archive-)/.test(key))throw Error('Non-blog owner-copy identity required');
  const mains=document.querySelectorAll('#main-content');
  if(mains.length!==1)throw Error('One owner-copy main required');
  const candidate=mains[0].cloneNode(true);
  const walker=document.createTreeWalker(candidate,NodeFilter.SHOW_TEXT),nodes=[];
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
  for(const edit of revision.content||[]){
    const matches=candidate.querySelectorAll(edit.selector);
    if(matches.length!==1)throw Error('One owner prose target required: '+edit.selector);
    const target=matches[0];
    if(target.closest('form,nav,details,button,a')||target.querySelector('img,iframe,video,form,input,select,textarea,button,script,style')||(edit.mode==='remove'?target.outerHTML:target.innerHTML)!==edit.beforeHTML)throw Error('Exact inert owner prose source required: '+key+' '+edit.selector);
    if(edit.mode==='remove'){target.remove();continue;}
    const replacement=target.cloneNode(false);replacement.innerHTML=edit.html;
    for(const n of replacement.querySelectorAll('*')){
      if(!['P','A','STRONG','B','SPAN','EM','I','BR'].includes(n.tagName)||[...n.attributes].some(a=>n.tagName!=='A'||!['href','target','rel'].includes(a.name))||n.tagName==='A'&&!/^__KTK_HOME_URL__[a-z0-9/#-]+$/.test(n.getAttribute('href')||''))throw Error('Inert owner prose and portable internal links required');
    }
    target.innerHTML=replacement.innerHTML;
  }
  // A late prose mismatch never leaves a partially edited build document.
  mains[0].replaceWith(candidate);
  return [...plans.map(()=>({type:'owner-non-blog-visible-copy'})),...(revision.content||[]).map(edit=>({type:'owner-non-blog-report-choice',selector:edit.selector,id:edit.id}))];
}

export const nonBlogOwnerStyles='/* BEGIN Non-blog owner layout */\n@media (max-width: 980px) {\n  body.ktk-code-page[data-ktk-page="about-us"] #main-content .et_pb_section_0 { padding-top: 48px !important; }\n  body.ktk-code-page[data-ktk-page="about-us"] #main-content .et_pb_row_1 > .et_pb_column:first-child { margin-bottom: 66px !important; }\n}\n/* END Non-blog owner layout */\n';

// Existing typography/form builders require their own exact final postlude.
// Remove only this exact owner postlude before that pipeline and restore it last.
export async function prepareNonBlogOwnerStyles(file){
  const source=await readFile(file,'utf8');
  if(!source.includes('/* BEGIN Non-blog owner layout */')&&!source.includes('/* END Non-blog owner layout */'))return;
  if(source.split('/* BEGIN Non-blog owner layout */').length!==2||source.split('/* END Non-blog owner layout */').length!==2||!source.endsWith('\n'+nonBlogOwnerStyles))throw Error('Exact owner layout postlude required before rebuild');
  await writeFile(file,source.slice(0,-nonBlogOwnerStyles.length-1));
}

export async function buildNonBlogOwnerStyles(file){
  const source=await readFile(file,'utf8');
  if(source.includes('/* BEGIN Non-blog owner layout */')||source.includes('/* END Non-blog owner layout */')){
    if(source.split('/* BEGIN Non-blog owner layout */').length!==2||source.split('/* END Non-blog owner layout */').length!==2||!source.endsWith(nonBlogOwnerStyles))throw Error('Owner layout style drift');
    return;
  }
  await writeFile(file,source+'\n'+nonBlogOwnerStyles);
}
