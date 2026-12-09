/** Read-only public-route comparison. No consent grants, submissions, orders or collection. */
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve,join,dirname} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {createSiteLabPolicy,assessSiteLab} from './site-lab-policy.mjs';
import {staticAssetFailure,publicAssetBodyMarkers} from './site-asset-diagnostics.mjs';
import {installWorkerNetworkGuard,classifyGoogleWorkerRead} from './site-worker-network-guard.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),options={};
const args=process.argv.slice(2);
for(let i=0;i<args.length;i+=2){
 const key=args[i],value=args[i+1];
 if(!['--dependencies','--chrome','--output','--environment','--path'].includes(key)||!value||Object.hasOwn(options,key))throw Error('Explicit dependencies, Chrome, new output, environment and inventory path required');
 options[key]=['--environment','--path'].includes(key)?value:resolve(value);
}
if(!['--dependencies','--chrome','--output','--environment','--path'].every(k=>options[k]))throw Error('All five arguments required');
const inventory=JSON.parse(await readFile(join(root,'docs/seo/site-speed-seo-2026-12-04/progress.json')));
const policy=createSiteLabPolicy(inventory,options['--environment'],options['--path']);
const E=options['--output'];await mkdir(E);await mkdir(join(E,'labs'));
const {default:lighthouse}=await import(pathToFileURL(join(options['--dependencies'],'node_modules/lighthouse/core/index.js')));
const {default:puppeteer}=await import(pathToFileURL(join(options['--dependencies'],'node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js')));
const versions=Object.fromEntries(await Promise.all(['lighthouse','puppeteer-core'].map(async name=>[name,JSON.parse(await readFile(join(options['--dependencies'],'node_modules',name,'package.json'))).version])));
if(versions.lighthouse!=='13.6.0'||versions['puppeteer-core']!=='25.19.0')throw Error('Exact reviewed lab versions required');
const sourceCommit=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
const sourceDirty=!!execFileSync('git',['status','--porcelain'],{cwd:root,encoding:'utf8'}).trim();
const plan=[{device:'mobile',run:1,route:'page'}];
const rows=[],errors=[],sha=b=>createHash('sha256').update(b).digest('hex');
const productClient=JSON.parse(await readFile(join(root,'staging/wp-content/plugins/ktk-storefront/assets/product-client.json')));
if(productClient.version!==1||!productClient.files[productClient.entry])throw Error('Current product client manifest required');
const scope='One read-only native Lighthouse diagnosis, not timing acceptance. Owned browser page and worker traffic filtered; actual full Google library and optional installed product module bodies observed. Native first visits to one inventory-selected public page and homepage control. Three interleaved fresh-browser pairs per device, exact Lighthouse simulated throttling. Public static/config/product and seven existing token GETs only; no consent acceptance, collection, real message, cart mutation, order or account write. Every raw sample/failure retained. Lab timing only.';
for(const[name,u]of [['alias','https://krawlthroughkrakow.com/store2/nye-pub-crawl-32/data.json'],['rest','https://krawlthroughkrakow.com/wp-json/ktk-storefront/v1/products/nye-pub-crawl-32']]){try{const r=await fetch(u,{method:'GET',redirect:'error',headers:{'User-Agent':'KTK bounded read-only public data diagnosis/1','Accept':'application/json'},signal:AbortSignal.timeout(20000)}),bytes=Buffer.from(await r.arrayBuffer()),out={url:u,status:r.status,bytes:bytes.length,sha256:sha(bytes),headers:{ray:r.headers.get('cf-ray'),type:r.headers.get('content-type'),cache:r.headers.get('cf-cache-status')}};if(r.status>=400&&bytes.length<4096)out.publicErrorBody=bytes.toString('utf8');await writeFile(join(E,name+'-GET-DIAGNOSIS.json'),JSON.stringify(out,null,2));console.log(JSON.stringify({plainRead:out}));}catch(e){await writeFile(join(E,name+'-GET-DIAGNOSIS.json'),JSON.stringify({error:String(e)}));}}
process.exit(0);
await writeFile(join(E,'STARTED.json'),JSON.stringify({scope,sourceCommit,sourceDirty,versions,environment:policy.environment,path:policy.path,plan,at:new Date().toISOString()},null,2));
for(const p of plan){
 const target=policy[p.route],key=`${policy.environment}-${p.route}-${p.device}-${p.run}`,prefix=join(E,'labs',key);
 let workerGuard,currentRow;const requests=[],browser=await puppeteer.launch({executablePath:options['--chrome'],headless:true,args:['--disable-extensions','--no-first-run','--disable-background-networking']});
 try{
  workerGuard=await installWorkerNetworkGuard(browser,{classify:(url,method,type,targetType)=>{const exact=classifyGoogleWorkerRead(url,method);return targetType==='service_worker'&&exact.startsWith('allowed')?exact:policy.classify(url,method,type.toLowerCase(),target);}});
  const page=await browser.newPage(),sdkResponses=[],sdkBodyProofs=[],entryBodyProofs=[],publicResponseHeaders=[],runtimeErrors=[],assetFailures=[],pendingAssetResponses=[];let documentPromise,documentHeaders;
  await page.setExtraHTTPHeaders({'Sec-CH-UA-Mobile':p.device==='mobile'?'?1':'?0'});
  page.on('pageerror',e=>runtimeErrors.push(String(e)));
  page.on('response',r=>{
   if(r.url()===target&&r.request().isNavigationRequest()&&r.status()===200){documentPromise=r.text();documentHeaders=r.headers();}
   const u=new URL(r.url());if(r.request().resourceType()==='script'&&((u.origin==='https://krawlthroughkrakow.com'&&u.pathname==='/9z78/')||(u.hostname==='www.googletagmanager.com'&&u.pathname==='/gtag/js')))sdkResponses.push({status:r.status(),origin:u.origin,path:u.pathname});
   // Redirect bodies are intentionally unavailable in Puppeteer. Keep their
   // status above, and require the complete final SDK response body below.
   if((r.status()<300||r.status()>=400)&&r.request().resourceType()==='script'&&((u.origin==='https://krawlthroughkrakow.com'&&u.pathname==='/9z78/')||(u.hostname==='www.googletagmanager.com'&&u.pathname==='/gtag/js'))){pendingAssetResponses.push((async()=>{try{const bytes=await r.buffer();sdkBodyProofs.push({status:r.status(),origin:u.origin,path:u.pathname,bytes:bytes.length,sha256:sha(bytes)});}catch{runtimeErrors.push('Google SDK response body unavailable');}})());}
   if(r.url()===target+'data.json')pendingAssetResponses.push((async()=>{const h=r.request().headers(),out={status:r.status(),request:{origin:h.origin??null,referer:(h.referer??'').split('?')[0],fetchSite:h['sec-fetch-site']??null,fetchMode:h['sec-fetch-mode']??null,fetchDest:h['sec-fetch-dest']??null,userAgent:h['user-agent'],mobile:h['sec-ch-ua-mobile'],cookiePresent:!!h.cookie,authorizationPresent:!!h.authorization,wpNoncePresent:!!h['x-wp-nonce']},headers:{cache:r.headers()['cf-cache-status'],ray:r.headers()['cf-ray'],type:r.headers()['content-type']}};if(r.status()<300||r.status()>=400){try{const bytes=await r.buffer();out.bytes=bytes.length;out.sha256=sha(bytes);if(r.status()>=400&&bytes.length<4096)out.publicErrorBody=bytes.toString('utf8');}catch(e){out.bodyError=String(e)}}await writeFile(join(E,'DATA-JSON-DIAGNOSIS.json'),JSON.stringify(out,null,2));console.log(JSON.stringify({dataDiagnosis:out}));})());
   const resourceType=r.request().resourceType();
   const publicStatic=(r.url()===target||u.pathname.startsWith('/staging/wp-content/'))&&['document','stylesheet','font','image'].includes(resourceType);
   const publicMetadata=p.route==='page'&&r.url()===target+'data.json'&&['fetch','xhr'].includes(resourceType);
   if(u.origin==='https://krawlthroughkrakow.com'&&(publicStatic||publicMetadata)){
    const fields=['content-type','content-encoding','content-length','cache-control','cf-cache-status','age','cf-ray','server-timing','vary'];
    publicResponseHeaders.push({path:u.pathname,type:resourceType,status:r.status(),headers:Object.fromEntries(Object.entries(r.headers()).filter(([name])=>fields.includes(name)))});
   }
   if(policy.environment==='staging'&&u.origin==='https://krawlthroughkrakow.com'&&/^\/staging\/wp-content\/plugins\/ktk-storefront\/assets\/storefront-(?:product|booking)-[a-f0-9]{16}\.js$/.test(u.pathname)){pendingAssetResponses.push((async()=>{try{const bytes=await r.buffer();entryBodyProofs.push({status:r.status(),file:u.pathname.split('/').pop(),bytes:bytes.length,sha256:sha(bytes)});}catch{runtimeErrors.push('Product module response body unavailable');}})());}
   const failure=staticAssetFailure(r.url(),r.request().resourceType(),r.status(),r.headers(),r.request().headers());
   if(failure)pendingAssetResponses.push((async()=>{try{const bytes=await r.buffer();failure.bodyBytes=bytes.length;failure.bodySHA256=sha(bytes);failure.markers=publicAssetBodyMarkers(bytes.subarray(0,65536).toString('utf8'));}catch{failure.bodyUnavailable=true;}assetFailures.push(failure);})());
  });
  await page.setRequestInterception(true);page.on('request',r=>{
   if(r.isInterceptResolutionHandled())return;
   let outcome;try{outcome=policy.classify(r.url(),r.method(),r.resourceType(),target)}catch(error){outcome='blocked-policy-error';runtimeErrors.push(String(error))}
   const u=new URL(r.url());requests.push({url:outcome.startsWith('allowed')?(u.protocol==='data:'?'data:[embedded]':r.url()):u.origin+u.pathname,method:r.method(),type:r.resourceType(),outcome});
   (outcome.startsWith('allowed')?r.continue():r.abort('blockedbyclient')).catch(()=>{});
  });
  const settings={logLevel:'error',onlyCategories:['performance'],output:'json',maxWaitForLoad:45000,formFactor:p.device,throttlingMethod:'simulate'};
  if(p.device==='desktop')Object.assign(settings,{emulatedUserAgent:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36',screenEmulation:{mobile:false,width:1350,height:940,deviceScaleFactor:1,disabled:false},throttling:{rttMs:40,throughputKbps:10240,cpuSlowdownMultiplier:1,requestLatencyMs:0,downloadThroughputKbps:0,uploadThroughputKbps:0}});
  const result=await lighthouse(target,settings,undefined,page);
  if(!result)throw Error('No Lighthouse report');
  // Retain raw failures before applying any positive-render or SDK checks.
  const l=result.lhr;await writeFile(prefix+'.json',JSON.stringify(l));
  if(result.artifacts?.Trace)await writeFile(prefix+'-trace.json',JSON.stringify(result.artifacts.Trace));
  if(result.artifacts?.ImageElements)await writeFile(prefix+'-images.json',JSON.stringify(result.artifacts.ImageElements));
  const body=await documentPromise;if(typeof body==='string')await writeFile(prefix+'-document.html',body);
  // Lighthouse's full-page screenshot temporarily resizes and restores the
  // viewport, which can reselect/redecode picture sources after the timed trace.
  // Preserve that immediate state, then verify the restored view independently.
  // This wait never alters or extends the already collected Lighthouse metrics.
  const imageRestoration=await page.evaluate(async()=>{
   const visible=()=>[...document.images].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.top<innerHeight&&r.bottom>0&&getComputedStyle(e).visibility!=='hidden'});
   const snapshot=()=>visible().map(e=>({src:e.currentSrc||e.src,complete:e.complete,width:e.naturalWidth}));
   const before=snapshot(),start=performance.now();
   if(before.some(i=>!i.complete||!i.width))await Promise.race([Promise.allSettled(visible().map(e=>e.decode())),new Promise(r=>setTimeout(r,8000))]);
   return {before,after:snapshot(),waitMs:performance.now()-start,viewport:{width:innerWidth,height:innerHeight,dpr:devicePixelRatio},scope:'Post-audit restored viewport validation only; not part of the measured page-load window.'};
  });
  const facts=await page.evaluate(()=>{
   const main=document.querySelector('#ktk-storefront-root main,main,#main-content'),schemas=[...document.querySelectorAll('script[type="application/ld+json"]')];
   return {title:document.title,descriptions:[...document.querySelectorAll('meta[name="description"]')].map(e=>e.content),canonicals:[...document.querySelectorAll('link[rel="canonical"]')].map(e=>e.href),robots:[...document.querySelectorAll('meta[name="robots"],meta[name="googlebot"]')].map(e=>e.content),headings:[...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(e=>({tag:e.tagName,text:e.textContent.trim()})),schemaJSONValid:schemas.every(e=>{try{JSON.parse(e.textContent);return true}catch{return false}}),forms:document.forms.length,mainTextLength:main?.innerText.trim().length??0,visibleMain:!!main&&!!main.getClientRects().length,storefront:!!document.getElementById('ktk-storefront-root'),storefrontError:!!document.querySelector('#ktk-storefront-root .ktk-error'),cards:document.querySelectorAll('#ktk-storefront-root .ktk-product-card').length,earlyCatalogueFont:!!document.getElementById('ktk-catalog-oswald-preload'),sdkInitialized:typeof window.google_tag_manager==='object',aboveFoldImages:[...document.images].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.top<innerHeight&&r.bottom>0&&getComputedStyle(e).visibility!=='hidden'}).map(e=>({src:e.currentSrc||e.src,complete:e.complete,width:e.naturalWidth,alt:e.getAttribute('alt')}))};
  });
  await Promise.all(pendingAssetResponses);
  const unknown=requests.filter(r=>r.outcome==='blocked-unknown'&&['script','stylesheet','font','image'].includes(r.type));
  const forwardedWrites=requests.filter(r=>r.outcome.startsWith('allowed')&&!['GET','HEAD'].includes(r.method)).length;
  const requiredModule=policy.environment==='staging'&&p.route==='page'&&typeof body==='string'&&body.includes('id="ktk-storefront-product-bootstrap"');
  const expectedInstalledEntry=!requiredModule||(body.includes('/'+productClient.entry+'"')&&entryBodyProofs.some(r=>r.file===productClient.entry)&&entryBodyProofs.every(r=>r.status===200&&productClient.files[r.file]?.sha256===r.sha256&&productClient.files[r.file]?.bytes===r.bytes));
  const validity={nativeDocument:typeof body==='string'&&body.includes('id="ktk-consent-bootstrap"')&&l.finalUrl===target&&!l.runtimeError,visibleCompleteContent:facts.visibleMain&&facts.mainTextLength>100&&facts.headings.some(h=>h.tag==='H1')&&!facts.storefrontError,googleSDK:sdkResponses.some(r=>r.status===200)&&facts.sdkInitialized&&sdkBodyProofs.some(r=>r.status===200&&r.bytes>100000)&&l.audits['network-requests'].details.items.filter(r=>(new URL(r.url).pathname==='/9z78/'||new URL(r.url).hostname==='www.googletagmanager.com')&&r.resourceSize>100000).length===1,expectedInstalledEntry,requiredDependencies:unknown.length===0&&assetFailures.length===0,aboveFoldImages:facts.aboveFoldImages.every(i=>i.complete&&i.width>0),noRuntimeError:runtimeErrors.length===0,noForwardedWrites:forwardedWrites===0,allWorkerTrafficFiltered:workerGuard.errors.length===0&&workerGuard.requests.every(r=>!r.continued||['GET','HEAD'].includes(r.method)),requiredWorkerDependencies:workerGuard.requests.every(r=>r.method!=='GET'||r.outcome!=='blocked-unknown')};
  const a=l.audits,row={...p,key,target,at:l.fetchTime,lighthouse:l.lighthouseVersion,chrome:await browser.version(),score:l.categories.performance.score*100,LCP:a['largest-contentful-paint'].numericValue,FCP:a['first-contentful-paint'].numericValue,TBT:a['total-blocking-time'].numericValue,CLS:a['cumulative-layout-shift'].numericValue,bytes:a['total-byte-weight'].numericValue,benchmark:l.environment.benchmarkIndex,cache:documentHeaders?.['cf-cache-status']??null,documentSHA256:typeof body==='string'?sha(body):null,settings:l.configSettings,forwardedWrites,sdkResponses,googleSDKPresent:facts.sdkInitialized,unknownDependencies:unknown,validity,facts,imageRestoration,runtimeErrors};
  currentRow=row;row.sdkBodyProofs=sdkBodyProofs;row.entryBodyProofs=entryBodyProofs;row.publicResponseHeaders=publicResponseHeaders;row.workerNetwork={requests:workerGuard.requests,errors:workerGuard.errors,targets:workerGuard.targets};row.assetFailures=assetFailures;
  rows.push(row);await writeFile(prefix+'-summary.json',JSON.stringify(row,null,2));
  for(const [check,pass]of Object.entries(validity))if(!pass)errors.push({key,check});
  console.log(JSON.stringify({key,score:row.score,LCP:row.LCP,TBT:row.TBT,CLS:row.CLS,cache:row.cache,benchmark:row.benchmark,validity}));
 }catch(error){errors.push({key,error:String(error)});console.log(JSON.stringify({key,error:String(error)}))}
 finally{if(workerGuard)await workerGuard.closeBrowser();else await browser.close();if(workerGuard?.errors.length)errors.push({key,workerGuardErrors:workerGuard.errors});if(currentRow&&workerGuard)currentRow.workerNetwork={requests:workerGuard.requests,targets:workerGuard.targets,errors:workerGuard.errors};await writeFile(prefix+'-requests.json',JSON.stringify(requests,null,2));await writeFile(join(E,'PROGRESS.json'),JSON.stringify({scope,sourceCommit,sourceDirty,versions,rows,errors},null,2));}
}
const complete=rows.length===plan.length,assessment=null;
await writeFile(join(E,'CURRENT-LABS.json'),JSON.stringify({complete,executionPassed:complete&&!errors.length,scope,sourceCommit,sourceDirty,versions,environment:policy.environment,path:policy.path,rows,errors,assessment},null,2));
console.log(JSON.stringify({complete,executionPassed:complete&&!errors.length,assessment,errors}));
if(!complete||errors.length)process.exitCode=1;
// One diagnostic visit only; this is not route timing acceptance.
