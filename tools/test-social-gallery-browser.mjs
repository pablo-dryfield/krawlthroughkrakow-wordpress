import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import path from 'node:path';
const require=createRequire(import.meta.url),{chromium}=require(path.join(process.env.USERPROFILE||process.env.HOME,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const folder=process.argv[2];if(!folder)throw Error('Fresh evidence directory required');await mkdir(folder,{recursive:true});
const root=path.resolve('staging/wp-content/mu-plugins'),core=await readFile(path.join(root,'ktk-consent-assets/consent.js'),'utf8'),notice=await readFile(path.join(root,'ktk-consent-assets/notice.html'),'utf8');
const config={policy:42008139,policyUpdated:1765027191,path:'/staging/',noticeHash:createHash('sha256').update(notice).digest('hex')};
const fixture=execFileSync('php',['tools/test-social-gallery.php','--fixture'],{encoding:'utf8'}).replace('</head>',`<script>window.KTK_CONSENT_CONFIG=${JSON.stringify(config)}</script><script>${core}</script></head>`);
const photo={id:'1',kind:'photo',permalink:'https://www.instagram.com/p/Test1/',mediaUrl:'https://scontent.cdninstagram.com/photo.jpg',caption:'<b>Plain caption</b>',altText:'Friends in Krakow',action:'lightbox'};
const browser=await chromium.launch({headless:true}),report={checks:[],errors:[]};
try{for(const [width,reelAction] of [[320,'instagram'],[390,'instagram'],[768,'instagram'],[1440,'instagram'],[390,'video'],[390,'embed']]){
 const context=await browser.newContext({viewport:{width,height:900}}),requests=[];
 await context.route('**/*',async route=>{const u=new URL(route.request().url());
  if(route.request().method()!=='GET')return route.abort();
  if(u.hostname==='omni-lodge.com'){requests.push('feed');return route.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'https://krawlthroughkrakow.com'},body:JSON.stringify({schemaVersion:1,items:[photo,{...photo,id:'2',kind:'reel',thumbnailUrl:photo.mediaUrl,action:reelAction},{...photo,id:'3',kind:'carousel'}],display:{showCaptions:true,imageAction:'lightbox',columns:{mobile:2,tablet:3,desktop:4}},nextCursor:null,total:3})});}
  if(u.hostname.endsWith('cdninstagram.com')){requests.push('media');return route.fulfill({contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64')});}
  if(u.pathname==='/staging/gallery/')return route.fulfill({contentType:'text/html',body:fixture});
  if(u.pathname.includes('/ktk-social-gallery-assets/')){const name=u.pathname.split('/').pop();return route.fulfill({contentType:name.endsWith('.js')?'application/javascript':'text/css',body:await readFile(path.join(root,'ktk-social-gallery-assets',name))});}
  return route.abort();
 });
 const page=await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));await page.goto('https://krawlthroughkrakow.com/staging/gallery/');
 await page.waitForSelector('[data-gallery-enable]');assert.equal(requests.length,0);assert.equal(await page.locator('.et_pb_gallery_0').isVisible(),true);
 await page.getByRole('button',{name:'Show Instagram Gallery'}).click();await page.waitForSelector('[data-gallery-grid] figure');assert.equal(await page.locator('figure').count(),3);
 const prefs=await page.evaluate(()=>KTKConsent.getPreferences());assert.equal(prefs.purposes[3],true);assert.equal(prefs.purposes[4],false);assert.equal(prefs.purposes[5],false);
 assert.equal(await page.locator('figcaption b').count(),0);assert.equal(await page.locator('.et_pb_gallery_0').isVisible(),false);
 await page.locator('figure a').first().click();assert.equal(await page.locator('dialog').isVisible(),true);await page.keyboard.press('Escape');assert.equal(await page.locator('dialog').isVisible(),false);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:path.join(folder,`gallery-${width}-${reelAction}.png`),fullPage:true});
 if(reelAction!=='instagram'){await page.locator('figure a').nth(1).click();assert.equal(await page.locator('dialog').isVisible(),true);if(reelAction==='video'){assert.equal(await page.locator('dialog video').isVisible(),true);assert.equal(await page.locator('dialog video').getAttribute('autoplay'),null);}else assert.ok((await page.locator('dialog iframe').getAttribute('src')).startsWith('https://www.instagram.com/'));}
 await page.evaluate(()=>KTKConsent.rejectAll());assert.equal(await page.locator('figure').count(),0);assert.equal(await page.locator('.et_pb_gallery_0').isVisible(),true);assert.equal(await page.locator('dialog img').getAttribute('src'),null);
 report.checks.push({width,reelAction,passed:true,requests});await context.close();
}assert.equal(report.errors.length,0);await writeFile(path.join(folder,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({views:report.checks.length,errors:report.errors.length,passed:true}));}finally{await browser.close();}
