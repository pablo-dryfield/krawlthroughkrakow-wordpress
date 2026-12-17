import{readFile,writeFile}from'node:fs/promises';import{createHash}from'node:crypto';import path from'node:path';
import postcss from'../staging/wp-content/plugins/ktk-storefront/frontend/node_modules/postcss/lib/postcss.mjs';
import{iconFontFiles}from'./homepage-icon-font.mjs';
import{matchesReviewedNyeBody}from'./nye-content-compatibility.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
export function rebaseNyeStyle(css,name){
 if(!/^(?:styles\/[a-f0-9]{20}\.css|font-resilience\.css|runtime\.css)$/.test(name)||/<\/style|<\?php|@import\b/i.test(css))throw Error('Explicit complete local stylesheet required');
 return css.replace(/url\(\s*(['"]?)([^'"\)]+)\1\s*\)/g,(_,quote,raw)=>{
  if(/^(?:data:|https?:|\/\/|#)/i.test(raw))return 'url('+JSON.stringify(raw)+')';
  const resolved=new URL(raw,'https://nye-assets.invalid/'+name);
  if(resolved.origin!=='https://nye-assets.invalid'||!resolved.pathname.startsWith('/media/')&&!resolved.pathname.startsWith('/fonts/'))throw Error('Review relative NYE CSS URL: '+raw);
  return 'url('+JSON.stringify('__KTK_PAGE_ASSETS__'+resolved.pathname.slice(1)+resolved.search+resolved.hash)+')';
 });
}
export function criticalNyeStyle(css,witness){
 if(sha(css)!==witness.sourceSHA256||witness.views.length!==18||witness.forwardedWrites!==0||witness.views.some(v=>v.forms!==0)||!witness.ranges.every(r=>Number.isInteger(r.start)&&Number.isInteger(r.end)&&r.start>=0&&r.end>r.start&&r.end<=css.length))throw Error('Exact reviewed CSS coverage required');
 const root=postcss.parse(css),used=node=>witness.ranges.some(r=>r.start<=node.source.end.offset&&r.end>node.source.start.offset);
 function prune(container){for(const node of[...container.nodes||[]]){
  if(node.type==='comment'||node.type==='atrule'&&node.name==='font-face'){node.remove();continue;}
  if(node.type==='atrule'&&/keyframes$/.test(node.name))continue;
  if(node.type==='rule'&&!used(node)){node.remove();continue;}
  if(node.type==='atrule'&&node.nodes){prune(node);if(!node.nodes.length)node.remove();}
 }}
 prune(root);return root.toString();
}
export function splitNyeFontStyles(css,name){
 const root=postcss.parse(css),faces=[];let optional=0;
 root.walkAtRules('font-face',node=>{
  if(node.parent.type!=='root')throw Error('Review nested NYE font declaration');
  const face=node.clone(),family=face.nodes.find(n=>n.prop==='font-family')?.value;
  if(family==='Montserrat'){
   const display=face.nodes.filter(n=>n.prop==='font-display');if(display.length!==1||display[0].value!=='swap')throw Error('Exact captured Montserrat display descriptor required');
   display[0].value='optional';optional++;
  }
  faces.push(face.toString());node.remove();
 });
 if(faces.length!==108||optional!==90)throw Error('Exact108 captured NYE fonts and90 Montserrat faces required');
 return{fonts:rebaseNyeStyle(faces.join('\n'),name),css:root.toString(),count:faces.length,optional};
}
export async function buildNyeInlineStyles(assets){
 const php=await readFile(path.join(assets,'pages/new-years-eve.php'),'utf8'),name=php.match(/"css":"(styles\/[a-f0-9]{20}\.css)"/)?.[1];if(!name)throw Error('Registered NYE CSS required');
 const witness=JSON.parse(await readFile(new URL('./nye-critical-style-coverage.json',import.meta.url),'utf8'));
 const runtimeWitness=JSON.parse(await readFile(new URL('./nye-critical-runtime-coverage.json',import.meta.url),'utf8'));
 const body=await readFile(path.join(assets,'content/new-years-eve.html')),runtime=await readFile(path.join(assets,'runtime.js'),'utf8');
 if(witness.source!==name||!matchesReviewedNyeBody(body,witness.bodySHA256)||witness.runtimeSHA256!==sha(await readFile(path.join(assets,'runtime.css'))))throw Error('Refresh reviewed NYE coverage after source changes');
 if(runtimeWitness.source!=='runtime.css'||!matchesReviewedNyeBody(body,runtimeWitness.bodySHA256)||runtimeWitness.runtimeSHA256!==witness.runtimeSHA256)throw Error('Refresh reviewed NYE runtime coverage after source changes');
 const names=[name,'font-resilience.css','runtime.css'],sources={},blocks=[];let fontCss='';
 for(const item of names){const bytes=await readFile(path.join(assets,item));sources[item]=sha(bytes);const selected=item===name?criticalNyeStyle(bytes.toString('utf8'),witness):item==='runtime.css'?criticalNyeStyle(bytes.toString('utf8'),runtimeWitness):bytes.toString('utf8');const css=rebaseNyeStyle(selected,item);if(item==='font-resilience.css')fontCss=css;else blocks.push(css);}
 const css=blocks.join('\n');if(css.includes('\nKTK_NYE_INLINE_CSS'))throw Error('Reserved delimiter');
 const capturedFonts=splitNyeFontStyles(await readFile(path.join(assets,name),'utf8'),name),deferredHash=sha(capturedFonts.css),deferredName='styles/nye-deferred-'+deferredHash.slice(0,20)+'.css';
 if(capturedFonts.fonts.includes('\nKTK_NYE_CAPTURED_FONTS'))throw Error('Reserved font delimiter');
 await writeFile(path.join(assets,deferredName),capturedFonts.css);
 const fontMeta=JSON.parse(await readFile(new URL('./nye-icon-font.json',import.meta.url),'utf8'));
 if(!matchesReviewedNyeBody(body,fontMeta.bodySHA256)||fontMeta.points.length!==15||fontMeta.views.length!==18||!fontMeta.outlinesAdvancesHintsAndMetricsExact||fontMeta.output.file!=='nye-icons-critical-'+fontMeta.output.sha256.slice(0,12)+'.woff2')throw Error('Reviewed current NYE icon coverage required');
 const iconSources={...Object.fromEntries(Object.entries(iconFontFiles).filter(([n])=>!n.startsWith('homepage-icons-critical-'))),[fontMeta.output.file]:fontMeta.output.sha256};
 for(const[file,hash]of Object.entries(iconSources))if(sha(await readFile(path.resolve(assets,'../ktk-homepage-assets',file)))!==hash)throw Error('Reviewed critical icon fallback changed');
 const range=fontMeta.points.map(n=>'U+'+n.toString(16).toUpperCase()).join(',');
 const iconCss=`@font-face{font-family:"ETmodules";font-style:normal;font-weight:400;font-display:block;src:url("__KTK_HOME_FONT_ASSETS__${fontMeta.output.file}") format("woff2"),url("__KTK_HOME_FONT_ASSETS__etmodules-full.woff2") format("woff2"),url("__KTK_HOME_FONT_ASSETS__parity/e5109a227107-modules.woff") format("woff"),url("__KTK_HOME_FONT_ASSETS__parity/4ec95df48507-modules.ttf") format("truetype");unicode-range:${range};}`;
 const marker="if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initialize,{once:true});else initialize();";
 const section=runtime.split('/* BEGIN owner progressive navigation */')[1]?.split('/* END owner progressive navigation */')[0];if(!section||section.split(marker).length!==2)throw Error('Exact existing navigation initializer required');
 const navigation=section.replace(marker,'initialize();');if(/<\/script|\nKTK_NYE_NAVIGATION/i.test(navigation))throw Error('Reserved navigation delimiter');
 const source=`<?php\n/** Generated NYE initial styles and unchanged early navigation; original full CSS remains available. */\nif (!defined('ABSPATH')) { exit; }\nreturn array('mode'=>'critical-v3', 'body_sha256'=>'${sha(body)}', 'runtime_sha256'=>'${sha(runtime)}', 'stylesheet' => '${name}', 'sources' => json_decode('${JSON.stringify(sources)}', true), 'deferred_stylesheet'=>json_decode('${JSON.stringify({file:deferredName,sha256:deferredHash,fontFaces:capturedFonts.count,optionalFontFaces:capturedFonts.optional})}',true), 'captured_fonts_css'=><<<'KTK_NYE_CAPTURED_FONTS'\n${capturedFonts.fonts}\nKTK_NYE_CAPTURED_FONTS\n, 'icon_sources'=>json_decode('${JSON.stringify(iconSources)}',true), 'font_css'=><<<'KTK_NYE_FONT_CSS'\n${fontCss}\nKTK_NYE_FONT_CSS\n, 'icon_css'=><<<'KTK_NYE_ICON_CSS'\n${iconCss}\nKTK_NYE_ICON_CSS\n, 'css' => <<<'KTK_NYE_INLINE_CSS'\n${css}\nKTK_NYE_INLINE_CSS\n, 'navigation' => <<<'KTK_NYE_NAVIGATION'\n${navigation}\nKTK_NYE_NAVIGATION\n);\n`;
 await writeFile(path.join(assets,'nye-inline-styles.php'),source);return{sources,inlineBytes:Buffer.byteLength(css)};
}
