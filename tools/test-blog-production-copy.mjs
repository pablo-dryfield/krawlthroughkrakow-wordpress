import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import path from 'node:path';
import {loadProductionBlogCopy,reviseProductionBlogCopy} from './blog-production-copy.mjs';
const require=createRequire(import.meta.url),{chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const rows=await loadProductionBlogCopy();assert.equal(new Set(rows.map(r=>r.key)).size,rows.length);
const browser=await chromium.launch({channel:'chrome',headless:true}),page=await browser.newPage({javaScriptEnabled:false});await page.route('**/*',r=>r.abort());
const source='<main id="main-content"><h1>Articles</h1><article><p id="one" data-ktk-reviewed-summary="old">New summary one</p><p id="two">New summary two</p><a href="__KTK_HOME_URL__about-us/how-to-join/">Joining</a><img src="optimized.webp" alt="Reviewed description" width="400" height="250" loading="lazy"></article><form><label>Name<input name="name"></label><p id="form-copy">Protected form instructions</p></form></main>';
const revision={key:'archive-category-party-tips',version:'2026-11-28.production-blog-copy-1',productionSha256:'a'.repeat(64),changes:[{selector:'#one',beforeHTML:'New summary one',text:'Original & atmospheric <wording>'},{selector:'#two',beforeHTML:'New summary two',text:'Original second summary'}]};
let checks=1;
try{
 await page.setContent(source);
 const before=await page.locator('#main-content').evaluate(n=>n.outerHTML);
 const changes=await page.evaluate(reviseProductionBlogCopy,{key:revision.key,revision});assert.equal(changes.length,2);
 const after=await page.locator('#main-content').evaluate(n=>n.outerHTML);
 assert.equal(after.replace('Original &amp; atmospheric &lt;wording&gt;','New summary one').replace('Original second summary','New summary two'),before);checks+=2;
 for(const mutate of [r=>r.changes[1].beforeHTML='Late mismatch',r=>r.changes[1].selector='#missing',r=>r.changes[1]={selector:'#form-copy',beforeHTML:'Protected form instructions',text:'Forbidden'},r=>r.changes[1]={selector:'article',beforeHTML:'',text:'Forbidden'},r=>r.key='contact']){
  await page.setContent(source);const bad=structuredClone(revision);mutate(bad);
  await assert.rejects(()=>page.evaluate(reviseProductionBlogCopy,{key:bad.key,revision:bad}));assert.equal(await page.locator('#main-content').evaluate(n=>n.outerHTML),before);checks+=2;
 }
 console.log(JSON.stringify({passed:true,checks,pages:rows.length,networkRequestsForwarded:0}));
}finally{await browser.close();}
