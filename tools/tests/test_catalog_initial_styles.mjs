import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import {pruneCatalogThemeCss,buildCatalogInitialStyles,assertCatalogSourceMarkup} from '../catalog-initial-styles.mjs';
const require=createRequire(new URL('../../staging/wp-content/plugins/ktk-storefront/frontend/package.json',import.meta.url));
const scope={classes:new Set(['et_pb_button_helper_class']),ids:new Set(['et-present']),runtime:'node.classList.add("et_dynamic")',postcss:require('postcss'),selectorParser:require('postcss-selector-parser')};
test('only unreachable Divi selectors are removed; global/app/form/provider rules remain',()=>{
 const css='.et_pb_missing{color:red}.et_pb_button_helper_class button{color:pink}#et-present{color:black}.et_dynamic{color:white}.ktk-future,input,.provider{color:blue}';
 const next=pruneCatalogThemeCss(css,scope);
 assert.deepEqual(next.removed,['.et_pb_missing']);
 assert.equal(next.css,css.replace('.et_pb_missing{color:red}',''));
});
test('negative/alternative selectors, hover states, fonts and keyframes retain their meaning',()=>{
 const css='body:not(.et_missing){color:red}:is(.et_missing,body){color:blue}:where(.et_missing,body){color:pink}:has(.et_missing){color:white}.et_pb_button_helper_class button:focus-visible{outline:2px solid}@font-face{font-family:icon;src:url(icon.woff2)}@keyframes move{from{transform:translateY(1px)}to{transform:none}}';
 assert.equal(pruneCatalogThemeCss(css,scope).css,css);
 const nested='@media(max-width:980px){.et_missing{color:red}.ktk-future{color:pink}}';
 assert.equal(pruneCatalogThemeCss(nested,scope).css,'@media(max-width:980px){.ktk-future{color:pink}}');
});
test('newly reachable components keep their complete selectors',()=>{
 const css='.et_new:hover{color:pink}';
 assert.equal(pruneCatalogThemeCss(css,scope).css,'');
 assert.equal(pruneCatalogThemeCss(css,{...scope,classes:new Set([...scope.classes,'et_new'])}).css,css);
});
test('reviewed styles derive deterministically and preserve the complete app stylesheet',async()=>{
 const {fileURLToPath}=await import('node:url'),{resolve,join}=await import('node:path');
 const root=fileURLToPath(new URL('../..',import.meta.url)),plugin=join(root,'staging/wp-content/plugins/ktk-storefront'),assets=join(plugin,'assets');
 const a=await buildCatalogInitialStyles({root,plugin,assets}),b=await buildCatalogInitialStyles({root,plugin,assets});
 assert.deepEqual(a,b);assert.equal(a.styles.length,3);assert.equal(a.styles.reduce((s,r)=>s+r.removedSelectors,0),1522);
 const original=await readFile(join(assets,'storefront.css'),'utf8'),base='https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/assets/';
 assert.equal(a.inlineCSS.replaceAll(base,'./'),original);
 assert(a.inlineCSS.includes('url(#ktk-cup-red)')&&a.inlineCSS.includes('data:image/svg+xml'));
});

test('only the reviewed escaped native options pass the raw-markup review across supported line endings',async()=>{
 const main=await readFile(new URL('../../staging/wp-content/plugins/ktk-storefront/frontend/src/main.jsx',import.meta.url),'utf8');
 const nativeOptions=await readFile(new URL('../../staging/wp-content/plugins/ktk-storefront/frontend/src/country-option-html.js',import.meta.url),'utf8');
 for(const ending of['\n','\r\n']){
  const m=main.replaceAll('\r\n','\n').replaceAll('\n',ending),h=nativeOptions.replaceAll('\r\n','\n').replaceAll('\n',ending);
  assert.doesNotThrow(()=>assertCatalogSourceMarkup(m+'\n'+h,{main:m,nativeOptions:h}));
  const unrelated=m+'\nconst unrelatedBookingState = 1;';
  assert.doesNotThrow(()=>assertCatalogSourceMarkup(unrelated+'\n'+h,{main:unrelated,nativeOptions:h}));
 }
 assert.doesNotThrow(()=>assertCatalogSourceMarkup('const originalTextOnlyComponent = true;'));
});

test('changed option sources, other raw sinks and new Divi literals retain the original review refusal',async()=>{
 const main=await readFile(new URL('../../staging/wp-content/plugins/ktk-storefront/frontend/src/main.jsx',import.meta.url),'utf8');
 const nativeOptions=await readFile(new URL('../../staging/wp-content/plugins/ktk-storefront/frontend/src/country-option-html.js',import.meta.url),'utf8');
 const refuses=(m,h,extra='',context=true)=>assert.throws(()=>assertCatalogSourceMarkup(m+'\n'+h+'\n'+extra,context?{main:m,nativeOptions:h}:{}),/Review new raw HTML\/Divi components/);
 refuses(main,nativeOptions,'',false);
 refuses(main,nativeOptions+'\n// Unreviewed helper drift');
 refuses(main.replace('dangerouslySetInnerHTML={optionsHTML}','dangerouslySetInnerHTML={unknownHTML}'),nativeOptions);
 refuses(main.replace("from './country-option-html';","from './unreviewed-options';"),nativeOptions);
 refuses(main,nativeOptions.replace('escapeCountryOptionHTML(option.label)','option.label'));
 for(const extra of['node.innerHTML = text;','node.outerHTML = text;','node.insertAdjacentHTML("beforeend", text);','const another = {dangerouslySetInnerHTML: unknown};','const other = <div dangerouslySetInnerHTML={optionsHTML}/>;','const newComponent = "et_pb_unreviewed";'])refuses(main,nativeOptions,extra);
});
