/** Isolated Lighthouse benchmark; navigation only, collection endpoints blocked. */
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const [phase,output,packageRoot]=process.argv.slice(2);
if(!['before','after'].includes(phase)||!output||!packageRoot)throw Error('Usage: before|after evidence-directory private-package-directory');
if(+process.versions.node.split('.')[0]<24)throw Error('Use the task-pinned Node 24 runtime');
const {default:lighthouse}=await import(pathToFileURL(path.resolve(packageRoot,'node_modules/lighthouse/core/index.js')));
const launcher=await import(pathToFileURL(path.resolve(packageRoot,'node_modules/chrome-launcher/dist/index.js')));
const {default:desktopConfig}=await import(pathToFileURL(path.resolve(packageRoot,'node_modules/lighthouse/core/config/desktop-config.js')));
const dir=path.resolve(output,phase,'lighthouse');await fs.mkdir(dir,{recursive:true});
const targets=[['home','/',3],['join','/about-us/how-to-join/',1],['nye','/new-years-eve/',1],['nightlife','/krakow-nightclubs/',1],['blog','/blog/',1],['product','/store2/pub-crawl-28/',1]];
const blocked=['*google-analytics.com/*','*analytics.google.com/*','*facebook.com/tr*','*connect.facebook.net/*','*clarity.ms/collect*','*bat.bing.com/action*','*googleadservices.com/*','*doubleclick.net/*','*google.com/pagead/*','*google.pl/pagead/*','*tiktok.com/*pixel*'];
const report={phase,startedAt:new Date().toISOString(),method:'Lighthouse 13.6.0; Node 24; isolated temporary headless Chrome per run; cold browser cache; default simulated Lighthouse throttling per device. No consent selection, form, order or interaction. Known collection endpoints blocked identically in both phases. Not an unmodified PageSpeed score or real-user INP.',blockedUrlPatterns:blocked,runs:[]};
try{for(const [key,route,repeats]of targets)for(const device of ['mobile','desktop'])for(let run=1;run<=repeats;run++){
 const name=`${key}-${device}-${run}`;const file=path.join(dir,name+'.json');try{const old=JSON.parse(await fs.readFile(file,'utf8'));if(old.configSettings?.formFactor===device){console.log('Retaining valid '+name);report.runs.push({name,key,route,device,run,retained:true,file});continue;}const invalid=path.join(dir,'invalid-device-samples');await fs.mkdir(invalid,{recursive:true});await fs.rename(file,path.join(invalid,name+'.json'));}catch(e){if(e.code!=='ENOENT')throw e;}
 const chrome=await launcher.launch({chromePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',chromeFlags:['--headless=new','--no-first-run','--disable-extensions','--disable-background-networking']});
 try{console.log('Starting '+phase+' '+name);const result=await lighthouse('https://krawlthroughkrakow.com'+route,{port:chrome.port,output:'json',logLevel:'error',onlyCategories:['performance','seo','accessibility','best-practices'],blockedUrlPatterns:blocked,maxWaitForLoad:45000},device==='desktop'?desktopConfig:undefined);
 const lhr=result.lhr;if(lhr.configSettings.formFactor!==device)throw Error('Actual device does not match the requested benchmark');await fs.writeFile(file,JSON.stringify(lhr,null,2)+'\n');const value={name,key,route,device,run,fetchTime:lhr.fetchTime,lighthouseVersion:lhr.lighthouseVersion,environment:lhr.environment,configSettings:lhr.configSettings,runtimeError:lhr.runtimeError,warnings:lhr.runWarnings,categories:Object.fromEntries(Object.entries(lhr.categories).map(([k,v])=>[k,v.score])),metrics:Object.fromEntries(['first-contentful-paint','largest-contentful-paint','total-blocking-time','cumulative-layout-shift','speed-index','interactive','total-byte-weight','server-response-time'].map(k=>[k,{numericValue:lhr.audits[k]?.numericValue,displayValue:lhr.audits[k]?.displayValue}]))};report.runs.push(value);console.log(JSON.stringify({name,scores:value.categories,LCP:value.metrics['largest-contentful-paint'].displayValue,runtimeError:value.runtimeError}));
 }finally{await chrome.kill();}await fs.writeFile(path.join(dir,'summary.json'),JSON.stringify(report,null,2)+'\n');
}}finally{report.finishedAt=new Date().toISOString();await fs.writeFile(path.join(dir,'summary.json'),JSON.stringify(report,null,2)+'\n');}
