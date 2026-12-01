import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {contentIconFontBlock,contentIconFontMap,contentIconFontFiles,validateContentIconFontFiles} from '../content-icon-fonts.mjs';
const root=new URL('../../staging/wp-content/mu-plugins/',import.meta.url),assets=fileURLToPath(new URL('ktk-code-pages-assets/',root));
const files={};for(const name of Object.keys(contentIconFontFiles))files[name]=await readFile(new URL(name.startsWith('home/')?'ktk-homepage-assets/'+name.slice(5):'ktk-code-pages-assets/'+name.slice(8),root));

test('all reviewed derivatives and captured originals are pinned; missing or changed data rejects',()=>{
 validateContentIconFontFiles(files);
 for(const name of Object.keys(files)){
  const missing={...files};delete missing[name];assert.throws(()=>validateContentIconFontFiles(missing),/Review changed/);
  const changed={...files,[name]:Buffer.from(files[name])};changed[name][0]^=1;assert.throws(()=>validateContentIconFontFiles(changed),/Review changed/);
 }
});

test('full icon delivery retains captured display, original fallbacks and every unrelated weight',async()=>{
 const css=await readFile(assets+'/how-to-join.css','utf8'),block=contentIconFontBlock(css,'how-to-join.css');
 assert.ok(block.includes('etmodules-full.woff2'));assert.ok(block.includes('media/e5109a227107-modules.woff'));assert.ok(block.includes('media/4ec95df48507-modules.ttf'));
 assert.ok(block.includes('social-icons-homepage.woff2'));assert.ok(block.includes('media/114236a5fb48-fa-brands-400.woff2'));
 assert.equal((block.match(/unicode-range: U\+E07B, U\+F262;/g)||[]).length,1);assert.ok(!block.includes('font-weight: 900;'));assert.ok(!block.includes('font-family: Montserrat;'));
 assert.equal((block.match(/font-display: swap;/g)||[]).length,2);
});

test('small ET subsets remain unchanged and unknown capture/descriptor/fallback inputs reject',()=>{
 const face='@font-face { font-family: ETmodules; font-display: block; src: url("../media/e5109a227107-modules.woff") format("woff"); font-weight: 400; font-style: normal; }';
 assert.equal(contentIconFontBlock(face.replace('e5109a227107','1a2e62e03149'),'styles/01234567890123456789.css'),'');
 assert.equal(contentIconFontBlock('body{color:black}','how-to-join.css'),'');
 assert.ok(contentIconFontBlock(face,'styles/01234567890123456789.css').includes('font-display: block;'));
 for(const bad of [face.replace('block;','auto;'),face.replace('../media/','https://foreign.example/'),face.replace('font-style: normal;','font-style: normal; unicode-range: U+E000;'),face.replace('src:','src: local("x"); src:')])assert.throws(()=>contentIconFontBlock(bad,'styles/01234567890123456789.css'));
 assert.throws(()=>contentIconFontBlock(face,'../unknown.css'));
});

test('complete current registry has a bounded icon map; PHP emits only exact known styles',async()=>{
 const result=await contentIconFontMap(assets);assert.equal(result.styles,117);assert.equal(Object.keys(result.map).length,33);
 const code='define("ABSPATH",__DIR__);function esc_url($v){return htmlspecialchars($v,ENT_QUOTES);}require $argv[1];echo ktk_pages_icon_font_html(json_decode($argv[2],true),"/home-fonts/","/content-fonts/");';
 const render=value=>execFileSync('php',['-r',code,assets+'/icon-fonts.php',JSON.stringify(value)],{encoding:'utf8'});
 const html=render('how-to-join.css');assert.ok(html.startsWith('<style id="ktk-content-icon-fonts">'));assert.ok(html.includes('/home-fonts/etmodules-full.woff2'));assert.ok(html.includes('/content-fonts/media/e5109a227107-modules.woff'));assert.ok(!html.includes('__KTK_'));
 for(const bad of ['unknown','styles/changed.css','',null,[],{}])assert.equal(render(bad),'');
 const runtime=await readFile(assets+'/runtime.css','utf8');assert.ok(!runtime.includes('social-icons-homepage.woff2'));
});
