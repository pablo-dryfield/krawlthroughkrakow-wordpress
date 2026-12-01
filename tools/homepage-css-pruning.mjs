import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
const require=createRequire(new URL('../staging/wp-content/plugins/ktk-storefront/frontend/package.json',import.meta.url));
const postcss=require('postcss'),selectorParser=require('postcss-selector-parser');

// The captured Divi stylesheet includes components that this code-owned page
// cannot create. Keep every unknown/non-Divi selector and every dynamic state.
// Recompute the inventory after the approved content transformations on rebuild.
export function pruneUnusedHomepageDiviCss(css,{markup,runtime}){
 if(typeof css!=='string'||typeof markup!=='string'||typeof runtime!=='string'||!markup.includes('id="page-container"')||!runtime.includes('__ktkHomepageParityInitialized'))throw Error('Complete homepage and runtime inventory required');
 const classes=new Set([...markup.matchAll(/class=["']([^"']*)["']/g)].flatMap(m=>m[1].split(/\s+/)));
 const ids=new Set([...markup.matchAll(/id=["']([^"']*)["']/g)].map(m=>m[1]));
 const root=postcss.parse(css),removed=[];
 root.walkRules(rule=>{
  if(rule.parent.type==='atrule'&&/keyframes/.test(rule.parent.name))return;
  const parsed=selectorParser().astSync(rule.selector),keep=[];
  for(const selector of parsed.nodes){
   let impossible=false;
   // A negative or alternative branch does not prove a selector impossible.
   const complex=/:not\(|:has\(|:is\(|:where\(/.test(selector.toString());
   if(!complex)selector.walk(node=>{
    if(node.type==='class'&&/^et[-_]/.test(node.value)&&!classes.has(node.value)&&!runtime.includes(node.value))impossible=true;
    if(node.type==='id'&&/^et[-_]/.test(node.value)&&!ids.has(node.value)&&!runtime.includes(node.value))impossible=true;
   });
   if(impossible)removed.push(selector.toString());else keep.push(selector.toString());
  }
  if(!keep.length)rule.remove();else rule.selector=keep.join(',');
 });
 root.walkAtRules(rule=>{if(rule.nodes&&!rule.nodes.length)rule.remove();});
 return {css:root.toString(),removed};
}

export async function buildHomepageCss(css,assets,bodyClass,html){
 const names=['parity.js','journey.js','hero.php','nojs-navigation.php'];
 const runtime=(await Promise.all(names.map(name=>readFile(new URL(name,assets),'utf8')))).join('\n');
 return pruneUnusedHomepageDiviCss(css,{markup:'<body class="'+bodyClass+' ktk-homepage-standalone">'+html,runtime});
}
