/** Manual read-only native comparison, run on an isolated CI host. */
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {nyeLabTargets,nyeLabClassification,assessNyeLab} from './nye-lab-policy.mjs';

const args = process.argv.slice(2), options = {};
for (let i=0;i<args.length;i+=2) {
  if (!['--dependencies','--chrome','--output','--environment'].includes(args[i]) || !args[i+1] || options[args[i]]) throw new Error('Explicit dependencies, Chrome, fixed environment and new output directory required');
  options[args[i]]=args[i]==='--environment'?args[i+1]:resolve(args[i+1]);
}
if (!['--dependencies','--chrome','--output'].every(key=>options[key])) throw new Error('Explicit dependencies, Chrome and output required');
const environment=options['--environment']??'staging',NYE_LAB_TARGETS=nyeLabTargets(environment);
const E=options['--output'];await mkdir(E);await mkdir(join(E,'labs'));
const {default:lighthouse}=await import(pathToFileURL(join(options['--dependencies'],'node_modules/lighthouse/core/index.js')));
const {default:puppeteer}=await import(pathToFileURL(join(options['--dependencies'],'node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js')));
const versions=Object.fromEntries(await Promise.all(['lighthouse','puppeteer-core'].map(async name=>[name,JSON.parse(await readFile(join(options['--dependencies'],'node_modules',name,'package.json'),'utf8')).version])));
if (versions.lighthouse!=='13.6.0' || versions['puppeteer-core']!=='25.19.0') throw new Error('Reviewed exact library versions required');
const sourceCommit=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const plan=[];for(const device of ['mobile','desktop'])for(const run of [1,2,3])for(const route of(run===2?['nye','home']:['home','nye']))plan.push({device,run,route});
const rows=[],errors=[];
const sha=b=>createHash('sha256').update(b).digest('hex');
const scope=`Native first-visit ${environment} Home and NYE; three interleaved fresh-browser runs per page/device, Lighthouse simulated throttling; public static/GET config/product reads allowed; all writes, dynamic collection and unknown dependencies blocked. No consent acceptance, real order or message.`;
await writeFile(join(E,'STARTED.json'),JSON.stringify({sourceCommit,versions,scope,plan,at:new Date().toISOString()},null,2));
for(const p of plan){
 const target=NYE_LAB_TARGETS[p.route],key=`${environment}-${p.route}-${p.device}-${p.run}`,prefix=join(E,'labs',key);
 const browser=await puppeteer.launch({executablePath:options['--chrome'],headless:true,args:['--disable-extensions','--no-first-run','--disable-background-networking']});
 try{
  const page=await browser.newPage(),requests=[],gatewayResponses=[];let documentPromise,documentHeaders;
  await page.setExtraHTTPHeaders({'Sec-CH-UA-Mobile':p.device==='mobile'?'?1':'?0'});
  page.on('response',r=>{
    if(r.url()===target && r.request().isNavigationRequest() && r.status()===200){documentPromise=r.text();documentHeaders=r.headers();}
    const u=new URL(r.url());if(u.origin==='https://krawlthroughkrakow.com'&&u.pathname==='/9z78/'&&r.request().resourceType()==='script')gatewayResponses.push({status:r.status(),path:u.pathname});
  });
  await page.setRequestInterception(true);page.on('request',r=>{
    if(r.isInterceptResolutionHandled())return;
    const outcome=nyeLabClassification(r.url(),r.method(),r.resourceType(),target),u=new URL(r.url());
    requests.push({url:outcome.startsWith('allowed')?(u.protocol==='data:'?'data:[embedded]':r.url()):u.origin+u.pathname,method:r.method(),type:r.resourceType(),outcome});
    (outcome.startsWith('allowed')?r.continue():r.abort('blockedbyclient')).catch(()=>{});
  });
  const settings={logLevel:'error',onlyCategories:['performance'],output:'json',maxWaitForLoad:45000,formFactor:p.device,throttlingMethod:'simulate'};
  if(p.device==='desktop')Object.assign(settings,{emulatedUserAgent:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36',screenEmulation:{mobile:false,width:1350,height:940,deviceScaleFactor:1,disabled:false},throttling:{rttMs:40,throughputKbps:10240,cpuSlowdownMultiplier:1,requestLatencyMs:0,downloadThroughputKbps:0,uploadThroughputKbps:0}});
  const result=await lighthouse(target,settings,undefined,page);
  if(!result || result.lhr.runtimeError)throw new Error(JSON.stringify(result?.lhr.runtimeError));
  const body=await documentPromise;
  if(typeof body!=='string' || !body.includes(p.route==='home'?'ktk-homepage-standalone':'data-ktk-page="new-years-eve"') || !body.includes('id="ktk-consent-bootstrap"'))throw new Error('Current native document and first-party consent witness required');
  const unknown=requests.filter(r=>r.outcome==='blocked-unknown'&&['script','stylesheet','font'].includes(r.type));
  if(unknown.length)throw new Error('Unknown required dependency: '+JSON.stringify(unknown));
  if(!gatewayResponses.some(r=>r.status===200))throw new Error('Existing Google gateway SDK must load successfully');
  const l=result.lhr,a=l.audits;
  const row={...p,key,target,at:l.fetchTime,lighthouse:l.lighthouseVersion,chrome:await browser.version(),score:l.categories.performance.score*100,LCP:a['largest-contentful-paint'].numericValue,FCP:a['first-contentful-paint'].numericValue,TBT:a['total-blocking-time'].numericValue,CLS:a['cumulative-layout-shift'].numericValue,bytes:a['total-byte-weight'].numericValue,benchmark:l.environment.benchmarkIndex,cache:documentHeaders['cf-cache-status'],documentSHA256:sha(body),settings:l.configSettings,forwardedWrites:requests.filter(r=>r.outcome.startsWith('allowed')&&!['GET','HEAD'].includes(r.method)).length,gatewayResponses,googleSDKPresent:await page.evaluate(()=>typeof window.google_tag_manager==='object'),unknownDependencies:unknown};
  if(row.forwardedWrites!==0 || !row.googleSDKPresent)throw new Error('No writes and actual SDK initialization required');
  await writeFile(prefix+'.json',JSON.stringify(l));await writeFile(prefix+'-document.html',body);await writeFile(prefix+'-requests.json',JSON.stringify(requests,null,2));await writeFile(prefix+'-summary.json',JSON.stringify(row,null,2));
  if(result.artifacts?.Trace)await writeFile(prefix+'-trace.json',JSON.stringify(result.artifacts.Trace));
  rows.push(row);console.log(JSON.stringify({key,score:row.score,LCP:row.LCP,TBT:row.TBT,CLS:row.CLS,cache:row.cache,benchmark:row.benchmark}));
 }catch(error){errors.push({key,error:String(error)});console.log(JSON.stringify({key,error:String(error)}));}
 finally{await browser.close();await writeFile(join(E,'PROGRESS.json'),JSON.stringify({scope,sourceCommit,versions,rows,errors},null,2));}
}
const complete=rows.length===plan.length;
const assessment=complete?assessNyeLab(rows):null;
await writeFile(join(E,'CURRENT-LABS.json'),JSON.stringify({complete,scope,sourceCommit,versions,rows,errors,assessment},null,2));
console.log(JSON.stringify({complete,assessment}));
if(!complete)process.exitCode=1;
// A measured parity failure is evidence, not a harness failure. Preserve every row.
