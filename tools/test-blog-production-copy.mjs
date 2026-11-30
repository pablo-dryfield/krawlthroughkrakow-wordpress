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
 const article='<main id="main-content"><h1>Article</h1><div class="entry-content"><h2 id="retained">Reviewed heading</h2><p>Reviewed wording <a href="__KTK_HOME_URL__guide/">Current guide</a></p><a href="optimized.webp"><picture><source srcset="optimized.webp" type="image/webp"><img src="optimized.webp" alt="Reviewed description" width="400" height="250" loading="lazy"></picture></a><p data-ktk-embed-notice="keep">Existing functional notice</p></div><form><input name="email"></form></main>';
 const html='<h2 id="retained">Original heading</h2><p>Original atmospheric wording.</p><a href="optimized.webp"><picture><source srcset="optimized.webp" type="image/webp"><img src="optimized.webp" alt="Reviewed description" width="400" height="250" loading="lazy"></picture></a><p data-ktk-embed-notice="keep">Existing functional notice</p><ul aria-label="Related reading"><li><a href="__KTK_HOME_URL__guide/">Original guide words</a></li></ul>';
 await page.setContent(article);const articleBefore=await page.locator('#main-content').evaluate(n=>n.outerHTML),rootBefore=await page.locator('.entry-content').innerHTML();
 const expectedText=await page.evaluate(html=>{const d=document.createElement('div');d.innerHTML=html;return d.textContent.replace(/\s+/g,' ').trim();},html);
 const rich={key:'post-copy-contract',version:revision.version,productionSha256:'b'.repeat(64),changes:[{selector:'.entry-content',beforeHTML:rootBefore,html,expectedText,mode:'article-html'}]};
 await page.evaluate(reviseProductionBlogCopy,{key:rich.key,revision:rich});
 assert.equal(await page.locator('.entry-content').innerHTML(),html);assert.equal(await page.locator('form').evaluate(n=>n.outerHTML),'<form><input name="email"></form>');checks+=2;
 for(const mutate of [
  r=>r.changes[0].html=r.changes[0].html.replace('alt="Reviewed description"','alt="Changed image"'),
  r=>r.changes[0].html=r.changes[0].html.replace('srcset="optimized.webp"','srcset="other.webp"'),
  r=>r.changes[0].html=r.changes[0].html.replace('href="optimized.webp"','href="other.webp"'),
  r=>r.changes[0].html=r.changes[0].html.replace('Existing functional notice','Changed notice'),
  r=>r.changes[0].html=r.changes[0].html.replace('id="retained"','id="missing"'),
  r=>r.changes[0].html+='<span id="retained"></span>',
  r=>r.changes[0].html=r.changes[0].html.replace('href="__KTK_HOME_URL__guide/"','href="https://example.org/"'),
  r=>r.changes[0].html+='<form><input name="email"></form>',
  r=>r.changes[0].html+='<script>throw 1</script>',
  r=>r.changes[0].html+='<p onclick="alert(1)">Unsafe</p>',
  r=>r.changes[0].html+='<a href="javascript:alert(1)">Unsafe</a>',
  r=>r.changes[0].expectedText='Wrong production wording',
  r=>r.changes.push({selector:'form',beforeHTML:'',html:'',expectedText:'',mode:'article-html'})
 ]){
  await page.setContent(article);const bad=structuredClone(rich);mutate(bad);
  await assert.rejects(()=>page.evaluate(reviseProductionBlogCopy,{key:bad.key,revision:bad}));assert.equal(await page.locator('#main-content').evaluate(n=>n.outerHTML),articleBefore);checks+=2;
 }
 // Source-reference comparison checks every old word independently while the
 // real build (above) additionally pins localized media and all protected HTML.
 await page.setContent(article.replaceAll('optimized.webp','remote-original.jpg'));
 await page.evaluate(reviseProductionBlogCopy,{key:rich.key,revision:rich,sourceReference:true});
 assert.equal(await page.locator('.entry-content').innerHTML(),html);checks++;
 await page.setContent(article.replace('Reviewed wording','Unexpected old wording'));
 const mismatched=await page.locator('#main-content').evaluate(n=>n.outerHTML);
 await assert.rejects(()=>page.evaluate(reviseProductionBlogCopy,{key:rich.key,revision:rich,sourceReference:true}));assert.equal(await page.locator('#main-content').evaluate(n=>n.outerHTML),mismatched);checks+=2;
 console.log(JSON.stringify({passed:true,checks,pages:rows.length,networkRequestsForwarded:0}));
}finally{await browser.close();}
