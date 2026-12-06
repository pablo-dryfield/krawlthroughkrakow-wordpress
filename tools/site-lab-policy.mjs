import {nyeLabClassification,nyeLabTargets} from './nye-lab-policy.mjs';
import galleryFallbacks from '../staging/wp-content/plugins/ktk-storefront/includes/product-content-fallbacks.json' with {type:'json'};
// Published fallback photos only; the retired commerce SDK/API remains blocked.
const reviewedGallerySlugs=['bubble-football-43'];
const reviewedGalleryImages=new Map(reviewedGallerySlugs.map(slug=>['/store2/'+slug+'/',new Set((galleryFallbacks[slug]?.gallery||[]).filter(url=>typeof url==='string'&&/^https:\/\/d2j6dbq0eux0bg\.cloudfront\.net\/images\/100323031\/products\/[0-9]+\/[0-9]+\.(?:jpg|jpeg|png|webp)$/.test(url)))]));
const ORIGIN='https://krawlthroughkrakow.com';
const PRIVATE=/^\/(?:staging(?:\/|$)|wp-(?:admin|json|login)|(?:store2|store)\/(?:cart|checkout|orders?|order-confirmation|payment|account|api)(?:\/|$))/i;
export const FORM_TOKEN_KEYS=Object.freeze(['contact','krakow-hen-do','krakow-stag-do','post-welcome-to-alcohol','pub-crawl-jobs','stagshens','student-trips-poland']);
/** Use the maintained discovery inventory, never an arbitrary URL or private route. */
export function publicLabPaths(inventory){
 if(inventory?.version!==1||!Array.isArray(inventory.routes)||inventory.routes.length!==inventory.routeCount)throw Error('Complete maintained public inventory required');
 const paths=new Set();
 for(const r of inventory.routes){
  if(r.baselineHTML?.status!==200)continue;
  const u=new URL(r.baselineHTML.finalURL);
  if(u.origin!==ORIGIN||u.username||u.password||u.search||u.hash||PRIVATE.test(u.pathname)||!/^\/(?:[a-z0-9-]+\/)*$/.test(u.pathname))throw Error('Unsafe inventory destination');
  paths.add(u.pathname);
 }
 if(!paths.has('/')||!paths.has('/store2/')||!paths.has('/store2/pub-crawl-28/')||!paths.has('/store2/nye-pub-crawl-32/'))throw Error('Expected core public routes required');
 return paths;
}
export function createSiteLabPolicy(inventory,environment,path){
 const home=nyeLabTargets(environment).home,paths=publicLabPaths(inventory);
 if(typeof path!=='string'||!paths.has(path))throw Error('Exact public final inventory path required');
 const page=home+path.slice(1),documents=new Set([home,page]);
 function classify(raw,method,type,target){
  if(!documents.has(target))throw Error('Selected public document required');
  if(!['GET','HEAD'].includes(method))return 'blocked-write';
  let u;try{u=new URL(raw)}catch{return 'blocked-unknown'}
  if(u.username||u.password||!['https:','data:'].includes(u.protocol))return 'blocked-unknown';
  if(type==='document')return raw===target?'allowed-document':'blocked-document';
  // The approved NYE staging alias is a read on this exact product only.
  // Keep the older Pub Crawl classification and every collection/write block.
  if(u.origin===ORIGIN&&u.pathname==='/staging/store2/nye-pub-crawl-32/data.json'){
   return environment==='staging'&&path==='/store2/nye-pub-crawl-32/'&&target===page
    &&raw==='https://krawlthroughkrakow.com/staging/store2/nye-pub-crawl-32/data.json'
    &&['fetch','xhr'].includes(type)?'allowed-readonly-api':'blocked-dynamic';
  }
  // Only the reviewed public staging JSON alias in its own product document.
  // Reject neighboring paths/queries and retain the global write block above.
  if(u.origin===ORIGIN&&u.pathname==='/staging/store2/pub-crawl-28/data.json'){
   return environment==='staging'&&path==='/store2/pub-crawl-28/'&&target===page&&!u.search
    &&['fetch','xhr'].includes(type)?'allowed-readonly-api':'blocked-dynamic';
  }
  // Only the existing seven form-token reads, never a submission or other action.
  if(u.origin===ORIGIN&&u.pathname===new URL(home).pathname+'wp-admin/admin-ajax.php'&&['fetch','xhr'].includes(type)){
   const keys=[...u.searchParams.keys()].sort();
   return method==='GET'&&JSON.stringify(keys)===JSON.stringify(['action','form_index','route_key'])&&u.searchParams.get('action')==='ktk_pages_form_token'&&u.searchParams.get('form_index')==='0'&&FORM_TOKEN_KEYS.includes(u.searchParams.get('route_key'))?'allowed-form-token-read':'blocked-dynamic';
  }
  if(u.origin===ORIGIN&&/^\/(?:staging\/)?wp-json\/ktk-storefront\/v1\//.test(u.pathname)
    &&(u.search||!u.pathname.startsWith(new URL(home).pathname+'wp-json/')))return 'blocked-dynamic';
  if(type==='image'&&reviewedGalleryImages.get(path)?.has(u.href))return 'allowed-reviewed-gallery-image';
  return nyeLabClassification(raw,method,type,home);
 }
 return Object.freeze({environment,path,home,page,classify});
}
const median=values=>[...values].sort((a,b)=>a-b)[1];
export function assessSiteLab(rows){
 if(rows.length!==12||rows.some(r=>!['home','page'].includes(r.route)||!['mobile','desktop'].includes(r.device)))throw Error('Exactly twelve declared rows required');
 const medians={},checks=[];
 for(const device of['mobile','desktop']){
  for(const route of['home','page']){
   const selected=rows.filter(r=>r.device===device&&r.route===route);
   if(selected.length!==3||![1,2,3].every(run=>selected.filter(r=>r.run===run).length===1))throw Error('Three unique runs required per route and device');
   medians[device+'-'+route]=Object.fromEntries(['score','LCP','FCP','TBT','CLS','bytes','benchmark'].map(k=>{if(selected.some(r=>!Number.isFinite(r[k])||r[k]<0))throw Error('Finite nonnegative metric required');return[k,median(selected.map(r=>r[k]))]}));
  }
  const h=medians[device+'-home'],p=medians[device+'-page'];
  checks.push({device,metric:'LCP',pass:p.LCP<=h.LCP+Math.max(200,h.LCP*.1)},{device,metric:'TBT',pass:p.TBT<=h.TBT+50},{device,metric:'CLS',pass:p.CLS<=.1},{device,metric:'score',pass:p.score>=h.score-3});
 }
 const p=medians['mobile-page'];
 return {passed:checks.every(r=>r.pass),medians,checks,absoluteMobileAims:{LCP:p.LCP<=2500,TBT:p.TBT<=200,CLS:p.CLS<=.1,score:p.score>=95},scope:'Three interleaved first-visit samples per page/device, same-runner homepage control. All samples and absolute gaps retained. Route acceptance separately requires source, layout, function and SEO evidence; no field, ranking, conversion or universal score claim.'};
}
