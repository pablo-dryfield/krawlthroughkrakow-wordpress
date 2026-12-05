import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {join} from 'node:path';
const sha=b=>createHash('sha256').update(b).digest('hex');

/** The reviewed native list emits only escaped OPTION value/text; other raw markup still needs review. */
export function assertCatalogSourceMarkup(source,{main,nativeOptions}={}){
 let checked=source;
 const property='dangerouslySetInnerHTML={optionsHTML}';
 if(typeof main==='string'&&typeof nativeOptions==='string'&&source.includes(main)&&source.includes(nativeOptions)){
  const normalized=main.replaceAll('\r\n','\n'),helper=nativeOptions.replaceAll('\r\n','\n');
  const components=normalized.match(/function CountrySelect\(\{ id, value, invalid = false, onChange, onBlur \}\) \{[\s\S]*?\n\}/g);
  if(components?.length===1&&sha(components[0])==='a1500ab311e73fe23183739dbbeab915b188054ac624fc3a9dd2b53c4690ce0b'
    &&sha(helper)==='f553a5abb353fc08b68c10a192b07bf0336ede7aa30ab1cefb19ca5b6f8f0fb3'
    &&/^import \{ nativeCountryOptionMarkup \} from '\.\/country-option-html';$/m.test(normalized)
    &&source.split(property).length===2){
   // Mask only this source-bound property for the review check, never the runtime/class inventory.
   checked=source.replace(property,'__reviewedNativeOptions={optionsHTML}');
  }
 }
 if(/dangerouslySetInnerHTML|innerHTML|outerHTML|insertAdjacentHTML/.test(checked)||/["'`]et[-_]/.test(source))throw Error('Review new raw HTML/Divi components before pruning catalogue theme CSS');
}

/** Preserve every generic/unknown/dynamic selector; exclude only unreachable Divi components. */
export function pruneCatalogThemeCss(css,{classes,ids,runtime,postcss,selectorParser}){
 const root=postcss.parse(css),removed=[];
 root.walkRules(rule=>{
  if(rule.parent.type==='atrule'&&/keyframes/.test(rule.parent.name))return;
  const parsed=selectorParser().astSync(rule.selector),keep=[];
  for(const selector of parsed.nodes){
   let impossible=false;const text=selector.toString();
   if(!/:not\(|:has\(|:is\(|:where\(/.test(text))selector.walk(n=>{
    if(n.type==='class'&&/^et[-_]/.test(n.value)&&!classes.has(n.value)&&!runtime.includes(n.value))impossible=true;
    if(n.type==='id'&&/^et[-_]/.test(n.value)&&!ids.has(n.value)&&!runtime.includes(n.value))impossible=true;
   });
   if(impossible)removed.push(text);else keep.push(text);
  }
  if(!keep.length)rule.remove();else rule.selector=keep.join(',');
 });
 root.walkAtRules(r=>{if(r.nodes&&!r.nodes.length)r.remove()});
 return {css:root.toString(),removed};
}

export async function buildCatalogInitialStyles({root,plugin,assets}){
 const frontend=join(plugin,'frontend'),require=createRequire(join(frontend,'package.json'));
 const postcss=require('postcss'),selectorParser=require('postcss-selector-parser');
 const input=JSON.parse(await readFile(join(root,'tools/catalog-style-inputs.json'),'utf8'));
 const keys=['divi-style-inline-inline-css','divi-dynamic-critical-inline-css','et-divi-customizer-global-cached-inline-styles'];
 if(input.version!==1||JSON.stringify(Object.keys(input.styles))!==JSON.stringify(keys)||!Array.isArray(input.bodyClasses)||!input.bodyClasses.length||!Array.isArray(input.diviClasses)||!Array.isArray(input.diviIds))throw Error('Reviewed complete catalogue style inputs required');
 const sources=[],reviewedSources={};
 async function collect(folder){
  for(const entry of(await readdir(folder,{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name))){
   if(entry.isSymbolicLink())throw Error('Source symlinks require review');
   const path=join(folder,entry.name);
   if(entry.isDirectory())await collect(path);
   else if(/\.[cm]?[jt]sx?$/.test(entry.name)&&!/\.test\.[cm]?[jt]sx?$/.test(entry.name)){
    const text=await readFile(path,'utf8');sources.push(text);
    if(path===join(frontend,'src','main.jsx'))reviewedSources.main=text;
    if(path===join(frontend,'src','country-option-html.js'))reviewedSources.nativeOptions=text;
    if(sources.length>1000)throw Error('Source inventory bound exceeded');
   }
  }
 }
 await collect(join(frontend,'src'));const source=sources.join('\n');
 // Current display data is escaped React text, not arbitrary future Divi markup.
 // New arbitrary HTML or dynamic Divi component names require a fresh review.
 assertCatalogSourceMarkup(source,reviewedSources);
 const runtime=source+await readFile(join(assets,'storefront.js'),'utf8'),classes=new Set([...input.bodyClasses,...input.diviClasses]),ids=new Set(input.diviIds),styles=[];
 for(const id of keys){
  const entry=input.styles[id];if(sha(entry.css)!==entry.sha256)throw Error('Reviewed theme input changed: '+id);
  const result=pruneCatalogThemeCss(entry.css,{classes,ids,runtime,postcss,selectorParser});
  if(/<\/style\b|<script\b/i.test(result.css))throw Error('CSS cannot terminate its style element');
  styles.push({id,beforeSHA256:entry.sha256,css:result.css,removedSelectors:result.removed.length});
 }
 const css=await readFile(join(assets,'storefront.css'),'utf8'),base='https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/assets/';
 let rewritten=0;
 const inlineCSS=css.replace(/url\(\.\/(storefront-(?:montserrat|oswald)-(?:latin|latin-ext)\.woff2)\)/g,(_,name)=>{rewritten++;return 'url('+base+name+')'});
 const urls=[...inlineCSS.matchAll(/url\(([^)]*)\)/g)].map(m=>m[1].trim().replace(/^(["'])([\s\S]*)\1$/,'$2'));
 if(rewritten!==4||urls.some(u=>!u.startsWith(base)&&!u.startsWith('data:image/svg+xml,')&&!/^#ktk-[a-z-]+$/.test(u))||/<\/style\b|<script\b/i.test(inlineCSS))throw Error('Only four exact font URLs and unchanged data/SVG fragment references are supported');
 const link=input.stylesheetLink.replace(/storefront\.css\?ver=[a-f0-9]{12}/,'storefront.css?ver='+sha(css).slice(0,12));
 if(!link.includes("href='"+base+"storefront.css?ver="+sha(css).slice(0,12)+"'")||!link.includes("media='all'")||!link.includes("id='ktk-storefront-css'"))throw Error('Exact reviewed stylesheet link required');
 return {version:1,diviBodyClasses:input.bodyClasses.filter(c=>/^et[-_]/.test(c)),stylesheetLink:link,cssSHA256:sha(css),inlineCSS,styles};
}
