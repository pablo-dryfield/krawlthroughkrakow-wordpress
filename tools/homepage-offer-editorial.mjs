import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {loadOfferFacts,offerTemplateValues} from './site-offer-facts.mjs';

export async function buildHomepageOfferStyles(file){
 const source=await readFile(file,'utf8'),css=(await readFile(new URL('./homepage-offer.css',import.meta.url),'utf8')).trim();
 const start='/* BEGIN homepage offer clearance */',end='/* END homepage offer clearance */',shared='/* BEGIN shared content accessibility */',sharedEnd='/* END shared content accessibility */';
 const count=marker=>source.split(marker).length-1;
 if(count(shared)!==1||count(sharedEnd)!==1||source.indexOf(sharedEnd)<source.indexOf(shared)||count(start)!==count(end)||count(start)>1)throw Error('Ambiguous homepage offer stylesheet boundaries');
 let base=source;
 const navigation='/* BEGIN No-JS quick links */\n'+(await readFile(new URL('./nojs-navigation.css',import.meta.url),'utf8')).trim()+'\n/* END No-JS quick links */';
 const compact='/* BEGIN compact menu keyboard focus */\n'+(await readFile(new URL('./compact-menu-focus.css',import.meta.url),'utf8')).trim()+'\n/* END compact menu keyboard focus */';
 const reviewedTails=new Set(['',navigation,compact+'\n\n'+navigation]);
 if(count(start)){
  const first=source.indexOf(start),last=source.indexOf(end);
  if(last<first||last>source.indexOf(shared)||!reviewedTails.has(source.slice(last+end.length,source.indexOf(shared)).trim()))throw Error('Unexpected homepage offer stylesheet order');
  await writeFile(file,source.slice(0,first)+start+'\n'+css+'\n'+end+source.slice(last+end.length));
  return;
 }
 const index=base.includes('/* BEGIN compact menu keyboard focus */')?base.indexOf('/* BEGIN compact menu keyboard focus */'):base.includes('/* BEGIN No-JS quick links */')?base.indexOf('/* BEGIN No-JS quick links */'):base.indexOf(shared);
 if(!reviewedTails.has(base.slice(index,base.indexOf(shared)).trim()))throw Error('Unexpected homepage navigation stylesheet order');
 await writeFile(file,base.slice(0,index).trimEnd()+'\n\n'+start+'\n'+css+'\n'+end+'\n\n'+base.slice(index));
}

export async function loadHomepageOfferRevision(){
 const sourceHtml=await readFile('docs/homepage-parity/production-source-rendered-1920.html','utf8');
 if(createHash('sha256').update(sourceHtml).digest('hex')!=='3c4b3dd94697bcd942e20420aa136f973929412eb772132347f10fc752041d7e')throw Error('Homepage offer review no longer matches original capture');
 const facts=await loadOfferFacts(),values=offerTemplateValues(facts);
 values.venueRangeNoBreak=values.venueRange.replace('-', '\u2011');
 values.venueCountIncludingOpenBar=String(facts.regular.venueCount.minimum+1)+'+';
 let html=await readFile(new URL('./content/homepage-offer.html',import.meta.url),'utf8');
 for(const [key,value] of Object.entries(values))html=html.replaceAll('{{'+key+'}}',value.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll("'",'&#039;'));
 if(/\{\{|\}\}/.test(html))throw Error('Unresolved offer fact');
 return {sourceHtml,html,reviewedOn:facts.regular.price.reviewedOn,version:'2026-11-28.homepage-owner-36',sourceSha256:'3c4b3dd94697bcd942e20420aa136f973929412eb772132347f10fc752041d7e'};
}

export function reviseHomepageOffer(revision){
 if(!revision)return [];
 if(revision.version!=='2026-11-28.homepage-owner-36'||revision.reviewedOn!=='2026-11-27'||revision.sourceSha256!=='3c4b3dd94697bcd942e20420aa136f973929412eb772132347f10fc752041d7e'||typeof revision.sourceHtml!=='string'||!revision.sourceHtml.includes('main-content')||typeof revision.html!=='string')throw Error('Reviewed homepage offer source identity required');
 const source=new DOMParser().parseFromString(revision.sourceHtml,'text/html');
 const templates=new DOMParser().parseFromString(revision.html,'text/html');
 const allowed=new Set(['.et_pb_blurb_3 .et_pb_module_header','.et_pb_blurb_3 .et_pb_blurb_description','.et_pb_blurb_4 .et_pb_blurb_description','.et_pb_blurb_5 .et_pb_blurb_description','.et_pb_blurb_6 .et_pb_module_header','.et_pb_blurb_7 .et_pb_module_header','.et_pb_text_3 .et_pb_text_inner','.et_pb_text_4 .et_pb_text_inner','.et_pb_text_5 .et_pb_text_inner','.et_pb_text_8 .et_pb_text_inner','.et_pb_text_10 .et_pb_text_inner','.et_pb_text_11 .et_pb_text_inner > :is(h2,h3)','.et_pb_text_12 .et_pb_text_inner','.et_pb_text_13 .et_pb_text_inner','.et_pb_text_15 .et_pb_text_inner','.et_pb_text_16 .et_pb_text_inner','.et_pb_blurb_8 .et_pb_module_header','.et_pb_blurb_8 .et_pb_blurb_description','.et_pb_blurb_11 .et_pb_blurb_description','.et_pb_blurb_12 .et_pb_blurb_description','.et_pb_blurb_13 .et_pb_module_header','.et_pb_blurb_13 .et_pb_blurb_description']);
 const pending=[],seen=new Set(),normalize=value=>value.replace(/\s+/g,' ').trim();
 for(const selector of ['.et_pb_text_2 .et_pb_text_inner > :first-child','.et_pb_text_18 .et_pb_text_inner > :is(h2,h3)'])allowed.add(selector);
 const links=new Set(['/about-us/how-to-join/','/meeting-point/','/faqs/','/new-years-eve/','/krakow-nightlife/','/krakow-nightclubs/','/store2/pub-crawl-28/']);
 const nodes=[...templates.querySelectorAll('template')];
 if(nodes.length!==allowed.size||normalize(templates.body.textContent)||[...templates.head.children,...templates.body.children].some(node=>node.tagName!=='TEMPLATE'))throw Error('Complete reviewed homepage offer templates required');
 for(const template of nodes){
  const selector=template.getAttribute('data-target');
  if(!allowed.has(selector)||seen.has(selector)||template.attributes.length!==1)throw Error('Unreviewed or repeated homepage offer target');seen.add(selector);
  for(const node of template.content.querySelectorAll('*')){
   const allowedTag=['P','STRONG','A','SPAN'].includes(node.tagName)||(node.tagName==='BR'&&selector==='.et_pb_text_16 .et_pb_text_inner');
   if(!allowedTag||[...node.attributes].some(attribute=>node.tagName!=='A'||attribute.name!=='href'))throw Error('Unexpected offer markup or attribute');
   if(node.tagName==='A'){
    const url=new URL(node.getAttribute('href'));
    if(url.origin!=='https://krawlthroughkrakow.com'||!links.has(url.pathname)||url.search||(url.hash&&!(url.pathname==='/store2/pub-crawl-28/'&&url.hash==='#book'))||!normalize(node.textContent))throw Error('Unreviewed offer link');
   }
  }
  const original=source.querySelectorAll('#main-content '+selector),current=document.querySelectorAll('#main-content '+selector);
  if(original.length!==1||current.length!==1)throw Error('Homepage offer target missing or ambiguous');
  const target=current[0],html=template.innerHTML.trim(),removeModule=selector==='.et_pb_text_13 .et_pb_text_inner'&&html==='';
  if((!normalize(template.content.textContent)&&!removeModule)||target.closest('.et_pb_section_0')||target.querySelector('img,svg,iframe,script,style,form,input,button,[id],a[name]'))throw Error('Unexpected content inside homepage copy target');
  if(removeModule&&(!target.parentElement.matches('.et_pb_module.et_pb_text.et_pb_text_13')||target.parentElement.children.length!==1||target.parentElement.hasAttribute('id')))throw Error('Unexpected homepage text module removal');
  if(target.innerHTML!==html&&normalize(target.textContent)!==normalize(original[0].textContent))throw Error('Homepage copy changed since source review');
  pending.push({selector,target,html,removeModule});
 }
 for(const {target,html,removeModule} of pending)if(removeModule)target.parentElement.remove();else target.innerHTML=html;
 return pending.map(({selector,removeModule})=>({selector,reviewedOn:revision.reviewedOn,...(removeModule?{action:'remove-text-module'}:{})}));
}

export function removeHomepageLowerSections(revision){
 if(revision?.version!=='2026-11-28.homepage-owner-36'||revision.sourceSha256!=='3c4b3dd94697bcd942e20420aa136f973929412eb772132347f10fc752041d7e'||typeof revision.sourceHtml!=='string')throw Error('Reviewed homepage removal source identity required');
 const original=new DOMParser().parseFromString(revision.sourceHtml,'text/html');
 const modules=[
  ['et_pb_text_22','et_pb_text_23','et_pb_text_24','et_pb_text_25','et_pb_code_0','et_pb_code_1'],
  ['et_pb_text_26','et_pb_text_27'],
  ['et_pb_text_28','et_pb_image_9','et_pb_image_10','et_pb_image_11','et_pb_image_12','et_pb_text_29','et_pb_social_media_follow_0','et_pb_text_30','et_pb_code_2'],
  ['et_pb_text_31','et_pb_button_4_wrapper'],
  ['et_pb_code_3','et_pb_text_32','et_pb_text_33','et_pb_button_5_wrapper'],
 ];
 const frameSources=[[],[],['https://player.vimeo.com/video/892352668?h=df4cdc75d0'],[],['https://www.google.com/maps/d/embed?mid=1_Pv-09EbFJQWehlbyeS1V3xMofKCz-g&ehbc=2E312F']];
 const one=(doc,n)=>{const nodes=doc.querySelectorAll('#main-content .et_pb_section_'+n);if(nodes.length!==1)throw Error('Homepage removal boundary missing or ambiguous');return nodes[0];};
 let pending,destination,photoRow;
 for(const doc of[original,document]){
  const before=one(doc,5),sections=[6,7,8,9,10].map(n=>one(doc,n)),after=one(doc,11);
  if(before.nextElementSibling!==sections[0]||sections.at(-1).nextElementSibling!==after||after.querySelector('.et_pb_text_34')?.textContent.trim()!=='Hungry and Thirsty?')throw Error('Unexpected homepage removal boundary');
  for(let i=0;i<sections.length;i++){
   const section=sections[i],children=[...section.querySelectorAll('.et_pb_module')],frames=[...section.querySelectorAll('iframe')].map(n=>n.getAttribute('src'));
   // The frozen capture includes an identical noscript fallback for each frame.
   const expectedFrames=doc===original?frameSources[i].flatMap(src=>[src,src]):frameSources[i];
   if((i&&sections[i-1].nextElementSibling!==section)||children.length!==modules[i].length||!modules[i].every(name=>section.querySelectorAll('.'+name).length===1)||children.some(n=>!modules[i].some(name=>n.classList.contains(name)))||section.hasAttribute('id')||section.querySelector('form,input,select,textarea,button,script,object,embed,[id],[data-ktk-storefront],.ecwid')||JSON.stringify(frames)!==JSON.stringify(expectedFrames))throw Error('Unexpected content inside homepage removal range');
  }
  const photos=sections[2].querySelectorAll(':scope > .et_pb_row_20'),divider=before.querySelectorAll(':scope > .et_pb_bottom_inside_divider');
  if(photos.length!==1||divider.length!==1||photos[0].querySelectorAll('.et_pb_module').length!==4||photos[0].querySelectorAll('img').length!==(doc===original?8:4)||doc.querySelectorAll('#main-content .et_pb_row_20').length!==1)throw Error('Unexpected homepage photo relocation boundary');
  if(doc===document){pending=sections;destination=before;photoRow=photos[0];}
 }
 // All source, boundary and content checks finish before any node is removed.
 const sizes='(max-width: 767px) 40vw, 20vw';
 for(const image of photoRow.querySelectorAll('img'))image.setAttribute('sizes',sizes);
 destination.insertBefore(photoRow,destination.querySelector(':scope > .et_pb_bottom_inside_divider'));
 for(const section of pending)section.remove();
 return {removed:pending.map((section,i)=>({selector:'.et_pb_section_'+(i+6),action:'remove-section',reviewedOn:'2026-11-28'})),moved:{selector:'.et_pb_row_20',from:'.et_pb_section_8',to:'.et_pb_section_5',images:4,sizes}};
}

export function removeHomepageReserveTab(revision){
 if(revision?.version!=='2026-11-28.homepage-owner-36'||revision.sourceSha256!=='3c4b3dd94697bcd942e20420aa136f973929412eb772132347f10fc752041d7e'||typeof revision.sourceHtml!=='string')throw Error('Reviewed homepage reserve-tab source identity required');
 const original=new DOMParser().parseFromString(revision.sourceHtml,'text/html');let pending;
 for(const doc of[original,document]){
  const nodes=doc.querySelectorAll('#main-content .et_pb_section_1 .et_pb_text_1.et_pb_sticky_module');
  if(nodes.length!==1||nodes[0].querySelector('.et_pb_text_inner')?.textContent.replace(/\s+/g,' ').trim()!=='RESERVE YOUR SPOT'||nodes[0].hasAttribute('id')||nodes[0].querySelector('form,input,select,textarea,button,iframe,script,[id]'))throw Error('Unexpected homepage reserve-tab content');
  if(doc===document)pending=nodes[0];
 }
 pending.remove();
 return {selector:'.et_pb_text_1.et_pb_sticky_module',action:'remove-reserve-tab',reviewedOn:'2026-11-28'};
}
