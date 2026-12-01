import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {consolidateHomepageMontserrat} from '../homepage-performance.mjs';
const manifest=JSON.parse(await readFile(new URL('../font-sources/montserrat/source.json',import.meta.url),'utf8'));
const originalFaces=Object.values(manifest.subsets).flatMap(({range})=>Array.from({length:9},(_,i)=>`@font-face { font-family: Montserrat; font-style: normal; font-weight: ${(i+1)*100}; src: url("old-${i}.woff2"); unicode-range: ${range}; font-display: swap; }`));
const italic='@font-face { font-family: Montserrat; font-style: italic; font-weight: 400; src: url("italic.woff2"); }';
const before='/* Original selector */ body { font-family: Montserrat; font-weight: 300; }\n'+italic+'\n';
const after='\n/* Icon, layout and colour declarations */ .icon { font-family: ETmodules; color: pink; }';

test('nine normal weights share reviewed subsets with a narrow Polish face and full character fallback',async()=>{
 const next=await consolidateHomepageMontserrat(before+originalFaces.join('\n')+after);
 assert.ok(next.startsWith(before));assert.ok(next.endsWith(after));assert.equal(next.match(/font-weight: 100 900;/g).length,6);
 assert.ok(next.includes('unicode-range: '+manifest.supplementalSubset.range+';'));
 for(const {range}of Object.values(manifest.subsets))assert.equal(next.split('unicode-range: '+range+';').length,2);
 assert.ok(!next.includes('old-'));assert.ok(next.includes(italic));
});

test('missing, duplicate, unsupported-weight or altered character ranges fail closed',async()=>{
 const valid=originalFaces.join('\n');
 for(const invalid of [originalFaces.slice(1).join('\n'),valid+'\n'+originalFaces[0],valid.replace('font-weight: 100;','font-weight: 150;'),valid.replace('unicode-range: U+102-103','unicode-range: U+102-104')])await assert.rejects(()=>consolidateHomepageMontserrat(invalid));
});

test('the compiled homepage retains all italic faces and uses only reviewed normal variable fonts',async()=>{
 const css=await readFile(new URL('../../staging/wp-content/mu-plugins/ktk-homepage-assets/parity.css',import.meta.url),'utf8');
 const faces=[...css.matchAll(/@font-face\s*\{[^}]*\}/g)].map(m=>m[0]).filter(f=>f.includes('font-family: Montserrat;'));
 assert.equal(faces.filter(f=>f.includes('font-style: italic;')).length,45);
 assert.equal(faces.filter(f=>f.includes('font-style: normal;')).length,6);
 for(const face of faces.filter(f=>f.includes('font-style: normal;'))){assert.ok(face.includes('font-weight: 100 900;'));assert.ok(face.includes('font-display: swap;'));assert.ok(/montserrat-variable-[a-z-]+\.woff2/.test(face));}
});
