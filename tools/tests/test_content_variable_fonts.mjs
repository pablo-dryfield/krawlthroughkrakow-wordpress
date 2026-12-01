import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {contentMontserratBlock,validateContentMontserratSources} from '../content-variable-fonts.mjs';
const assets=fileURLToPath(new URL('../../staging/wp-content/mu-plugins/ktk-code-pages-assets/',import.meta.url));

test('nine exact normal weight descriptors reuse five reviewed files; no icon, italic or layout override',async()=>{
 const block=await contentMontserratBlock();assert.equal((block.match(/font-variation-settings: "wght"/g)||[]).length,45);assert.equal(new Set([...block.matchAll(/montserrat-variable-[a-z-]+\.woff2/g)].map(m=>m[0])).size,5);assert.ok(!block.includes('italic'));assert.ok(!block.includes('body'));
});

test('every eligible current content face is byte-identical to the reviewed original; fontless archive styles are excluded',async()=>{
 const result=await validateContentMontserratSources(assets);assert.ok(result.styles>=100);assert.ok(result.eligible.length>=100);assert.ok(result.eligible.length<result.styles);assert.ok(!result.eligible.includes('styles/cc2a39b97295e6cbaad8.css'));
});

test('the compiled helper emits faces only for its exact captured style and keeps unknown/archive inputs empty',async()=>{
 const code='define("ABSPATH",__DIR__);function esc_url($v){return htmlspecialchars($v,ENT_QUOTES);}require $argv[1];echo ktk_pages_variable_font_html($argv[2],"/reviewed-fonts/");';
 const render=css=>execFileSync('php',['-r',code,assets+'/variable-fonts.php',css],{encoding:'utf8'});
 const known=render('how-to-join.css');assert.ok(known.startsWith('<style id="ktk-content-variable-fonts">'));assert.equal((known.match(/\/reviewed-fonts\/montserrat-variable-/g)||[]).length,45);
 for(const unknown of ['styles/cc2a39b97295e6cbaad8.css','styles/f87a93a4ebc6bb77387d.css','styles/changed.css','unknown',''])assert.equal(render(unknown),'');
 assert.ok(!(await readFile(assets+'/runtime.css','utf8')).includes('content variable Montserrat'));
});
