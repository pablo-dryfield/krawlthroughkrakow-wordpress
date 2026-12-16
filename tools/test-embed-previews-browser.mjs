import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import path from 'node:path';

const folder=process.argv[2];if(!folder)throw Error('Fresh evidence directory required');
await mkdir(folder,{recursive:true});
try{await readFile(path.join(folder,'report.json'));throw Error('Preserve previous observations');}catch(e){if(e.code!=='ENOENT')throw e;}
const root=path.resolve('staging/wp-content/mu-plugins'),asset=path.join(root,'ktk-code-pages-assets');
const core=await readFile(path.join(root,'ktk-consent-assets/consent.js'),'utf8'),ui=await readFile(path.join(root,'ktk-consent-assets/consent-ui.js'),'utf8'),notice=await readFile(path.join(root,'ktk-consent-assets/notice.html'),'utf8');
const config={policy:42008139,policyUpdated:1765027191,path:'/staging/',noticeHash:createHash('sha256').update(notice).digest('hex')};
const require=createRequire(import.meta.url),{chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const frontend=createRequire(path.resolve('staging/wp-content/plugins/ktk-storefront/frontend/package.json')),axe=await readFile(frontend.resolve('axe-core/axe.min.js'),'utf8');
const routes=['/about-us/','/contact/','/faqs/','/about-us/how-to-join/','/krakow-stag-do/','/meeting-point/','/new-years-eve/','/2020-krakow-nightlife-guide/','/new-years-eve-in-krakow/','/welcome-to-alcohol/','/pub-crawl-jobs/','/testimonials/','/tour-service-disclaimer/'];
const manifest=JSON.parse(await readFile('docs/code-pages/full-migration/manifest.json','utf8'));
const wantedKeys=['about-us','contact','faqs','how-to-join','krakow-stag-do','meeting-point','new-years-eve','post-2020-krakow-nightlife-guide','post-new-years-eve-in-krakow','post-welcome-to-alcohol','pub-crawl-jobs','testimonials','tour-service-disclaimer'];
const actualRoutes=wantedKeys.map(key=>{const r=manifest.routes.find(r=>r.key===key);if(!r)throw Error(key);return r.route;});
const report={checkedAtUTC:new Date().toISOString(),scope:'Actual local PHP renderer and unchanged first-party consent; HTTPS browser context with all provider responses simulated and every non-GET/HEAD refused. This does not claim actual provider playback.',checks:[],providerRequests:[],errors:[],screenshots:[],axe:[]};
report.sourceHashes={};for(const file of ['staging/wp-content/mu-plugins/ktk-code-pages.php','tools/preview-code-pages.php',...['embed-previews.js','embed-previews.css','runtime.js','runtime.css'].map(n=>'staging/wp-content/mu-plugins/ktk-code-pages-assets/'+n),...['consent.js','consent-ui.js','notice.html'].map(n=>'staging/wp-content/mu-plugins/ktk-consent-assets/'+n)])report.sourceHashes[file]=createHash('sha256').update(await readFile(file)).digest('hex');
const check=(name,pass,details)=>{report.checks.push({name,pass:!!pass,details});if(!pass)console.error('FAIL '+name,JSON.stringify(details));};
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu']});
const documents=new Map();
async function setup({width=390,enhance=true,storageBlocked=false,gpc=false}={}){
 const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',serviceWorkers:'block'}),calls=[];
 if(storageBlocked)await context.addInitScript(()=>Object.defineProperty(Document.prototype,'cookie',{configurable:true,get(){return '';},set(){}}));
 if(gpc)await context.addInitScript(()=>Object.defineProperty(Navigator.prototype,'globalPrivacyControl',{get:()=>true}));
 await context.route('**/*',async r=>{
  const q=r.request(),url=new URL(q.url());
  if(!['GET','HEAD'].includes(q.method())){calls.push({kind:'write-refused',url:q.url(),method:q.method()});return r.abort();}
  if(url.origin!=='https://krawlthroughkrakow.com'){calls.push({kind:'provider',url:q.url()});return r.fulfill({status:200,contentType:url.pathname.endsWith('.js')?'application/javascript':'text/html',body:url.pathname.endsWith('.js')?'/* External helper simulated; no collection. */':'<!doctype html><title>Isolated provider response</title><p>Provider response simulated; no collection.</p>'});}
  if(url.pathname.startsWith('/ktk-code-pages-assets/')||url.pathname.startsWith('/ktk-homepage-assets/')){
   const response=await fetch('http://127.0.0.1:5185'+url.pathname+url.search);return r.fulfill({status:response.status,headers:{'content-type':response.headers.get('content-type')||'application/octet-stream'},body:Buffer.from(await response.arrayBuffer())});
  }
  if(url.pathname.startsWith('/staging/wp-content/mu-plugins/')){
   const relative=url.pathname.slice('/staging/wp-content/mu-plugins/'.length);
   if(relative.split('/').some(part=>['..','.',''].includes(part)))return r.abort();
   try{const body=await readFile(path.join(root,relative)),ext=path.extname(relative);return r.fulfill({status:200,contentType:ext==='.js'?'application/javascript':ext==='.css'?'text/css':'application/octet-stream',body});}catch{return r.abort();}
  }
  if(url.pathname.startsWith('/staging/')){
   if(/^\/staging\/(?:wp-admin|wp-json|wp-content)\//.test(url.pathname))return r.abort();
   const key=url.pathname+url.search;
   if(!documents.has(key)){const response=await fetch('http://127.0.0.1:5185/'+url.pathname.slice('/staging/'.length)+url.search);documents.set(key,{status:response.status,html:await response.text()});}
   const response=documents.get(key);let html=response.html;
   if(!enhance)html=html.replace(/<style id="ktk-embed-preview-styles">[\s\S]*?<\/style><script id="ktk-embed-preview-script"[^>]*><\/script>/,'');
   html=html.replace('</head>','<script>window.KTK_CONSENT_CONFIG='+JSON.stringify(config)+'</script><script>'+core+'</script></head>');
   html=html.replace('</body>',notice+'<script>'+ui+'</script></body>');
   return r.fulfill({status:response.status,contentType:'text/html',body:html});
  }
  calls.push({kind:'unrelated-refused',url:q.url()});return r.abort();
 });
 context.setDefaultTimeout(12000);const page=await context.newPage();page.on('pageerror',e=>report.errors.push({url:page.url(),message:e.message,stack:e.stack}));
 return {context,page,calls};
}
async function facts(page){return page.evaluate(()=>{
 const frames=[...document.querySelectorAll('#main-content iframe[data-ktk-map-src],#main-content iframe[data-ktk-embed-src]')],box=n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height];};
 const clone=document.querySelector('#main-content').cloneNode(true);clone.querySelectorAll('[data-ktk-embed-notice],[data-ktk-embed-preview]').forEach(n=>n.remove());clone.querySelectorAll('.ktk-embed-preview-container').forEach(n=>n.classList.remove('ktk-embed-preview-container'));
 return {frames:frames.map(f=>({box:box(f),heightAttribute:f.getAttribute('height'),src:f.getAttribute('src'),original:f.dataset.ktkEmbedSrc||f.dataset.ktkMapSrc})),layers:[...document.querySelectorAll('[data-ktk-embed-preview]')].map(n=>({box:box(n),hidden:n.hidden,type:n.dataset.ktkEmbedPreview,compact:n.classList.contains('ktk-embed-preview-compact'),overflow:n.scrollHeight-n.clientHeight,label:n.querySelector('button').innerText})),main:clone.outerHTML,p:window.KTKConsent.getPreferences(),forms:[...document.querySelectorAll('form')].map(n=>n.outerHTML),heading:[...document.querySelectorAll('h1,h2,h3')].map(n=>n.textContent),overflow:document.documentElement.scrollWidth>innerWidth};
});}
try{
 for(const [index,route]of actualRoutes.entries()){
  const key=wantedKeys[index],b=await setup({enhance:false}),a=await setup();
  try{
   const url='https://krawlthroughkrakow.com/staging'+route;
   await b.page.goto(url,{waitUntil:'load'});await a.page.goto(url,{waitUntil:'load'});
   await Promise.all([b.page.evaluate(()=>document.fonts.ready),a.page.evaluate(()=>document.fonts.ready)]);
   const before=await facts(b.page),after=await facts(a.page);
   const activeFrames=after.frames.filter(f=>f.heightAttribute!=='0');
   check(key+' complete visible embed controls; zero-height native alternatives retained',after.layers.length===activeFrames.length&&after.frames.length>0,{frames:after.frames.length,layers:after.layers.length});
   check(key+' denied prevents all provider requests',a.calls.filter(c=>c.kind==='provider').length===0,a.calls);
   check(key+' original content and complete forms retained',before.main===after.main&&JSON.stringify(before.forms)===JSON.stringify(after.forms));
   check(key+' exact original iframe geometry',JSON.stringify(before.frames.map(f=>f.box))===JSON.stringify(after.frames.map(f=>f.box)),{before:before.frames.map(f=>f.box),after:after.frames.map(f=>f.box)});
   check(key+' previews fill visible frames; hidden Contact slot uses compact native fallback',after.layers.every((n,i)=>n.compact?n.box[2]>100&&n.box[3]>=160:n.box.every((v,j)=>Math.abs(v-activeFrames[i].box[j])<1.1)),after.layers);
   check(key+' readable previews without horizontal overflow',!after.overflow&&after.layers.every(n=>n.overflow<=1),after.layers);
   const buttons=a.page.locator('.ktk-embed-enable');await buttons.first().click();
   await a.page.waitForFunction(()=>window.KTKConsent.getPreferences().purposes[3]===true);
   const enabled=await facts(a.page);
   check(key+' one trusted click grants only Experience',JSON.stringify(enabled.p.purposes)===JSON.stringify({1:true,3:true,4:false,5:false}),enabled.p);
   check(key+' all page embeds enabled',enabled.layers.every(n=>n.hidden)&&enabled.frames.every(f=>f.src!=='about:blank'),enabled.frames);
   if(after.layers[0]?.type==='youtube')check(key+' clicked video requests autoplay',new URL(enabled.frames[0].src).searchParams.get('autoplay')==='1');
   check(key+' other videos never gain autoplay',enabled.frames.slice(1).every(f=>!f.src.includes('autoplay=1')),enabled.frames);
   const nextRoute=key==='new-years-eve'?'/about-us/how-to-join/':'/new-years-eve/';
   await a.page.goto('https://krawlthroughkrakow.com/staging'+nextRoute,{waitUntil:'load'});
   const remembered=await facts(a.page);
   check(key+' saved consent works on another page',remembered.p.purposes[3]===true&&remembered.layers.every(n=>n.hidden)&&remembered.frames.every(f=>f.src!=='about:blank'),remembered.p);
   check(key+' another page never autoplays',remembered.frames.every(f=>!f.src.includes('autoplay=1')));
   await a.page.evaluate(()=>window.KTKConsent.showPreferences());await a.page.locator('#ktk-consent dialog [data-action="reject"]').click();
   const withdrawn=await facts(a.page);
   check(key+' native rejection restores every preview and blocks frames',withdrawn.layers.every(n=>!n.hidden)&&withdrawn.frames.every(f=>f.src==='about:blank'),withdrawn.frames);
   report.providerRequests.push({key,requests:a.calls.filter(c=>c.kind==='provider'),nonReadRequests:a.calls.filter(c=>c.kind==='write-refused')});
  }finally{await b.context.close();await a.context.close();}
 }
 for(const width of [320,390,768,1440]){
  const a=await setup({width});try{
   await a.page.goto('https://krawlthroughkrakow.com/staging/new-years-eve/',{waitUntil:'load'});await a.page.locator('.ktk-embed-enable').scrollIntoViewIfNeeded();
   await a.page.locator('[data-ktk-embed-preview] img').evaluate(n=>n.decode());
   const f=await facts(a.page);check('NYE '+width+' full-size local image and readable control',f.layers.every(n=>n.overflow<=1)&&!f.overflow,f.layers);
   const file=path.join(folder,'nye-'+width+'.png');await a.page.locator('[data-ktk-embed-preview]').screenshot({path:file});report.screenshots.push(file);
   await a.page.addScriptTag({content:axe});const result=await a.page.evaluate(()=>axe.run(document.querySelector('[data-ktk-embed-preview]'),{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}}));
   report.axe.push({width,violations:result.violations});check('NYE '+width+' scoped accessibility',result.violations.length===0,result.violations);
   await a.page.locator('.ktk-embed-enable').focus();await a.page.keyboard.press('Enter');check('NYE '+width+' keyboard enable and focus moves to iframe',await a.page.evaluate(()=>document.activeElement?.tagName==='IFRAME'&&KTKConsent.getPreferences().purposes[3]===true));
  }finally{await a.context.close();}
 }
 for(const [measurement,marketing]of [[true,false],[false,true],[true,true]]){
  const a=await setup({gpc:true});try{
   await a.page.goto('https://krawlthroughkrakow.com/staging/new-years-eve/',{waitUntil:'load'});
   await a.page.evaluate(({measurement,marketing})=>KTKConsent.setPreferences({purposes:{1:true,3:false,4:measurement,5:marketing},uspr:{s:false,sh:false,adv:false}}),{measurement,marketing});
   const previous=await a.page.evaluate(()=>KTKConsent.getPreferences());await a.page.locator('.ktk-embed-enable').click();const next=await a.page.evaluate(()=>KTKConsent.getPreferences());
   check('Independent prior choices '+measurement+'/'+marketing,JSON.stringify(next.purposes)===JSON.stringify({...previous.purposes,3:true})&&JSON.stringify(next.uspr)===JSON.stringify(previous.uspr)&&next.gpc===previous.gpc,{previous,next});
  }finally{await a.context.close();}
 }
 const blocked=await setup({storageBlocked:true});try{
  await blocked.page.goto('https://krawlthroughkrakow.com/staging/new-years-eve/',{waitUntil:'load'});await blocked.page.locator('.ktk-embed-enable').click();
  const f=await facts(blocked.page);check('Cookie write failure stays denied with visible error',f.p.purposes[3]===false&&f.frames.every(f=>f.src==='about:blank')&&blocked.calls.filter(c=>c.kind==='provider').length===0&&await blocked.page.locator('.ktk-embed-preview-error').isVisible(),f.p);
 }finally{await blocked.context.close();}
}catch(error){report.fatal={message:error.message,stack:error.stack};console.error(error);}finally{
 await browser.close();report.finishedAtUTC=new Date().toISOString();report.passed=report.checks.filter(c=>c.pass).length;report.total=report.checks.length;
 await writeFile(path.join(folder,'report.json'),JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({passed:report.passed,total:report.total,errors:report.errors,fatal:report.fatal,failed:report.checks.filter(c=>!c.pass)},null,2));
 if(report.passed!==report.total||report.errors.length||report.fatal)process.exitCode=1;
}
