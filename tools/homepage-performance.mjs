import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

// Replace only the captured normal Montserrat faces. All italic, display and
// icon faces and every style declaration outside these faces remain unchanged.
export async function consolidateHomepageMontserrat(css){
 const source=JSON.parse(await readFile(new URL('./font-sources/montserrat/source.json',import.meta.url),'utf8'));
 for(const [name,sha256]of Object.entries(source.outputs)){
  const bytes=await readFile(new URL('../staging/wp-content/mu-plugins/ktk-homepage-assets/'+name,import.meta.url));
  if(createHash('sha256').update(bytes).digest('hex')!==sha256)throw Error('Review changed Montserrat font: '+name);
 }
 const expression=/@font-face\s*\{[^}]*\}/g;
 const faces=[...css.matchAll(expression)].filter(m=>/font-family: Montserrat;/.test(m[0])&&/font-style: normal;/.test(m[0]));
 if(faces.length!==45)throw Error('Exactly 45 captured normal Montserrat faces required');
 const expectedRanges=new Set(Object.values(source.subsets).map(s=>s.range));
 const seen=new Set();
 for(const [face]of faces){
  const weight=/font-weight: (\d+);/.exec(face)?.[1],range=/unicode-range: ([^;]+);/.exec(face)?.[1];
  if(!weight||Number(weight)%100||Number(weight)<100||Number(weight)>900||!expectedRanges.has(range)||seen.has(weight+':'+range))throw Error('Captured Montserrat weight or character coverage changed');
  seen.add(weight+':'+range);
 }
 const subsets=[...Object.entries(source.subsets),[source.supplementalSubset.label,source.supplementalSubset]];
 const replacement=subsets.map(([label,{range}])=>`@font-face { font-family: Montserrat; font-style: normal; font-weight: 100 900; font-display: swap; src: url("montserrat-variable-${label}.woff2") format("woff2"); unicode-range: ${range}; }`).join('\n');
 let first=true;
 return css.replace(expression,face=>{
  if(!/font-family: Montserrat;/.test(face)||!/font-style: normal;/.test(face))return face;
  if(!first)return '';
  first=false;return replacement;
 });
}
