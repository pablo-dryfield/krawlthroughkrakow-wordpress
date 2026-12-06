import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {buildReviewedHomepageCss,pruneReviewedHomepageCss} from '../homepage-reviewed-css.mjs';
const require=createRequire(new URL('../../staging/wp-content/plugins/ktk-storefront/frontend/package.json',import.meta.url));
const postcss=require('postcss'),selectors=require('postcss-selector-parser');
const root=new URL('../../',import.meta.url),review=JSON.parse(await readFile(new URL('tools/homepage-css-reviewed-inventory.json',root),'utf8')),sources={};
for(const name of Object.keys(review.sourceHashes))sources[name]=await readFile(new URL('staging/wp-content/mu-plugins/'+name,root));
const css=sources['ktk-homepage-assets/parity.css'].toString('utf8'),sha=s=>createHash('sha256').update(s).digest('hex');

test('whole-page reviewed branches preserve every retained declaration, font face and keyframe in order',async()=>{
 const result=await buildReviewedHomepageCss(css);assert.equal(result.removed.length,356);
 const branches=(text,exclude)=>{const rows=[];postcss.parse(text).walkRules(rule=>{if(rule.parent.type==='atrule'&&/keyframes/.test(rule.parent.name))return;const parents=[];let p=rule.parent;while(p.type!=='root'){parents.unshift([p.name,p.params]);p=p.parent;}for(const node of selectors().astSync(rule.selector).nodes){const selector=node.toString();if(!exclude.has(selector))rows.push([selector.trim(),parents,rule.nodes.map(n=>n.toString())]);}});return rows;};
 const actual=branches(result.css,new Set()),expected=branches(css,new Set(review.removedSelectors));assert.equal(actual.length,expected.length);for(let i=0;i<actual.length;i++)assert.deepEqual(actual[i],expected[i],'Retained branch '+i);
 const special=text=>{const rows=[];postcss.parse(text).walkAtRules(rule=>{if(rule.name==='font-face'||/keyframes/.test(rule.name))rows.push(rule.toString())});return rows;};
 assert.deepEqual(special(result.css),special(css),'All original glyph/style/language coverage and animations remain');
});

test('changed or missing reviewed sources refuse before producing a CSS result',()=>{
 for(const name of Object.keys(review.sourceHashes)){
  assert.throws(()=>pruneReviewedHomepageCss(css,review,{...sources,[name]:Buffer.concat([sources[name],Buffer.from('changed')])}),/Review changed homepage source/);
  const missing={...sources};delete missing[name];assert.throws(()=>pruneReviewedHomepageCss(css,review,missing),/Review changed homepage source/);
 }
 assert.throws(()=>pruneReviewedHomepageCss(css+'changed',review,sources),/Complete reviewed CSS inventory/);
});

test('unknown, duplicate or unsafe review entries cannot silently remove additional CSS',()=>{
 assert.throws(()=>pruneReviewedHomepageCss(css,{...review,removedSelectors:[...review.removedSelectors,'.unreviewed-missing-selector']},sources),/selector cohort differs/);
 assert.throws(()=>pruneReviewedHomepageCss(css,{...review,removedSelectors:[...review.removedSelectors,review.removedSelectors[0]]},sources),/Complete reviewed CSS inventory/);
 const path='../../unrelated';assert.throws(()=>pruneReviewedHomepageCss(css,{...review,sourceHashes:{...review.sourceHashes,[path]:sha(Buffer.from('unrelated'))}},{...sources,[path]:Buffer.from('unrelated')}),/Owned review source/);
 assert.equal(sha(sources['ktk-homepage-assets/parity.css']),review.sourceHashes['ktk-homepage-assets/parity.css'],'Input is immutable');
});
