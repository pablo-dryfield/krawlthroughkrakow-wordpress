import {readFile,writeFile} from 'node:fs/promises';

const ownerTargets={
  gallery:['.et_pb_heading_0'],
  'meeting-point':['.et_pb_text_1 .et_pb_text_inner'],
  'pub-crawl-drinking-games':[...Array.from({length:5},(_,i)=>'.et_pb_text_'+i+' .et_pb_text_inner'),'.et_pb_heading_1 h2'],
  stagshens:Array.from({length:3},(_,i)=>'.et_pb_text_'+(i+1)+' .et_pb_text_inner'),
  'student-trips-poland':['.et_pb_text_2 .et_pb_text_inner',...Array.from({length:4},(_,i)=>['.et_pb_blurb_'+i+' .et_pb_module_header > span','.et_pb_blurb_'+i+' .et_pb_blurb_description']).flat()],
  'terms-and-conditions':['.et_pb_text_0 .et_pb_text_inner','.et_pb_text_1 .et_pb_text_inner','[data-ktk-operator-details]'],
  'tour-service-disclaimer':['.et_pb_text_1 .et_pb_text_inner','.et_pb_text_4 .et_pb_text_inner','[data-ktk-operator-details]'],
  'about-us':['.et_pb_text_4 h3','.et_pb_text_5 .et_pb_text_inner','.et_pb_text_12 .et_pb_text_inner > p:nth-of-type(2)','[data-ktk-operator-details]'],
  'how-to-join':['.et_pb_text_1 .et_pb_text_inner','.et_pb_blurb_2 .et_pb_module_header > span','.et_pb_cta_0 .et_pb_promo_description > [data-ktk-offer-copy]'],
  contact:['[data-ktk-operator-details]'],
  'krakow-hen-do':[...Array.from({length:7},(_,i)=>'.et_pb_text_'+i+' .et_pb_text_inner'),'.et_pb_heading_3 h2'],
  'krakow-nightlife':Array.from({length:8},(_,i)=>'.et_pb_text_'+i+' > .et_pb_text_inner'),
  'krakow-stag-do':[
    ...Array.from({length:16},(_,i)=>i).filter(i=>i!==4).map(i=>'.et_pb_column > .et_pb_text_'+i+' > .et_pb_text_inner'),
    '.et_pb_heading_3 h2','.et_pb_heading_5 h2',
    ...[4,16].flatMap(i=>[1,2].map(j=>'.et_pb_text_'+i+' > .et_pb_text_inner > .et_pb_text_'+j+' > .et_pb_text_inner')),
    '.et_pb_text_17 > .et_pb_text_inner > .et_pb_text_1 > .et_pb_text_inner'
  ],
  faqs:['.et_pb_text_1 .et_pb_text_inner',...Array.from({length:12},(_,i)=>'.et_pb_accordion_item_'+i+' .et_pb_toggle_content'),'.et_pb_text_2 .et_pb_text_inner','.et_pb_text_5 .et_pb_text_inner']
};

// Final local wording and bounded insertions. Earlier technical/editorial
// recipes keep their source witnesses; guards preserve unrelated DOM.
export async function loadNonBlogOwnerCopy() {
  const data=JSON.parse(await readFile(new URL('./non-blog-owner-copy.json',import.meta.url),'utf8'));
  const manifest=JSON.parse(await readFile(new URL('../docs/code-pages/full-migration/manifest.json',import.meta.url),'utf8'));
  const scope=manifest.routes.filter(r=>r.kind!=='blog post'&&r.key!=='blog'&&!r.key.startsWith('archive-'));
  if(data.schemaVersion!==1||!/^\d{4}-\d{2}-\d{2}$/.test(data.reviewedOn||'')||data.pages?.length!==20||scope.length!==20)throw Error('Complete P01-P20 owner-copy scope required');
  const seen=new Set();
  for(const row of data.pages){
    if(!scope.some(r=>r.key===row.key&&r.route===row.route)||seen.has(row.key)||!Array.isArray(row.changes))throw Error('Unique non-blog owner-copy route required');
    seen.add(row.key);
    if(row.legacyTermsHeadings!==undefined&&(row.key!=='terms-and-conditions'||row.legacyTermsHeadings!==true||!row.content?.some(e=>e.id==='P18-C03'&&e.selector==='.et_pb_text_0 .et_pb_text_inner')))throw Error('Explicit Terms-only production heading choice required');
    const texts=new Set();
    for(const change of row.changes){
      if(typeof change.before!=='string'||!change.before||typeof change.after!=='string'||change.before===change.after||!Number.isSafeInteger(change.count)||change.count<1||texts.has(change.before))throw Error('Exact unique owner text and occurrence count required');
      texts.add(change.before);
    }
    const selectors=new Set();
    for(const edit of row.content||[]){
      const allowed=ownerTargets[row.key]||[];
      if(!allowed.includes(edit.selector)||selectors.has(edit.selector)||!['html','remove','after'].includes(edit.mode)||typeof edit.beforeHTML!=='string'||['html','after'].includes(edit.mode)&&typeof edit.html!=='string'||edit.mode==='remove'&&edit.selector!=='[data-ktk-operator-details]'||edit.mode==='after'&&row.key!=='gallery')throw Error('Explicit owner prose target required');
      selectors.add(edit.selector);
    }
    if(row.externalLinks!==undefined&&(!Array.isArray(row.externalLinks)||!['faqs','gallery','meeting-point'].includes(row.key)||new Set(row.externalLinks).size!==row.externalLinks.length))throw Error('Explicit owner external destinations required');
    for(const href of row.externalLinks||[]){
      if(row.key==='meeting-point'){
        if(href!=='https://maps.app.goo.gl/S3kQZC5rdABdpA1G9')throw Error('Existing KTK meeting-map destination required');
        continue;
      }
      if(row.key==='gallery'){
        if(!['https://www.instagram.com/krawlthroughkrakow/','https://www.facebook.com/krawlthroughkrakow','https://www.tiktok.com/@krawlthroughkrakow','https://www.youtube.com/@krawlthroughkrakow'].includes(href))throw Error('Existing KTK social profile required');
        continue;
      }
      const u=new URL(href),fixed=['https://wa.me/48791847981','https://maps.app.goo.gl/S3kQZC5rdABdpA1G9','https://www.facebook.com/krawlthroughkrakow/photos','https://www.instagram.com/krawlthroughkrakow/','https://medium.com/@nightlifetales/best-pub-crawl-krakow-5bd26f85b54c'];
      const profile=u.hostname==='www.google.com'&&u.pathname.startsWith('/maps/place/Krawl+Through+Krakow+-+Pub+crawl/')&&u.pathname.includes('b4d3277c5ab6ea20')||u.hostname==='www.tripadvisor.com'&&u.pathname==='/Attraction_Review-g274772-d2725527-Reviews-Krawl_Through_Krakow_Pub_Crawl-Krakow_Lesser_Poland_Province_Southern_Poland.html'||u.hostname==='www.getyourguide.com'&&u.pathname==='/krakow-l40/krakow-pub-crawl-1h-open-bar-vip-entry-welcome-shots-t443425/';
      if(u.protocol!=='https:'||u.port||u.username||u.password||u.search||u.hash||!fixed.includes(href)&&!profile)throw Error('Reviewed operator destination without tracking required');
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
    if(target.closest('form,nav,details,button,a')||target.querySelector('img,iframe,video,form,input,select,textarea,button,script,style')||(['remove','after'].includes(edit.mode)?target.outerHTML:target.innerHTML)!==edit.beforeHTML)throw Error('Exact inert owner prose source required: '+key+' '+edit.selector);
    if(edit.mode==='remove'){target.remove();continue;}
    const replacement=target.cloneNode(false);replacement.innerHTML=edit.html;
    for(const n of replacement.querySelectorAll('*')){
      const href=n.getAttribute('href')||'';
      const existingGamesPdf=key==='pub-crawl-drinking-games'&&href==='__KTK_HOME_URL__wp-content/uploads/2020/04/Jenga.pdf';
      const termsEmail=key==='terms-and-conditions'&&href==='mailto:pubthroughkrakow@gmail.com';
      const studentEnquiryField=key==='student-trips-poland'&&href==='#et_pb_contact_name_0';
      if(studentEnquiryField){
        const fields=candidate.querySelectorAll('form.et_pb_contact_form input#et_pb_contact_name_0[name="et_pb_contact_name_0"][type="text"]');
        if(fields.length!==1||candidate.querySelectorAll('[id="et_pb_contact_name_0"]').length!==1)throw Error('One existing student enquiry name field required');
      }
      const paragraphStyle=key==='krakow-hen-do'&&n.tagName==='P'&&n.getAttribute('style')==='text-align: justify;'||['terms-and-conditions','tour-service-disclaimer'].includes(key)&&['P','H3','H4'].includes(n.tagName)&&n.getAttribute('style')==='text-align: left;';
      const semanticTags=key==='krakow-nightlife'?['H1','H2','H3']:key==='terms-and-conditions'?['H3','H4']:['krakow-hen-do','krakow-stag-do'].includes(key)?['H3','UL','LI']:[];
      if(!['P','A','STRONG','B','SPAN','EM','I','BR',...semanticTags].includes(n.tagName)||[...n.attributes].some(a=>!(n.tagName==='A'&&['href','target','rel'].includes(a.name)||paragraphStyle&&a.name==='style'))||n.tagName==='A'&&!/^__KTK_HOME_URL__[a-z0-9/#-]+$/.test(href)&&!existingGamesPdf&&!studentEnquiryField&&!termsEmail&&!(revision.externalLinks||[]).includes(href))throw Error('Inert owner prose and reviewed destinations required');
    }
    if(edit.mode==='after')target.insertAdjacentHTML('afterend',replacement.innerHTML);else target.innerHTML=replacement.innerHTML;
    if(['terms-and-conditions','tour-service-disclaimer'].includes(key)&&edit.selector==='.et_pb_text_1 .et_pb_text_inner')for(const sibling of target.parentElement.childNodes)if(sibling.nodeType===Node.TEXT_NODE&&!sibling.textContent.trim())sibling.textContent=sibling.textContent.replace(/[\t ]+(?=\r?$)/gm,'');
  }
  if(revision.legacyTermsHeadings){
    for(const heading of candidate.querySelectorAll('h2[data-ktk-heading-origin="h1"]')){
      const original=document.createElement('h1');for(const a of heading.attributes)original.setAttribute(a.name,a.value);original.append(...heading.childNodes);heading.replaceWith(original);
    }
    const title=candidate.querySelector('.et_pb_text_0 .et_pb_text_inner > p');
    const originalH1s=['ORGANISING A STUDENT TRIP TO KRAKOW?','Follow us!','Contact us:'];
    if(key!=='terms-and-conditions'||!candidate.querySelector('article#post-7885')||JSON.stringify([...candidate.querySelectorAll('h1')].map(n=>n.textContent.trim()))!==JSON.stringify(originalH1s)||!title||title.textContent.trim()!=='TERMS AND CONDITIONS'||candidate.querySelectorAll('.et_pb_text_1 h3').length!==1||candidate.querySelectorAll('.et_pb_text_1 h4').length!==19)throw Error('Exact owner-selected production Terms heading structure required');
    // Keep the captured main marker: the current PHP navigation renderer uses
    // its exact opening as an insertion anchor. The separate owner marker
    // identifies this explicit exception to the normal heading hierarchy.
    if(candidate.getAttribute('data-ktk-semantic-headings')!=='1')throw Error('Captured main runtime anchor required');
    candidate.setAttribute('data-ktk-owner-production-headings','terms-2026-11-30');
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
