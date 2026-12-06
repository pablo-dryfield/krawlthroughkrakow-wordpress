import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const require=createRequire(root+'/staging/wp-content/plugins/ktk-storefront/frontend/package.json');
const postcss=require('postcss'),selectors=require('postcss-selector-parser');
const sha=raw=>createHash('sha256').update(raw).digest('hex');

/** Remove only explicitly reviewed, absent whole-page branches. All faces and keyframes stay. */
export function pruneReviewedHomepageCss(css,review,sources){
 if(review?.version!==1||!Array.isArray(review.removedSelectors)||!review.removedSelectors.length
  ||new Set(review.removedSelectors).size!==review.removedSelectors.length||!review.sourceHashes
  ||review.sourceHashes['ktk-homepage-assets/parity.css']!==sha(css))throw Error('Complete reviewed CSS inventory required');
 for(const[name,expected]of Object.entries(review.sourceHashes)){
  if(!/^(?:ktk-(?:homepage|consent)-assets\/(?:parity\/)?)?[a-z0-9.-]+$/.test(name))throw Error('Owned review source required');
  if(!/^[a-f0-9]{64}$/.test(expected)||!Buffer.isBuffer(sources[name])||sha(sources[name])!==expected)throw Error('Review changed homepage source: '+name);
 }
 const removed=new Set(review.removedSelectors),seen=new Set(),tree=postcss.parse(css);
 tree.walkRules(rule=>{
  if(rule.parent.type==='atrule'&&/keyframes/.test(rule.parent.name))return;
  const keep=[];
  for(const node of selectors().astSync(rule.selector).nodes){const selector=node.toString();if(removed.has(selector))seen.add(selector);else keep.push(selector);}
  if(keep.length)rule.selector=keep.join(',');else rule.remove();
 });
 if(seen.size!==removed.size)throw Error('Reviewed selector cohort differs');
 tree.walkAtRules(rule=>{if(rule.nodes&&!rule.nodes.length)rule.remove()});
 return{css:tree.toString(),removed:[...seen]};
}

export async function buildReviewedHomepageCss(css){
 const review=JSON.parse(await readFile(root+'/tools/homepage-css-reviewed-inventory.json','utf8')),sources={};
 for(const name of Object.keys(review.sourceHashes||{})){
  if(!/^(?:ktk-(?:homepage|consent)-assets\/(?:parity\/)?)?[a-z0-9.-]+$/.test(name))throw Error('Owned review source required');
  sources[name]=await readFile(root+'/staging/wp-content/mu-plugins/'+name);
 }
 return pruneReviewedHomepageCss(css,review,sources);
}
